import type {Specialization} from './society.ts';
import {Strategy} from './strategy.ts';
import {copyTraits,neutralTraits,type Traits} from './traits.ts';
import {Skills} from './skills.ts';
import {Learning} from './learning.ts';
import type {Site,State} from './types.ts';
export type {State,Site} from './types.ts';
import {actions,capacity,hold,moduleCost,projectReserve,replace,current,keys,prices,nextIndustry} from './modules.ts';
export {capacity,hold,moduleCost,projectReserve} from './modules.ts';
import {createPrimordialState} from './organism.ts';
export function plan(start:State,goal:(s:State)=>boolean,limit=400,allowed?:(name:string)=>boolean,diagnostics?:{exhausted:boolean;expanded?:number}):string[]|null{
const queue=[{s:start,p:[] as string[],cost:0}],seen=new Map<string,number>();seen.set(JSON.stringify(start),0);
for(let i=0;i<limit&&queue.length;i++){queue.sort((a,b)=>a.cost-b.cost);const n=queue.shift()!;if(diagnostics)diagnostics.expanded=(diagnostics.expanded??0)+1;if(goal(n.s))return n.p;for(const a of actions(n.s)){if(allowed&&!allowed(a.name))continue;const s=a.apply(n.s);if(!s)continue;const k=JSON.stringify(s),cost=n.cost+a.cost;if((seen.get(k)??Infinity)<=cost)continue;seen.set(k,cost);queue.push({s,p:[...n.p,a.name],cost});}}if(diagnostics)diagnostics.exhausted=queue.length>0;return null;
}
export type Drone={id:number;role:'miner'|'scout'|'merchant';due:number;site:number|null;missions:number;cargo:number;level:number;expenses:number;revenue:number;phase:'idle'|'travel'|'return'};
const specializedGoals:Record<Specialization,string[]>={
 supplier:['Acquire ore','Earn credits'],
 processor:['Refine ore','Manufacture components','Trade products'],
 survey:['Explore'],
};

