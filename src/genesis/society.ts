import {transferAU,type GenesisSpace} from './space.ts';
import {askFor,bidFor,demandFor,goods,offerTerms,stockForSale,type Good} from './market.ts';
import {Organizations} from './organizations.ts';
import type {Individual} from './population.ts';
import type {SkillTemplate} from './skills.ts';

const signalRange=36;
const contactInterval=30;
const contactLimit=4;

type Contact={id:number;distance:number;hull:number};
type SurveySignal={kind:'survey';from:number;to:number;site:number;ore:number;due:number};
type Offer={kind:'offer';from:number;to:number;good:Good;quantity:number;price:number;due:number};
type Lesson={kind:'lesson';from:number;to:number;template:SkillTemplate;due:number};
type Message=SurveySignal|Offer|Lesson;
export type SocialStages={organizations?:boolean;economy?:boolean;culture?:boolean};

type Relationship={fromLow:number;fromHigh:number;trades:number;last:number};
type Activity={supplied:number;purchased:number;surveyed:number};
export type Specialization='supplier'|'processor'|'survey';
const activityWindow=300;
const relationshipLifetime=600;

function position(agent:Individual){
 return agent.engine.state.location==='station'?agent.home:agent.engine.state.site;
}

function separation(a:Individual,b:Individual,space?:GenesisSpace){
 return space?space.distanceAU(position(a),position(b))/transferAU:Math.abs(position(a)-position(b));
}

function spatialContacts(living:Individual[],space?:GenesisSpace){
 const cells=new Map<string,Individual[]>();
 const bins=new Map<number,[number,number,number]>();
 const size=space?signalRange*transferAU:signalRange;
 const key=(x:number,y:number,z:number)=>x+':'+y+':'+z;
 for(const agent of living){
  if(agent.engine.transit)continue;
  const site=position(agent);
  const p=space?space.site(site).position:{x:site,y:0,z:0};
  const cell:[number,number,number]=[Math.floor(p.x/size),Math.floor(p.y/size),Math.floor(p.z/size)];
  const id=key(...cell);
  if(!cells.has(id))cells.set(id,[]);
  cells.get(id)!.push(agent);
  bins.set(agent.id,cell);
 }
 return (sender:Individual)=>{
  const cell=bins.get(sender.id);
  if(!cell)return [];
  const [x,y,z]=cell;
  const nearby:{agent:Individual;distance:number}[]=[];
  for(let dx=-1;dx<=1;dx++){
   for(let dy=space?-1:0;dy<=(space?1:0);dy++){
    for(let dz=space?-1:0;dz<=(space?1:0);dz++){
     for(const agent of cells.get(key(x+dx,y+dy,z+dz))??[]){
      if(agent===sender)continue;
      const distance=separation(sender,agent,space);
      if(distance<=signalRange)nearby.push({agent,distance});
     }
    }
   }
  }
  return nearby.sort((a,b)=>a.distance-b.distance||a.agent.id-b.agent.id).slice(0,contactLimit);
 };
}

function docked(agent:Individual){
 return agent.engine.state.location==='station'&&!agent.engine.state.danger&&!agent.engine.transit;
}

export class Society{
 private contacts=new Map<number,Contact[]>();
 private outbox:Message[]=[];
 private readonly cooperationEnabled:boolean;
 private relationships=new Map<string,Relationship>();
 private activity=new Map<number,Activity>();
 readonly organizations:Organizations|null;
 private readonly exchangeGoods:readonly Good[];
 private readonly cultureEnabled:boolean;
 private specializations=new Map<number,Specialization>();
 contestedOffers=0;
 cooperationEvents=0;
 peakSpecialists=0;
 lessonsReceived=0;
 materialsTraded=0;
 partsTraded=0;
 constructor(cooperationEnabled=true,stages:SocialStages={}){
  this.cooperationEnabled=cooperationEnabled;
  this.organizations=cooperationEnabled&&stages.organizations!==false?new Organizations():null;
  this.exchangeGoods=this.organizations&&stages.economy!==false?goods:['cargo'];
  this.cultureEnabled=Boolean(this.organizations)&&stages.culture!==false;
 }

 private relationshipKey(a:number,b:number){
  return Math.min(a,b)+':'+Math.max(a,b);
 }

 private relationshipScore(a:number,b:number){
  const relationship=this.relationships.get(this.relationshipKey(a,b));
  const bilateral=relationship?relationship.trades+2*Math.min(relationship.fromLow,relationship.fromHigh):0;
  return bilateral+(this.organizations?.shareGroup(a,b)?2:0);
 }

