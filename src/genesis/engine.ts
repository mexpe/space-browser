export type Site={id:number;distance:number;ore:number|null;risk:number};
export type State={fuel:number;cargo:number;credits:number;ore:number;location:'station'|'belt';danger:boolean;level:number;site:number;sites:Site[];modules:{tank:number;cargo:number;miner:number;engine:number};hull:number;industry:{refinery:number;factory:number;warehouse:number;reactor:number;trade:number;shipyard:number};materials:number;parts:number;frontier:number;stationLevel?:number;stationModules?:{storage:number;industry:number;trade:number;shipyard:number}};
type Action={name:string;cost:number;apply:(s:State)=>State|null};
const replace=(s:State,id:number,patch:Partial<Site>)=>s.sites.map(x=>x.id===id?{...x,...patch}:x);
const current=(s:State)=>s.sites.find(x=>x.id===s.site)!;
export const capacity=(s:State)=>20+s.modules.tank*8;
export const hold=(s:State)=>5+s.modules.cargo*3+(s.stationModules?.storage??0)*40+(s.hull===6?80:0);
const distance=(s:State,site:Site)=>Math.max(1,site.distance-Math.floor(s.modules.engine/2));
export const moduleCost=(s:State,k:keyof State['modules'])=>20+15*s.modules[k]+5*s.hull;
const industrial=['warehouse','reactor','refinery','factory','trade','shipyard'] as const;
type Industrial=typeof industrial[number];
const prices:Record<Industrial,number>={warehouse:40,reactor:60,refinery:80,factory:120,trade:60,shipyard:200};
const eligible=(s:State,k:Industrial)=>!s.industry[k]&&s.hull>=1&&(k==='warehouse'||k==='reactor'||(k==='refinery'&&!!s.industry.warehouse&&!!s.industry.reactor)||(k==='factory'&&!!s.industry.refinery)||(k==='trade'&&!!s.industry.refinery)||(k==='shipyard'&&s.hull>=3&&!!s.industry.factory));
const nextIndustry=(s:State)=>industrial.find(k=>eligible(s,k));
export const projectReserve=(s:State)=>{
const active=nextIndustry(s)==='shipyard';
const parts=active?Math.min(5,s.parts):0;
const materials=active?Math.min(s.materials,2*(5-parts)):0;
const ore=active?Math.min(s.cargo,Math.max(0,4*(5-parts)-2*materials)):0;
return {active,parts,materials,ore,credits:active?Math.min(s.credits,204):0};
};
const keys=['tank','cargo','miner','engine'] as const;
function actions(s:State):Action[]{return [
...s.sites.map(site=>({name:'Travel '+site.id,cost:distance(s,site),apply:(x:State):State|null=>x.hull<6&&x.location==='station'&&!x.danger&&x.fuel>=2*distance(x,site)+1&&site.risk<0.8?{...x,location:'belt',site:site.id,fuel:x.fuel-distance(x,site),ore:site.ore??0}:null})),
{name:'Return to station',cost:s.location==='belt'?distance(s,current(s)):2,apply:x=>x.location==='belt'&&x.fuel>=distance(x,current(x))?{...x,location:'station',fuel:x.fuel-distance(x,current(x))}:null},
{name:'Survey',cost:2,apply:x=>x.location==='belt'&&!x.danger&&current(x).ore===null&&x.fuel>distance(x,current(x))?{...x,fuel:x.fuel-1,sites:replace(x,x.site,{ore:0})}:null},
{name:'Mine',cost:3,apply:x=>x.location==='belt'&&!x.danger&&x.ore>0&&x.cargo<hold(x)&&x.fuel>distance(x,current(x))?{...x,ore:x.ore-Math.min(x.ore,hold(x)-x.cargo,1+x.modules.miner),cargo:x.cargo+Math.min(x.ore,hold(x)-x.cargo,1+x.modules.miner),fuel:x.fuel-1,sites:replace(x,x.site,{ore:x.ore-Math.min(x.ore,hold(x)-x.cargo,1+x.modules.miner)})}:null},
...industrial.map(k=>({name:'Install '+k,cost:3,apply:(x:State):State|null=>x.location==='station'&&eligible(x,k)&&x.credits>=prices[k]+4&&(k!=='shipyard'||x.parts>=5)?{...x,credits:x.credits-prices[k],parts:x.parts-(k==='shipyard'?5:0),industry:{...x.industry,[k]:1}}:null})),
{name:'Refine',cost:2,apply:x=>x.location==='station'&&x.industry.refinery&&x.cargo>=2&&x.materials<40&&x.credits>=5?{...x,cargo:x.cargo-2,materials:x.materials+1,credits:x.credits-1}:null},
{name:'Manufacture',cost:2,apply:x=>x.location==='station'&&x.industry.factory&&x.materials>=2&&x.parts<20&&x.credits>=5?{...x,materials:x.materials-2,parts:x.parts+1,credits:x.credits-1}:null},
{name:'Sell materials',cost:1,apply:x=>{const n=x.materials-projectReserve(x).materials;return x.location==='station'&&n>0?{...x,credits:x.credits+n*(x.industry.trade?14:12),materials:x.materials-n}:null;}},
{name:'Sell parts',cost:1,apply:x=>{const n=x.parts-projectReserve(x).parts;return x.location==='station'&&n>0?{...x,credits:x.credits+n*(x.industry.trade?36:30),parts:x.parts-n}:null;}},
{name:'Sell',cost:1,apply:x=>{const n=x.cargo-projectReserve(x).ore;return x.location==='station'&&n>0?{...x,credits:x.credits+n*4,cargo:x.cargo-n}:null;}},
{name:'Buy ore',cost:1,apply:x=>x.location==='station'&&x.cargo<hold(x)&&x.credits>=10?{...x,cargo:x.cargo+1,credits:x.credits-6}:null},
{name:'Buy materials',cost:1,apply:x=>x.location==='station'&&x.materials<40&&x.credits>=22?{...x,materials:x.materials+1,credits:x.credits-18}:null},
{name:'Buy parts',cost:1,apply:x=>x.location==='station'&&x.parts<20&&x.credits>=49?{...x,parts:x.parts+1,credits:x.credits-45}:null},
{name:'Refuel',cost:1,apply:x=>x.location==='station'&&x.fuel<capacity(x)&&x.credits>=2?{...x,fuel:capacity(x),credits:x.credits-2}:null},
...keys.map(k=>({name:'Upgrade '+k,cost:2,apply:(x:State):State|null=>x.location==='station'&&x.hull<6&&x.modules[k]<x.hull+2&&x.credits>=moduleCost(x,k)+4?{...x,credits:x.credits-moduleCost(x,k),modules:{...x.modules,[k]:x.modules[k]+1},level:x.level+1}:null})),
{name:'Expand hull',cost:3,apply:x=>x.location==='station'&&x.hull<5&&keys.reduce((a,k)=>a+x.modules[k],0)>=4*(x.hull+1)&&x.credits>=80*(x.hull+1)+4?{...x,hull:x.hull+1,credits:x.credits-80*(x.hull+1)}:null}
];}
export function plan(start:State,goal:(s:State)=>boolean,limit=400,allowed?:(name:string)=>boolean,diagnostics?:{exhausted:boolean;expanded?:number}):string[]|null{
const queue=[{s:start,p:[] as string[],cost:0}],seen=new Map<string,number>();seen.set(JSON.stringify(start),0);
for(let i=0;i<limit&&queue.length;i++){queue.sort((a,b)=>a.cost-b.cost);const n=queue.shift()!;if(diagnostics)diagnostics.expanded=(diagnostics.expanded??0)+1;if(goal(n.s))return n.p;for(const a of actions(n.s)){if(allowed&&!allowed(a.name))continue;const s=a.apply(n.s);if(!s)continue;const k=JSON.stringify(s),cost=n.cost+a.cost;if((seen.get(k)??Infinity)<=cost)continue;seen.set(k,cost);queue.push({s,p:[...n.p,a.name],cost});}}if(diagnostics)diagnostics.exhausted=queue.length>0;return null;
}
export type Drone={id:number;role:'miner'|'scout'|'merchant';due:number;site:number|null;missions:number;cargo:number;level:number;expenses:number;revenue:number;phase:'idle'|'travel'|'return'};
export class Genesis{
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
if(s!==this.state){this.state=s;this.pending=[];this.idleKey='';}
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
{role:'scout',score:s.frontier<4096&&scouts<(s.hull===6?5:3)?(scouts===0?80:ore<20&&unknown===0?45:0):0,cost:300},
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
if(u){if(!pay(d,2))continue;const ore=u.id%4===0?0:30+(u.id*37)%91;s={...s,sites:replace(s,u.id,{ore}),ore:s.site===u.id?ore:s.ore};}
else if(s.frontier<4096&&s.sites.filter(v=>v.risk<0.8&&(v.ore===null||(v.ore??0)>0)).length<Math.max(2,this.fleet.filter(x=>x.role==='miner').length+1)){
const keep=s.sites.filter(v=>v.id===s.site||v.ore===null||(v.ore??0)>0||this.fleet.some(x=>x.site===v.id&&x.phase==='travel'));
if(keep.length>=12||!pay(d,2))continue;const id=s.frontier;s={...s,frontier:id+1,sites:[...keep,{id,distance:2+id%8,ore:null,risk:0}]};}
else continue;
}else if(d.role==='miner'){
if(d.phase==='return'){if(s.location!=='station')continue;const n=Math.min(d.cargo,hold(s)-s.cargo);if(n<=0)continue;s={...s,cargo:s.cargo+n};d.cargo-=n;this.fleetDelivered+=n;if(d.cargo===0){d.phase='idle';d.site=null;}}
else if(d.phase==='travel'){const v=s.sites.find(v=>v.id===d.site);const n=v&&v.risk<0.8?Math.min(5+3*(d.level-1),v.ore??0):0;if(v&&n>0){s={...s,sites:replace(s,v.id,{ore:v.ore!-n}),ore:s.site===v.id?v.ore!-n:s.ore};d.cargo=n;d.phase='return';d.due=this.tick+v.distance+2;}else{d.phase='idle';d.site=null;} }
else{if(s.cargo>=hold(s)*0.8)continue;const v=s.sites.filter(v=>(v.ore??0)>0&&v.risk<0.8&&!this.fleet.some(x=>x.phase==='travel'&&x.site===v.id)).sort((a,b)=>a.distance-b.distance)[0];if(!v||!pay(d,2+Math.ceil(v.distance/3)))continue;d.site=v.id;d.phase='travel';d.due=this.tick+v.distance+2;continue;}
}else{
if(s.location!=='station'||s.cargo<5||!pay(d,2))continue;const n=Math.min(5,s.cargo);s={...s,cargo:s.cargo-n,credits:s.credits+n*4};d.revenue+=n*4;this.fleetRevenue+=n*4;d.due=this.tick+12;
}
d.missions++;this.fleetMissions++;
}
if(s!==this.state){this.state=s;this.pending=[];this.idleKey='';}
}
state:State={fuel:20,cargo:0,credits:4,ore:100,location:'station',danger:false,level:0,site:0,hull:0,industry:{warehouse:0,reactor:0,refinery:0,factory:0,trade:0,shipyard:0},materials:0,parts:0,frontier:12,modules:{tank:0,cargo:0,miner:0,engine:0},sites:Array.from({length:12},(_,id)=>({id,distance:2+id%5,ore:id===0?100:null,risk:0}))};
tick=0;goal='';pending:string[]=[];scores:{name:string;score:number}[]=[];log:string[]=[];reason='';private idleKey='';planningCalls=0;expandedNodes=0;planningMs=0;strategy='';searchExhausted=false;private retryAt=0;
private note(message:string){this.log.unshift(this.tick+': '+message);this.log.length=Math.min(100,this.log.length);}
setDanger(value:boolean){if(value===this.state.danger)return;const s=this.state;this.state={...s,danger:value,sites:value&&s.location==='belt'?replace(s,s.site,{risk:Math.min(1,current(s).risk+0.4)}):s.sites};this.pending=[];this.idleKey='';this.note(value?'Threat detected; memory updated if in belt':'Threat cleared');}
step(){this.tick++;this.stationStep();this.fleetStep();let s=this.state;if(!s.danger&&s.location==='station'&&!s.sites.some(v=>v.risk<0.8&&(v.ore===null||v.ore>0))&&s.frontier<120){const id=s.frontier;s={...s,frontier:id+1,sites:[...s.sites.filter(v=>v.id===s.site||v.ore===null||(v.ore??0)>0).slice(-11),{id,distance:2+id%8,ore:null,risk:0}]};this.state=s;this.pending=[];this.note('New survey signal '+id);}const key=JSON.stringify(s);if(this.idleKey===key&&(!this.searchExhausted||this.tick<this.retryAt))return;
const known=s.hull<6&&s.sites.some(x=>(x.ore??0)>0&&x.risk<0.8),unknown=s.hull<6&&s.sites.some(x=>x.ore===null&&x.risk<0.8);
const target=nextIndustry(s);this.strategy=s.hull===6?'Operate station':target?'Install '+target:s.hull<3?'Expand industrial capacity':'Grow economy';const saving=target!==undefined;const reserveParts=target==='shipyard';const goals=[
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
{name:'Refuel',score:s.hull===6?0:Math.min(90,(capacity(s)-s.fuel)*4),test:(x:State)=>x.fuel===capacity(x)},
...keys.map(k=>({name:'Upgrade '+k,score:s.hull<6&&(!saving||s.credits>=prices[target!]+moduleCost(s,k)+4)&&s.modules[k]<s.hull+2&&s.credits>=moduleCost(s,k)+4?55+({tank:4,cargo:8,miner:12,engine:6}[k])-s.modules[k]*8:0,test:(x:State)=>x.modules[k]>s.modules[k]})),
{name:'Expand hull',score:(!saving||s.credits>=prices[target!]+80*(s.hull+1)+4 )&&s.hull<5&&keys.reduce((a,k)=>a+s.modules[k],0)>=4*(s.hull+1)&&s.credits>=80*(s.hull+1)+4?85:0,test:(x:State)=>x.hull>s.hull},
{name:'Earn credits',score:((!s.danger&&known)||s.cargo>0||s.materials>0||s.parts>0)?(reserveParts&&s.parts<5?40:45+s.cargo*5):0,test:(x:State)=>x.credits>=s.credits+4||(s.cargo>0&&x.cargo===0&&x.credits>s.credits)},
{name:'Explore',score:!s.danger&&unknown?(known?15:65):0,test:(x:State)=>x.sites.some((v,i)=>v.ore!==null&&s.sites[i].ore===null)}
];goals.sort((a,b)=>b.score-a.score);this.scores=goals.map(({name,score})=>({name,score}));
if(!this.pending.length){this.searchExhausted=false;this.goal='Idle';for(const g of goals){if(g.score<=0)continue;this.planningCalls++;const travel=(n:string)=>n.startsWith('Travel ')||n==='Return to station'||n==='Refuel';
const allowed=(n:string)=>{
if(g.name==='Buy project parts')return travel(n)||n==='Buy parts';
if(g.name==='Buy project materials')return travel(n)||n==='Buy materials';
if(g.name==='Buy project ore')return travel(n)||n==='Buy ore';
if(g.name==='Safety'||g.name==='Refuel')return travel(n);
if(g.name==='Acquire ore')return travel(n)||n==='Mine';
if(g.name==='Explore')return travel(n)||n==='Survey';
if(g.name==='Refine ore')return travel(n)||n==='Refine';
if(g.name==='Manufacture components'||g.name==='Produce shipyard components')return travel(n)||n==='Manufacture';
if(g.name==='Trade products')return travel(n)||n==='Sell materials'||(!reserveParts&&n==='Sell parts');
if(g.name==='Earn credits')return travel(n)||n==='Mine'||n==='Sell'||n==='Sell materials'||(!reserveParts&&n==='Sell parts');
if(g.name.startsWith('Industrial investment'))return travel(n)||n==='Install '+target;
return travel(n)||n===g.name;
};const diagnostics={exhausted:false,expanded:0};const started=performance.now();const p=plan(s,g.test,400,allowed,diagnostics);this.planningMs+=performance.now()-started;this.expandedNodes+=diagnostics.expanded;this.searchExhausted||=diagnostics.exhausted;if(p?.length){this.goal=g.name;this.pending=p;break;}}}
const name=this.pending.shift();let next=actions(s).find(a=>a.name===name)?.apply(s);
if(next){if(name==='Survey'){const ore=s.site%4===0?0:30+(s.site*37)%91;next={...next,ore,sites:replace(next,s.site,{ore})};this.pending=[];this.note('Survey site '+s.site+': '+ore+' ore discovered');}this.state=next;if(nextIndustry(next)!==target||name==='Mine'&&reserveParts||name==='Refine'&&reserveParts||name==='Manufacture'&&reserveParts)this.pending=[];this.reason='';this.note(this.goal+' / '+name);}
else{this.pending=[];this.goal='Idle';this.reason=s.danger?'Waiting for threat to clear':!known&&!unknown&&!s.cargo&&!s.materials&&!s.parts?'All accessible deposits exhausted or avoided':this.searchExhausted?'Search budget exhausted; retry scheduled':'No feasible tactical plan';this.retryAt=this.tick+100;this.idleKey=key;this.note(this.reason);}
}
}
