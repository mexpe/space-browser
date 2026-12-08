import {SpaceConstruction} from './construction.ts';
import type {GenesisSpace} from './space.ts';
import {Society,type SocialStages} from './society.ts';
import {mutateTraits,neutralTraits,type Traits} from './traits.ts';
import {Genesis} from './engine.ts';
import {miningAccess} from './modules.ts';
import {maintenanceInterval,serviceStructure} from './lifecycle.ts';
export type Individual={id:number;home:number;parent:number|null;born:number;generation:number;integrity:number;maintenanceSpent:number;died:number|null;engine:Genesis};
export type DepositYield=(site:number,standardOre:number)=>number;
export type PopulationOptions={learningEnabled?:boolean; cognitionEnabled?:boolean; strategyEnabled?:boolean; societyEnabled?:boolean; cooperationEnabled?:boolean; socialStages?:SocialStages; lifecycleEnabled?:boolean; inheritanceEnabled?:boolean; mutationEnabled?:boolean; mutationSeed?:number; founderTraits?:Traits; depositYield?:DepositYield; space?:GenesisSpace; constructionEnabled?:boolean; initialFounders?:number};

export class Population{
 readonly society:Society|null;
 readonly construction:SpaceConstruction|null;
 private readonly active=new Map<number,Individual>();
 private readonly options:PopulationOptions;
 constructor(options:PopulationOptions={}){
  this.options={...options};
  this.construction=options.space&&options.constructionEnabled!==false?new SpaceConstruction():null;
  this.society=options.societyEnabled===false?null:new Society(options.cooperationEnabled,options.socialStages);
  const founders=options.initialFounders??1;
  if(!Number.isSafeInteger(founders)||founders<1||founders>Math.min(256,options.space?.count??1)){
   throw new RangeError('Invalid number of initial Genesis founders');
  }
  this.limit=Math.max(this.limit,founders);
  this.agents=[];
  for(let home=0;home<founders;home++){
   const engine=new Genesis(options.learningEnabled,options.founderTraits,options.cognitionEnabled,options.strategyEnabled);
   this.placeEngine(engine,home);
   const ore=this.depositYield(home,engine.state.ore);
   engine.state.ore=ore;
   engine.state.sites[0]={...engine.state.sites[0],ore};
   this.addAgent({id:home+1,home,parent:null,born:0,generation:0,integrity:100,maintenanceSpent:0,died:null,engine});
  }
 }
 get space(){return this.options.space;}
 private placeEngine(engine:Genesis,home:number){
  const space=this.space;
  if(!space)return;
  engine.home=home;
  engine.travelDurationEnabled=true;
  engine.frontierLimit=space.count;
  engine.createSite=id=>space.candidate(home,id);
  const sites=Array.from({length:Math.min(12,space.count-home)},(_,offset)=>engine.createSite(home+offset));
  engine.state={...engine.state,site:home,sites,frontier:home+sites.length};
 }
 private depositYield(site:number,standardOre:number){
  const ore=this.space?.site(site).ore??standardOre;
  return this.options.depositYield?.(site,ore)??ore;
 }
 tick=0;limit=16;peakCount=0;births=0;deaths=0;investment=0;events:string[]=[];agents:Individual[];
 deposits=new Map<number,number>(); private projects=new Map<number,number>();
 private note(s:string){this.events.unshift(this.tick+': '+s);this.events.length=Math.min(64,this.events.length);}
 private recordDeposit(site:number,ore:number){
  this.deposits.set(site,Math.min(this.deposits.get(site)??ore,ore));
 }
 private sync(g:Genesis){const s=g.state;let changed=false;const sites=s.sites.map(v=>{if(v.ore===null)return v;const ore=this.deposits.get(v.id);if(ore===undefined){this.deposits.set(v.id,v.ore);return v;}if(ore===v.ore)return v;changed=true;return {...v,ore};});if(changed){g.state={...s,sites,ore:sites.find(v=>v.id===s.site)?.ore??0};}}
 private maintain(individual:Individual){
  const {engine,id}=individual;
  if(this.options.lifecycleEnabled===false||engine.tick%maintenanceInterval!==0)return;
  const {integrity,cost}=serviceStructure(individual.integrity,engine.transit?{...engine.state,location:'belt'}:engine.state,engine.traits);
  individual.integrity=integrity;
  if(cost){
   engine.state={...engine.state,credits:engine.state.credits-cost};
   individual.maintenanceSpent+=cost;
  }
  if(integrity===0){
   individual.died=this.tick;
   this.deaths++;
   this.active.delete(id);
   if(this.projects.delete(id))this.note('Construction cancelled by loss of '+id);
   this.note('Structural failure of '+id);
   if(this.count===0)this.note('Extinction');
  }
 }
 private addAgent(agent:Individual){
  this.agents.push(agent);
  this.active.set(agent.id,agent);
  this.peakCount=Math.max(this.peakCount,this.active.size);
 }
 livingAgents(){return [...this.active.values()];}
 get count(){return this.active.size;}
 step(){this.tick++;const active=this.livingAgents();
 if(active.length===0){this.society?.step(this.tick,active,this.deposits);return;}
 const offset=this.tick%active.length;
 for(let i=0;i<active.length;i++){const a=active[(i+offset)%active.length],g=a.engine;g.surveyOre=id=>this.deposits.get(id)??this.depositYield(id,id%4===0?0:30+(id*37)%91);g.recordExtraction=(site,remaining)=>this.recordDeposit(site,remaining);g.outpostSupport=site=>this.construction?.supports(a.id,site)??false;this.sync(g);g.socialSpecialization=this.society?.specializationFor(a.id)??null;g.step();for(const v of g.state.sites){if(v.ore!==null)this.recordDeposit(v.id,v.ore);}this.sync(g);
 this.maintain(a);
 if(this.space)this.construction?.review(this.space,this.tick,a);
 if(a.died!==null)continue;
 const nextHome=120+this.agents.length*12+1;
 const due=this.projects.get(a.id);if(due!==undefined&&due<=this.tick){this.projects.delete(a.id);
 if(!this.space||nextHome<this.space.count){const childId=this.agents.length+1;
 const inherited=this.options.inheritanceEnabled!==false;
 const traits=!inherited?neutralTraits:this.options.mutationEnabled===false?g.traits:mutateTraits(g.traits,this.options.mutationSeed??1,childId);
 const child=new Genesis(this.options.learningEnabled,traits,this.options.cognitionEnabled,this.options.strategyEnabled);
 if(inherited)child.inheritExperience(g);
 const start=nextHome;
 this.placeEngine(child,start);
 const base=child.state;
 const sites=base.sites.map((v,j)=>({...v,id:start+j,ore:j===0?(this.deposits.get(start)??this.depositYield(start,30+(start*37)%91)):null}));
 child.state={...base,site:start,sites,ore:sites[0].ore??0,frontier:start+sites.length};this.addAgent({id:childId,home:start,parent:a.id,born:this.tick,generation:a.generation+1,integrity:100,maintenanceSpent:0,died:null,engine:child});this.births++;this.note('Birth '+this.agents.length+' from '+a.id);}
 else this.note('Construction cancelled: no system berth available');}
 if((!this.space||nextHome+this.projects.size*12<this.space.count)&&this.tick%200===a.id%200&&!this.projects.has(a.id)&&this.count+this.projects.size<this.limit&&g.state.hull===6&&g.state.industry.shipyard&&!g.state.danger&&g.state.credits>=30000&&!this.livingAgents().some(c=>c.parent===a.id&&this.tick-c.born>=1000&&c.engine.state.credits===0&&c.engine.goal==='Idle')){const cost=5000+10*18+5*45+4;g.state={...g.state,credits:g.state.credits-cost};this.investment+=cost;this.projects.set(a.id,this.tick+200);this.note('Construction by '+a.id);}
 }
 if(this.society)this.society.step(this.tick,this.livingAgents(),this.deposits,this.space);
 }
 snapshot(historyLimit?:number){
 const recent=historyLimit===undefined?this.agents:[
  ...new Map([this.agents[0],...this.livingAgents(),...(historyLimit>0?this.agents.slice(-historyLimit):[])].map(agent=>[agent.id,agent])).values(),
 ].sort((a,b)=>a.id-b.id);
 return {archivedNotShown:this.agents.length-recent.length,systemId:this.space?.systemId??null,tick:this.tick,count:this.count,peakCount:this.peakCount,births:this.births,deaths:this.deaths,extinct:this.count===0,investment:this.investment,construction:this.construction?.snapshot()??null,society:this.society?.snapshot()??null,knownDeposits:this.deposits.size,remainingKnownOre:[...this.deposits.values()].reduce((a,b)=>a+b,0),projects:[...this.projects],events:this.events,individuals:recent.map(a=>({id:a.id,home:a.home,location:a.engine.state.location,transit:a.engine.transit,organization:a.died===null?(this.society?.organizations?.forMember(a.id)??null):null,culturalSkills:a.engine.skills.cultural,specialization:a.died===null?(this.society?.specializationFor(a.id)??null):null,contacts:a.died===null?(this.society?.visibleTo(a.id)??[]):[],parent:a.parent,born:a.born,generation:a.generation,traits:a.engine.traits,inheritedPreferences:a.engine.learning.inheritedPreferences,inheritedSkills:a.engine.skills.inherited,longTermMemory:a.engine.learning.longTermSnapshot(),composedSkills:a.engine.skills.composed,compositionChecks:a.engine.skills.compositionChecks,integrity:a.integrity,maintenanceSpent:a.maintenanceSpent,died:a.died,tick:a.engine.tick,hull:a.engine.state.hull,credits:a.engine.state.credits,goal:a.engine.goal,strategy:a.engine.strategicPlanning?.plan??null,strategicAssessment:a.engine.strategicPlanning?.assessment??null,strategyReason:a.engine.strategicPlanning?.reason??null,strategyRevisions:a.engine.strategicPlanning?.revisions??0,strategyDeferred:a.engine.strategicPlanning?.deferred??0,strategyCompleted:a.engine.strategicPlanning?.completed??0,strategySelections:a.engine.strategicPlanning?{...a.engine.strategicPlanning.selections}:null,reason:a.engine.reason,miningAccess:miningAccess(a.engine.state),lastAction:a.engine.lastAction,nextAction:a.engine.pending[0]??null,fuel:a.engine.state.fuel,cargo:a.engine.state.cargo,site:a.engine.state.site,ore:a.engine.state.ore,frontier:a.engine.state.frontier,planningCalls:a.engine.planningCalls,planningMs:Math.round(a.engine.planningMs),fleet:a.engine.fleet.length}))};}
}