 private remember(message:SurveySignal|Offer,tick:number){
  if(!this.cooperationEnabled)return;
  const key=this.relationshipKey(message.from,message.to);
  const relationship=this.relationships.get(key)??{fromLow:0,fromHigh:0,trades:0,last:tick};
  relationship.last=tick;
  const from=this.activity.get(message.from)??{supplied:0,purchased:0,surveyed:0};
  if(message.kind==='survey'){
   if(message.from<message.to)relationship.fromLow++;
   else relationship.fromHigh++;
   if(relationship.fromLow&&relationship.fromHigh)this.cooperationEvents++;
   from.surveyed++;
  }else{
   if(relationship.trades>0)this.cooperationEvents++;
   relationship.trades++;
   if(message.good==='cargo')from.supplied+=message.quantity;
   const to=this.activity.get(message.to)??{supplied:0,purchased:0,surveyed:0};
   to.purchased+=message.quantity;
   this.activity.set(message.to,to);
  }
  this.activity.set(message.from,from);
  this.relationships.set(key,relationship);
 }

 private reviewActivity(living:Individual[]){
  this.specializations.clear();
  for(const agent of living){
   const record=this.activity.get(agent.id);
   if(!record)continue;
   const options:[Specialization,number][]=[['supplier',record.supplied],['processor',record.purchased],['survey',record.surveyed*2]];
   options.sort((a,b)=>b[1]-a[1]);
   if(options[0][1]>=4&&options[0][1]>options[1][1])this.specializations.set(agent.id,options[0][0]);
  }
  this.peakSpecialists=Math.max(this.peakSpecialists,this.specializations.size);
  this.activity.clear();
 }

 specializationFor(id:number){
  return this.specializations.get(id)??null;
 }

 messagesSent=0;
 informationReceived=0;
 offersAccepted=0;
 oreTraded=0;
 creditsTraded=0;

 private send(message:Message){
  this.outbox.push(message);
  this.messagesSent++;
 }

 private deliver(tick:number,participants:Map<number,Individual>,deposits:ReadonlyMap<number,number>,space?:GenesisSpace){
  const messages=this.outbox;
  this.outbox=[];
  const settled=new Set<number>();
  for(const message of messages){
   if(message.due>tick){this.outbox.push(message);continue;}
   const sender=participants.get(message.from);
   const receiver=participants.get(message.to);
   if(!sender||!receiver||separation(sender,receiver,space)>signalRange||sender.engine.transit||receiver.engine.transit)continue;
   if(message.kind==='survey'){
    const state=receiver.engine.state;
    const target=state.sites.find(site=>site.id===message.site);
    const remaining=deposits.get(message.site);
    if(!target||target.ore!==null||remaining===undefined)continue;
    const ore=Math.min(remaining,message.ore);
    receiver.engine.state={...state,sites:state.sites.map(site=>site===target?{...site,ore}:site),
     ore:state.site===target.id?ore:state.ore};
    this.informationReceived++;
    this.remember(message,tick);
    continue;
   }
   if(message.kind==='lesson'){
    if(this.organizations?.shareGroup(sender.id,receiver.id)&&!sender.engine.state.danger&&!receiver.engine.state.danger&&
     receiver.engine.learningEnabled&&receiver.engine.skills.receiveTemplate(message.template))this.lessonsReceived++;
    continue;
   }
   if(!docked(sender)||!docked(receiver)||settled.has(sender.id)||settled.has(receiver.id))continue;
   const seller=sender.engine.state;
   const buyer=receiver.engine.state;
   const good=message.good;
   const demand=demandFor(buyer,good);
   const total=message.quantity*message.price;
   if(message.price<askFor(seller,good)||message.price>bidFor(buyer,good)||stockForSale(seller,good)<message.quantity||demand.quantity<message.quantity||demand.budget<total)continue;
   sender.engine.state={...seller,[good]:seller[good]-message.quantity,credits:seller.credits+total};
   receiver.engine.state={...buyer,[good]:buyer[good]+message.quantity,credits:buyer.credits-total};
   settled.add(sender.id);
   settled.add(receiver.id);
   this.offersAccepted++;
   if(good==='cargo')this.oreTraded+=message.quantity;
   if(good==='materials')this.materialsTraded+=message.quantity;
   if(good==='parts')this.partsTraded+=message.quantity;
   this.creditsTraded+=total;
   this.remember(message,tick);
  }
 }