export class Genesis{
socialSpecialization:Specialization|null=null;
travelDurationEnabled=false;
transit:{from:number;to:number;departed:number;arrives:number}|null=null;
home=0;
frontierLimit=4096;
outpostSupport:(site:number)=>boolean=()=>false;
createSite:(id:number)=>Site=id=>({id,distance:2+id%8,ore:null,risk:0});
readonly learningEnabled:boolean;
readonly traits:Traits;
readonly strategicPlanning:Strategy|null;
constructor(learningEnabled=true,traits=neutralTraits,cognitionEnabled=true,strategyEnabled=true){
 this.learningEnabled=learningEnabled;
 this.traits=copyTraits(traits);
 this.learning=new Learning(cognitionEnabled);
 this.skills=new Skills(cognitionEnabled);
 this.strategicPlanning=strategyEnabled?new Strategy():null;
}
inheritExperience(parent:Genesis){
 if(!this.learningEnabled)return;
 this.learning.inheritPreferences(parent.learning);
 this.skills.inheritLibrary(parent.skills);
}
surveysCompleted=0;
lastAction: {tick:number; name:string}|null=null;
stationInvestment=0;stationSince=0;stationDecision='';stationProduction=0;stationSales=0;private stationReview=0;
fleet:Drone[]=[];fleetDelivered=0;fleetMissions=0;fleetExpenses=0;fleetRevenue=0;fleetInvestment=0;fleetDecision='';private fleetReview=0;
private stationStep(){
let s=this.state;if(s.danger||s.location!=='station')return;
if(s.hull===5&&s.industry.shipyard&&s.credits>=25000&&this.fleet.filter(d=>d.role==='miner').length>=2&&this.fleet.some(d=>d.role==='scout')&&this.fleetDelivered>=1000){
const cost=15000;s={...s,hull:6,credits:s.credits-cost,stationLevel:1,stationModules:{storage:0,industry:0,trade:0,shipyard:0}};this.stationInvestment+=cost;this.stationSince=this.tick;this.stationDecision='Convert to station';this.note(this.stationDecision);
}
if(s.hull!==6)return;
if(this.tick>=this.stationReview){
this.stationReview=this.tick+200;const m=s.stationModules!;
const candidates=[{key:'storage' as const,score:s.cargo>hold(s)*0.65?90:0},{key:'industry' as const,score:s.cargo>=20?80:0},{key:'trade' as const,score:s.materials>=10||s.parts>=5?75:0},{key:'shipyard' as const,score:this.fleet.length>=18+Math.min(6,m.shipyard*2)&&m.shipyard<3?70:0}].filter(v=>m[v.key]<5).sort((a,b)=>b.score-a.score);
const best=candidates[0];this.stationDecision='Hold infrastructure';
if(best&&best.score>0){const cost=2500*(m[best.key]+1);if(s.credits>=cost+10000){s={...s,credits:s.credits-cost,stationLevel:(s.stationLevel??1)+1,stationModules:{...m,[best.key]:m[best.key]+1}};this.stationInvestment+=cost;this.stationDecision='Expand '+best.key;this.note(this.stationDecision);}}
}
const m=s.stationModules!;
if(this.tick%4===0&&s.credits>=10){
const n=Math.min(1+m.industry,Math.floor(s.cargo/2),40-s.materials,s.credits-4);
if(n>0){s={...s,cargo:s.cargo-2*n,materials:s.materials+n,credits:s.credits-n};this.stationProduction+=n;}
}
if(this.tick%8===0&&s.materials>=2&&s.credits>=10){const n=Math.min(1+m.industry,Math.floor(s.materials/2),20-s.parts,s.credits-4);if(n>0){s={...s,materials:s.materials-2*n,parts:s.parts+n,credits:s.credits-n};this.stationProduction+=n;}}
if(this.tick%12===0&&s.parts>0){const n=Math.min(s.parts,2+m.trade);const revenue=n*36;s={...s,parts:s.parts-n,credits:s.credits+revenue};this.stationSales+=revenue;}
if(s!==this.state){this.state=s;if(this.pending.length&&!actions(s).find(a=>a.name===this.pending[0])?.apply(s)){this.skills.interrupt(this.tick);this.pending=[];}this.idleKey='';}
}
private droneTravelTime(site:Site){
 return 2+(this.outpostSupport(site.id)?Math.ceil(site.distance/2):site.distance);
}
private fleetStep(){
let s=this.state;if(!s.industry.shipyard||s.danger)return;
const pay=(d:Drone,n:number)=>{if(s.credits<n+4)return false;s={...s,credits:s.credits-n};d.expenses+=n;this.fleetExpenses+=n;return true;};
if(this.tick>=this.fleetReview&&s.location==='station'){
this.fleetReview=this.tick+100;
const count=(role:Drone['role'])=>this.fleet.filter(d=>d.role===role).length;
const deposits=s.sites.filter(v=>(v.ore??0)>0&&v.risk<0.8);
const unknown=s.sites.filter(v=>v.ore===null&&v.risk<0.8).length;
const ore=deposits.reduce((n,v)=>n+(v.ore??0),0);
const miners=count('miner'),scouts=count('scout'),merchants=count('merchant');
const candidates:{role:Drone['role'];score:number;cost:number}[]=[
{role:'scout',score:s.frontier<this.frontierLimit&&scouts<(s.hull===6?5:3)?(scouts===0?80:ore<20&&unknown===0?45:0):0,cost:300},
{role:'miner',score:miners<(s.hull===6?12:6)&&ore>=15&&s.cargo<hold(s)*0.6&&miners<Math.max(1,deposits.length)?70:0,cost:300},
{role:'merchant',score:s.industry.trade&&merchants<(s.hull===6?8:4)&&(merchants===0&&miners>0||s.cargo>hold(s)*0.7&&merchants<miners)?60:0,cost:400}];
const best=candidates.sort((a,b)=>b.score-a.score)[0];
const upgrade=this.fleet.find(d=>d.level<3&&d.missions>=20*d.level&&d.phase==='idle'&&d.role==='miner'&&s.cargo<hold(s)*0.5&&ore>30);
this.fleetDecision='Hold capacity';
if(upgrade&&s.credits>=1000+150*upgrade.level){const cost=150*upgrade.level;s={...s,credits:s.credits-cost};this.fleetInvestment+=cost;upgrade.level++;this.fleetDecision='Upgrade miner '+upgrade.id;}
else if(best.score>0&&this.fleet.length<(s.hull===6?18+Math.min(6,(s.stationModules?.shipyard??0)*2):12)&&s.credits>=best.cost+500){this.fleet.push({id:this.fleet.length+1,role:best.role,due:this.tick+8,site:null,missions:0,cargo:0,level:1,expenses:0,revenue:0,phase:'idle'});s={...s,credits:s.credits-best.cost};this.fleetInvestment+=best.cost;this.fleetDecision='Build '+best.role;this.note(this.fleetDecision);}
}
for(const d of this.fleet){
if(d.due>this.tick)continue;
d.due=this.tick+8;
if(d.role==='scout'){
const u=s.sites.find(v=>v.ore===null&&v.risk<0.8);
if(u){if(!pay(d,2))continue;const ore=this.surveyOre(u.id);this.surveysCompleted++;s={...s,sites:replace(s,u.id,{ore}),ore:s.site===u.id?ore:s.ore};}
else if(s.frontier<this.frontierLimit&&s.sites.filter(v=>v.risk<0.8&&(v.ore===null||(v.ore??0)>0)).length<Math.max(2,this.fleet.filter(x=>x.role==='miner').length+1)){
const keep=s.sites.filter(v=>v.id===s.site||v.ore===null||(v.ore??0)>0||this.fleet.some(x=>x.site===v.id&&x.phase==='travel'));
if(keep.length>=12||!pay(d,2))continue;const id=s.frontier;s={...s,frontier:id+1,sites:[...keep,this.createSite(id)]};}
else continue;
}else if(d.role==='miner'){
if(d.phase==='return'){if(s.location!=='station')continue;const n=Math.min(d.cargo,hold(s)-s.cargo);if(n<=0)continue;s={...s,cargo:s.cargo+n};d.cargo-=n;this.fleetDelivered+=n;if(d.cargo===0){d.phase='idle';d.site=null;}}
else if(d.phase==='travel'){const v=s.sites.find(v=>v.id===d.site);const n=v&&v.risk<0.8?Math.min(5+3*(d.level-1),v.ore??0):0;if(v&&n>0){s={...s,sites:replace(s,v.id,{ore:v.ore!-n}),ore:s.site===v.id?v.ore!-n:s.ore};this.recordExtraction?.(v.id,v.ore!-n);d.cargo=n;d.phase='return';d.due=this.tick+this.droneTravelTime(v);}else{d.phase='idle';d.site=null;} }
else{if(s.cargo>=hold(s)*0.8)continue;const v=s.sites.filter(v=>(v.ore??0)>0&&v.risk<0.8&&!this.fleet.some(x=>x.phase==='travel'&&x.site===v.id)).sort((a,b)=>a.distance-b.distance)[0];if(!v||!pay(d,2+Math.ceil(v.distance/(this.outpostSupport(v.id)?6:3))))continue;d.site=v.id;d.phase='travel';d.due=this.tick+this.droneTravelTime(v);continue;}
}else{
if(s.location!=='station'||s.cargo<5||!pay(d,2))continue;const n=Math.min(5,s.cargo);s={...s,cargo:s.cargo-n,credits:s.credits+n*4};d.revenue+=n*4;this.fleetRevenue+=n*4;d.due=this.tick+12;
}
d.missions++;this.fleetMissions++;
}
if(s!==this.state){this.state=s;if(this.pending.length&&!actions(s).find(a=>a.name===this.pending[0])?.apply(s)){this.skills.interrupt(this.tick);this.pending=[];}this.idleKey='';}
}
recordExtraction?: (site:number,remaining:number)=>void;
surveyOre:(id:number)=>number=id=>id%4===0?0:30+(id*37)%91;
state:State=createPrimordialState();
tick=0;goal='';pending:string[]=[];scores:{name:string;score:number}[]=[];log:string[]=[];reason='';private idleKey='';planningCalls=0;expandedNodes=0;planningMs=0;strategy='';searchExhausted=false;private retryAt=0;
readonly learning:Learning;
readonly skills:Skills;
decisionEvaluations=0;decisionSkipped=0;decisionInterval=1;nextDecision=0;wakeReason='Initial decision';
private note(message:string){this.log.unshift(this.tick+': '+message);this.log.length=Math.min(100,this.log.length);}
setDanger(value:boolean){if(value===this.state.danger)return;const s=this.state;this.state={...s,danger:value,sites:value&&!this.transit&&s.location==='belt'?replace(s,s.site,{risk:Math.min(1,current(s).risk+0.4)}):s.sites};this.skills.interrupt(this.tick);this.pending=[];this.idleKey='';this.nextDecision=0;this.wakeReason=value?'Threat detected':'Threat cleared';this.note(value?'Threat detected; memory updated if in belt':'Threat cleared');}
step(){this.tick++;
if(this.transit&&this.tick<this.transit.arrives)return;
this.transit=null;if(this.learningEnabled&&this.tick%100===0)this.learning.review(this.tick);const previousHull=this.state.hull;this.stationStep();this.fleetStep();let s=this.state;if(s.hull!==previousHull){this.nextDecision=0;this.wakeReason='Structure changed';}if(!s.danger&&s.location==='station'&&!s.sites.some(v=>v.risk<0.8&&(v.ore===null||v.ore>0))&&s.frontier<this.frontierLimit){const id=s.frontier;s={...s,frontier:id+1,sites:[...s.sites.filter(v=>v.id===s.site||v.ore===null||(v.ore??0)>0).slice(-11),this.createSite(id)]};this.state=s;this.pending=[];this.nextDecision=0;this.wakeReason='New survey signal';this.note('New survey signal '+id);}if(this.strategicPlanning?.review(s,this.tick,this.surveysCompleted,goal=>this.learning.strategicPreference(goal))){
 this.idleKey='';this.nextDecision=0;
}
const key=JSON.stringify(s);if(this.idleKey===key&&this.tick<this.retryAt){this.decisionSkipped++;return;}
this.decisionInterval=s.hull===6?12:s.hull>=4?4:s.hull>=2?2:1;
const urgent=s.danger&&s.location==='belt';
if(!this.pending.length&&!urgent&&this.tick<this.nextDecision){this.decisionSkipped++;return;}
if(!this.pending.length){this.decisionEvaluations++;this.nextDecision=this.tick+this.decisionInterval;if(urgent)this.wakeReason='Immediate safety';}

const known=s.hull<6&&s.sites.some(x=>(x.ore??0)>0&&x.risk<0.8),unknown=s.hull<6&&s.sites.some(x=>x.ore===null&&x.risk<0.8);
const target=nextIndustry(s);this.strategy=this.strategicPlanning?(this.strategicPlanning.plan?.milestone??this.strategicPlanning.reason):(s.hull===6?'Operate station':target?'Install '+target:s.hull<3?'Expand industrial capacity':'Grow economy');const accessibleOre=s.sites.reduce((n,v)=>n+(v.risk<0.8?(v.ore??0):0),0);const investmentOpportunity=!s.danger&&s.hull<5&&s.credits>2000&&accessibleOre>30&&s.credits>20*moduleCost(s,'cargo');const saving=target!==undefined;const reserveParts=target==='shipyard';const goals=[
{name:'Buy project parts',score:reserveParts&&s.parts<5&&s.credits>=249&&(!known&&!unknown||s.credits>=429)?96:0,test:(x:State)=>x.parts>s.parts},
{name:'Buy project materials',score:reserveParts&&s.parts<5&&s.materials<2&&s.credits>=225&&!known&&!unknown?93:0,test:(x:State)=>x.materials>s.materials},
{name:'Buy project ore',score:reserveParts&&s.parts<5&&s.cargo<2&&s.credits>=212&&!known&&!unknown?92:0,test:(x:State)=>x.cargo>s.cargo},
{name:'Industrial investment '+(target??''),score:target&&s.credits>=prices[target]+4&&(target!=='shipyard'||s.parts>=5)?95:0,test:(x:State)=>target!==undefined&&!!x.industry[target]},
{name:'Produce shipyard components',score:target==='shipyard'&&s.parts<5&&s.materials>=2&&s.credits>=5?94:0,test:(x:State)=>x.parts>s.parts},
{name:'Acquire ore',score:!s.danger&&known&&s.cargo<Math.min(4,hold(s))&&s.industry.refinery?(reserveParts&&s.parts<5?93:70):0,test:(x:State)=>x.cargo>s.cargo},
{name:'Refine ore',score:s.industry.refinery&&s.cargo>=2&&s.materials<40&&s.credits>=5?(reserveParts&&s.parts<5?94:85):0,test:(x:State)=>x.materials>s.materials},
{name:'Manufacture components',score:s.industry.factory&&s.materials>=2&&s.parts<20&&(!reserveParts||s.parts<5)&&s.credits>=5?86:0,test:(x:State)=>x.parts>s.parts},
{name:'Trade products',score:((s.materials>0&&(!reserveParts||s.parts>=5||s.credits<5))||(!reserveParts&&s.parts>0))?75:0,test:(x:State)=>x.credits>s.credits&&(x.materials<s.materials||x.parts<s.parts)},
{name:'Safety',score:s.danger&&s.location==='belt'?1000:0,test:(x:State)=>x.location==='station'},
{name:'Recover operating cash',score:reserveParts&&s.credits<5&&s.parts<5&&(s.cargo>0||s.materials>0)?97:0,test:(x:State)=>x.credits>=5},
{name:'Return to station',score:s.location==='belt'?1:0,test:(x:State)=>x.location==='station'},
{name:'Refuel',score:s.hull===6?0:Math.min(90,(capacity(s)-s.fuel)*4),test:(x:State)=>x.fuel===capacity(x)},
...keys.map(k=>({name:'Upgrade '+k,score:s.hull<6&&(!saving||s.credits>=prices[target!]+moduleCost(s,k)+4)&&s.modules[k]<s.hull+2&&s.credits>=moduleCost(s,k)+4?55+({tank:4,cargo:8,miner:12,engine:6}[k])-s.modules[k]*8+(investmentOpportunity?65:0):0,test:(x:State)=>x.modules[k]>s.modules[k]})),
{name:'Expand hull',score:(!saving||s.credits>=prices[target!]+80*(s.hull+1)+4 )&&s.hull<5&&keys.reduce((a,k)=>a+s.modules[k],0)>=4*(s.hull+1)&&s.credits>=80*(s.hull+1)+4?(investmentOpportunity?120:85):0,test:(x:State)=>x.hull>s.hull},
{name:'Earn credits',score:((!s.danger&&known)||s.cargo>0||s.materials>0||s.parts>0)?(reserveParts&&s.parts<5?40:45+s.cargo*5):0,test:(x:State)=>x.credits>=s.credits+4||(s.cargo>0&&x.cargo===0&&x.credits>s.credits)},
{name:'Explore',score:!s.danger&&unknown?(known?15:65)+this.traits.exploration*2:0,test:(x:State)=>x.sites.some((v,i)=>v.ore!==null&&s.sites[i].ore===null)}
];
if(this.strategicPlanning&&!this.pending.length){
 for(const goal of goals)if(goal.score>0)goal.score+=this.strategicPlanning.bonus(goal.name);
}
if(this.socialSpecialization&&!this.pending.length&&!s.danger){
 for(const goal of goals)if(goal.score>0&&specializedGoals[this.socialSpecialization].includes(goal.name))goal.score+=8;
}
if(this.learningEnabled&&!this.pending.length)this.learning.adjust(goals,this.tick,!s.danger&&s.fuel>=capacity(s)*.5&&s.credits>=20&&!reserveParts);goals.sort((a,b)=>b.score-a.score);this.scores=goals.map(({name,score})=>({name,score}));
if(!this.pending.length){this.searchExhausted=false;this.goal='Idle';for(const g of goals){if(g.score<=0)continue;const travel=(n:string)=>n.startsWith('Travel ')||n==='Return to station'||n==='Refuel';
const allowed=(n:string)=>{
if(g.name==='Buy project parts')return travel(n)||n==='Buy parts';
if(g.name==='Buy project materials')return travel(n)||n==='Buy materials';
if(g.name==='Buy project ore')return travel(n)||n==='Buy ore';
if(g.name==='Safety'||g.name==='Return to station')return n==='Return to station';
if(g.name==='Refuel')return travel(n);
if(g.name==='Recover operating cash')return n==='Return to station'||n==='Sell operating stock';
if(g.name==='Acquire ore')return travel(n)||n==='Mine';
if(g.name==='Explore')return travel(n)||n==='Survey';
if(g.name==='Refine ore')return travel(n)||n==='Refine';
if(g.name==='Manufacture components'||g.name==='Produce shipyard components')return travel(n)||n==='Manufacture';
if(g.name==='Trade products')return travel(n)||n==='Sell materials'||(!reserveParts&&n==='Sell parts');
if(g.name==='Earn credits')return travel(n)||n==='Mine'||n==='Sell'||n==='Sell materials'||(!reserveParts&&n==='Sell parts');
if(g.name.startsWith('Industrial investment'))return travel(n)||n==='Install '+target;
return travel(n)||n===g.name;
};const cached=this.learningEnabled?this.skills.find(g.name,s,g.test,allowed,this.tick,n=>
 allowed(n)||g.name==='Trade products'&&!reserveParts&&(n==='Refine'||n==='Manufacture')
):null;if(cached){this.goal=g.name;this.pending=cached;break;}this.planningCalls++;const diagnostics={exhausted:false,expanded:0};const started=performance.now();const p=plan(s,g.test,400,allowed,diagnostics);this.planningMs+=performance.now()-started;this.expandedNodes+=diagnostics.expanded;this.searchExhausted||=diagnostics.exhausted;if(p?.length){this.goal=g.name;this.pending=p;if(this.learningEnabled)this.skills.begin(g.name,p,s,this.tick);break;}}}
const name=this.pending.shift();
const action=actions(s).find(a=>a.name===name);
let next=action?.apply(s);
if(next&&action&&this.travelDurationEnabled&&next.location!==s.location){
 this.transit={from:s.location==='station'?this.home:s.site,to:next.location==='station'?this.home:next.site,
  departed:this.tick,arrives:this.tick+action.cost};
}
if(next&&name!==undefined){if(name==='Survey'){const ore=this.surveyOre(s.site);this.surveysCompleted++;next={...next,ore,sites:replace(next,s.site,{ore})};this.pending=[];this.note('Survey site '+s.site+': '+ore+' ore discovered');}const economicDelta=next.credits-s.credits+4*(next.cargo-s.cargo)+12*(next.materials-s.materials)+30*(next.parts-s.parts);if(this.learningEnabled)this.learning.observe(this.goal,true,next.credits-s.credits,name==='Survey'?(next.ore>0?1:-.3):name.startsWith('Upgrade')||name.startsWith('Install')||name==='Expand hull'||name==='Refuel'?0.4:Math.max(-1,Math.min(1,economicDelta/12)),this.tick);this.skills.record(next,this.tick,this.pending.length===0);this.state=next;if(nextIndustry(next)!==target||name==='Mine'&&reserveParts||name==='Refine'&&reserveParts||name==='Manufacture'&&reserveParts)this.pending=[];this.reason='';this.lastAction={tick:this.tick,name};this.note(this.goal+' / '+name);}
else{if(name){this.skills.interrupt(this.tick,true);if(this.learningEnabled)this.learning.observe(this.goal,false,0,-1,this.tick);this.nextDecision=0;this.wakeReason='Action invalidated';}this.pending=[];this.goal='Idle';this.reason=s.danger?'Waiting for threat to clear':!known&&!unknown&&!s.cargo&&!s.materials&&!s.parts?'All accessible deposits exhausted or avoided':this.searchExhausted?'Search budget exhausted; retry scheduled':'No feasible tactical plan';this.retryAt=this.tick+100;this.idleKey=key;this.note(this.reason);}
}
}
