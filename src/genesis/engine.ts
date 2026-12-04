export type Site={id:number;distance:number;ore:number|null;risk:number};
export type State={fuel:number;cargo:number;credits:number;ore:number;location:'station'|'belt';danger:boolean;level:number;site:number;sites:Site[];modules:{tank:number;cargo:number;miner:number;engine:number};hull:number};
type Action={name:string;cost:number;apply:(s:State)=>State|null};
const replace=(s:State,id:number,patch:Partial<Site>)=>s.sites.map(x=>x.id===id?{...x,...patch}:x);
const current=(s:State)=>s.sites.find(x=>x.id===s.site)!;
export const capacity=(s:State)=>20+s.modules.tank*8;
export const hold=(s:State)=>5+s.modules.cargo*3;
const distance=(s:State,site:Site)=>Math.max(1,site.distance-Math.floor(s.modules.engine/2));
export const moduleCost=(s:State,k:keyof State['modules'])=>20+15*s.modules[k]+5*s.hull;
const keys=['tank','cargo','miner','engine'] as const;
function actions(s:State):Action[]{return [
...s.sites.map(site=>({name:'Travel '+site.id,cost:distance(s,site),apply:(x:State):State|null=>x.location==='station'&&!x.danger&&x.fuel>=2*distance(x,site)+1&&site.risk<0.8?{...x,location:'belt',site:site.id,fuel:x.fuel-distance(x,site),ore:site.ore??0}:null})),
{name:'Return to station',cost:s.location==='belt'?distance(s,current(s)):2,apply:x=>x.location==='belt'&&x.fuel>=distance(x,current(x))?{...x,location:'station',fuel:x.fuel-distance(x,current(x))}:null},
{name:'Survey',cost:2,apply:x=>x.location==='belt'&&!x.danger&&current(x).ore===null&&x.fuel>distance(x,current(x))?{...x,fuel:x.fuel-1,sites:replace(x,x.site,{ore:0})}:null},
{name:'Mine',cost:3,apply:x=>x.location==='belt'&&!x.danger&&x.ore>0&&x.cargo<hold(x)&&x.fuel>distance(x,current(x))?{...x,ore:x.ore-Math.min(x.ore,hold(x)-x.cargo,1+x.modules.miner),cargo:x.cargo+Math.min(x.ore,hold(x)-x.cargo,1+x.modules.miner),fuel:x.fuel-1,sites:replace(x,x.site,{ore:x.ore-Math.min(x.ore,hold(x)-x.cargo,1+x.modules.miner)})}:null},
{name:'Sell',cost:1,apply:x=>x.location==='station'&&x.cargo>0?{...x,credits:x.credits+x.cargo*4,cargo:0}:null},
{name:'Refuel',cost:1,apply:x=>x.location==='station'&&x.fuel<capacity(x)&&x.credits>=2?{...x,fuel:capacity(x),credits:x.credits-2}:null},
...keys.map(k=>({name:'Upgrade '+k,cost:2,apply:(x:State):State|null=>x.location==='station'&&x.modules[k]<x.hull+2&&x.credits>=moduleCost(x,k)+4?{...x,credits:x.credits-moduleCost(x,k),modules:{...x.modules,[k]:x.modules[k]+1},level:x.level+1}:null})),
{name:'Expand hull',cost:3,apply:x=>x.location==='station'&&x.hull<5&&keys.reduce((a,k)=>a+x.modules[k],0)>=4*(x.hull+1)&&x.credits>=80*(x.hull+1)+4?{...x,hull:x.hull+1,credits:x.credits-80*(x.hull+1)}:null}
];}
export function plan(start:State,goal:(s:State)=>boolean,limit=400):string[]|null{
const queue=[{s:start,p:[] as string[],cost:0}],seen=new Map<string,number>();seen.set(JSON.stringify(start),0);
for(let i=0;i<limit&&queue.length;i++){queue.sort((a,b)=>a.cost-b.cost);const n=queue.shift()!;if(goal(n.s))return n.p;for(const a of actions(n.s)){const s=a.apply(n.s);if(!s)continue;const k=JSON.stringify(s),cost=n.cost+a.cost;if((seen.get(k)??Infinity)<=cost)continue;seen.set(k,cost);queue.push({s,p:[...n.p,a.name],cost});}}return null;
}
export class Genesis{
state:State={fuel:20,cargo:0,credits:4,ore:100,location:'station',danger:false,level:0,site:0,hull:0,modules:{tank:0,cargo:0,miner:0,engine:0},sites:Array.from({length:12},(_,id)=>({id,distance:2+id%5,ore:id===0?100:null,risk:0}))};
tick=0;goal='';pending:string[]=[];scores:{name:string;score:number}[]=[];log:string[]=[];reason='';private idleKey='';planningCalls=0;
private note(message:string){this.log.unshift(this.tick+': '+message);this.log.length=Math.min(100,this.log.length);}
setDanger(value:boolean){if(value===this.state.danger)return;const s=this.state;this.state={...s,danger:value,sites:value&&s.location==='belt'?replace(s,s.site,{risk:Math.min(1,current(s).risk+0.4)}):s.sites};this.pending=[];this.idleKey='';this.note(value?'Threat detected; memory updated if in belt':'Threat cleared');}
step(){this.tick++;const s=this.state;const key=JSON.stringify(s);if(this.idleKey===key)return;
const known=s.sites.some(x=>(x.ore??0)>0&&x.risk<0.8),unknown=s.sites.some(x=>x.ore===null&&x.risk<0.8);
const goals=[
{name:'Safety',score:s.danger&&s.location==='belt'?1000:0,test:(x:State)=>x.location==='station'},
{name:'Refuel',score:Math.min(90,(capacity(s)-s.fuel)*4),test:(x:State)=>x.fuel===capacity(x)},
...keys.map(k=>({name:'Upgrade '+k,score:s.modules[k]<s.hull+2&&s.credits>=moduleCost(s,k)+4?55+({tank:4,cargo:8,miner:12,engine:6}[k])-s.modules[k]*8:0,test:(x:State)=>x.modules[k]>s.modules[k]})),
{name:'Expand hull',score:s.hull<5&&keys.reduce((a,k)=>a+s.modules[k],0)>=4*(s.hull+1)&&s.credits>=80*(s.hull+1)+4?85:0,test:(x:State)=>x.hull>s.hull},
{name:'Earn credits',score:((!s.danger&&known)||s.cargo>0)?45+s.cargo*5:0,test:(x:State)=>x.credits>=s.credits+4||(s.cargo>0&&x.cargo===0&&x.credits>s.credits)},
{name:'Explore',score:!s.danger&&unknown?(known?15:65):0,test:(x:State)=>x.sites.some((v,i)=>v.ore!==null&&s.sites[i].ore===null)}
];goals.sort((a,b)=>b.score-a.score);this.scores=goals.map(({name,score})=>({name,score}));
if(!this.pending.length){this.goal='Idle';for(const g of goals){if(g.score<=0)continue;this.planningCalls++;const p=plan(s,g.test);if(p?.length){this.goal=g.name;this.pending=p;break;}}}
const name=this.pending.shift();let next=actions(s).find(a=>a.name===name)?.apply(s);
if(next){if(name==='Survey'){const ore=s.site%4===0?0:30+(s.site*37)%91;next={...next,ore,sites:replace(next,s.site,{ore})};this.pending=[];this.note('Survey site '+s.site+': '+ore+' ore discovered');}this.state=next;this.reason='';this.note(this.goal+' / '+name);}
else{this.pending=[];this.goal='Idle';this.reason=s.danger?'Waiting for threat to clear':!known&&!unknown&&!s.cargo?'All accessible deposits exhausted or avoided':'No feasible plan within search budget';this.idleKey=key;this.note(this.reason);}
}
}