 private negotiate(sender:Individual,peers:Individual[],offered:Set<number>,tick:number){
  const eligible=peers.filter(receiver=>!offered.has(receiver.id)&&docked(receiver));
  for(const good of this.exchangeGoods){
   const offers=eligible.flatMap(receiver=>{
    const state=receiver.engine.state;
    const terms=offerTerms(sender.engine.state,state,good);
    if(!terms)return [];
    const bid=offerTerms(sender.engine.state,state,good,bidFor(state,good))?bidFor(state,good):terms.price;
    return [{receiver,terms,bid}];
   });
   if(this.cooperationEnabled)offers.sort((a,b)=>b.bid-a.bid||
    this.relationshipScore(sender.id,b.receiver.id)-this.relationshipScore(sender.id,a.receiver.id));
   const best=offers[0];
   if(!best)continue;
   const second=offers[1];
   const contested=this.cooperationEnabled&&second!==undefined;
   const price=contested?Math.max(best.terms.price,second.bid):best.terms.price;
   const terms=offerTerms(sender.engine.state,best.receiver.engine.state,good,price);
   if(!terms)continue;
   if(contested)this.contestedOffers++;
   this.send({kind:'offer',from:sender.id,to:best.receiver.id,...terms,due:tick+1});
   offered.add(sender.id);
   offered.add(best.receiver.id);
   return;
  }
 }

 private teach(sender:Individual,peers:Individual[],tick:number){
  if(!this.cultureEnabled||!sender.engine.learningEnabled||sender.engine.state.danger)return;
  for(const receiver of peers){
   if(!this.organizations?.shareGroup(sender.id,receiver.id)||!receiver.engine.learningEnabled||receiver.engine.state.danger)continue;
   const template=sender.engine.skills.templateFor(receiver.engine.skills);
   if(!template)continue;
   this.send({kind:'lesson',from:sender.id,to:receiver.id,template,due:tick+1});
   break;
  }
 }

 step(tick:number,agents:Individual[],deposits:ReadonlyMap<number,number>,space?:GenesisSpace){
  const living=agents.filter(agent=>agent.died===null);
  if(!living.length){
   this.contacts.clear();
   this.outbox=[];
   this.specializations.clear();
   this.activity.clear();
   this.relationships.clear();
   this.organizations?.review([]);
   return;
  }
  if(this.outbox.length)this.deliver(tick,new Map(living.map(agent=>[agent.id,agent])),deposits,space);
  if((tick-1)%contactInterval!==0)return;
  if(this.cooperationEnabled){
   if((tick-1)%activityWindow===0)this.reviewActivity(living);
   const links:{first:number;second:number}[]=[];
   const liveIds=new Set(living.map(agent=>agent.id));
   for(const [key,relationship] of this.relationships){
    const [first,second]=key.split(':').map(Number);
    if(tick-relationship.last>relationshipLifetime||!liveIds.has(first)||!liveIds.has(second))this.relationships.delete(key);
    else if(relationship.trades>=3||(relationship.fromLow>=2&&relationship.fromHigh>=2))links.push({first,second});
   }
   this.organizations?.review(links);
  }

  this.contacts.clear();
  const order=tick%living.length;
  const offered=new Set<number>();
  const nearbyContacts=spatialContacts(living,space);
  for(let offset=0;offset<living.length;offset++){
   const sender=living[(order+offset)%living.length];
   if(sender.engine.transit)continue;
   const nearby=nearbyContacts(sender);
   this.contacts.set(sender.id,nearby.map(({agent,distance})=>({id:agent.id,distance,hull:agent.engine.state.hull})));
   const contacts=nearby.map(({agent})=>agent);
   const peers=this.cooperationEnabled?[...contacts].sort((a,b)=>
    this.relationshipScore(sender.id,b.id)-this.relationshipScore(sender.id,a.id)):contacts;
   let surveysSent=0;
   for(const receiver of peers){
    if(this.cooperationEnabled&&surveysSent>=2)break;
    const unknown=receiver.engine.state.sites.find(site=>site.ore===null&&
     sender.engine.state.sites.some(observation=>observation.id===site.id&&observation.ore!==null));
    const ore=unknown&&sender.engine.state.sites.find(site=>site.id===unknown.id)?.ore;
    if(unknown&&typeof ore==='number'){
     this.send({kind:'survey',from:sender.id,to:receiver.id,site:unknown.id,ore,due:tick+1});
     surveysSent++;
    }
   }
   this.teach(sender,peers,tick);
   if(!offered.has(sender.id)&&docked(sender))this.negotiate(sender,peers,offered,tick);
  }
 }

 visibleTo(id:number){
  return this.contacts.get(id)??[];
 }

 snapshot(){
  return {messagesSent:this.messagesSent,informationReceived:this.informationReceived,offersAccepted:this.offersAccepted,
   contestedOffers:this.contestedOffers,cooperationEvents:this.cooperationEvents,activeRelationships:this.relationships.size,specialists:this.specializations.size,peakSpecialists:this.peakSpecialists,oreTraded:this.oreTraded,materialsTraded:this.materialsTraded,partsTraded:this.partsTraded,lessonsReceived:this.lessonsReceived,organizations:this.organizations?.snapshot()??null,creditsTraded:this.creditsTraded,pending:this.outbox.length};
 }
}
