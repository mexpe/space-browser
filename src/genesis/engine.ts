export type Site={id:number;distance:number;ore:number|null;risk:number};
export type State={fuel:number;cargo:number;credits:number;ore:number;location:'station'|'belt';danger:boolean;level:number;site:number;sites:Site[]};
type Action={name:string;cost:number;apply:(s:State)=>State|null};
const replace=(s:State,id:number,patch:Partial<Site>)=>s.sites.map(x=>x.id===id?{...x,...patch}:x);
const current=(s:State)=>s.sites.find(x=>x.id===s.site)!;
function actions(s:State):Action[]{return [
...s.sites.map(site=>({name:'Travel '+site.id,cost:site.distance,apply:(x:State):State|null=>x.location==='station'&&!x.danger&&x.fuel>=2*site.distance+1&&site.risk<0.8?{...x,location:'belt',site:site.id,fuel:x.fuel-site.distance,ore:site.ore??0}:null})),
{name:'Return to station',cost:2,apply:x=>x.location==='belt'&&x.fuel>=current(x).distance?{...x,location:'station',fuel:x.fuel-current(x).distance}:null},
{name:'Survey',cost:2,apply:x=>x.location==='belt'&&!x.danger&&current(x).ore===null&&x.fuel>current(x).distance?{...x,fuel:x.fuel-1,sites:replace(x,x.site,{ore:0})}:null},
{name:'Mine',cost:3,apply:x=>x.location==='belt'&&!x.danger&&x.ore>0&&x.cargo<5&&x.fuel>current(x).distance?{...x,ore:x.ore-1,cargo:x.cargo+1,fuel:x.fuel-1,sites:replace(x,x.site,{ore:x.ore-1})}:null},
{name:'Sell',cost:1,apply:x=>x.location==='station'&&x.cargo>0?{...x,credits:x.credits+x.cargo*4,cargo:0}:null},
{name:'Refuel',cost:1,apply:x=>x.location==='station'&&x.fuel<20&&x.credits>=2?{...x,fuel:20,credits:x.credits-2}:null},
{name:'Upgrade',cost:2,apply:x=>x.location==='station'&&x.credits>=20&&x.level<3?{...x,credits:x.credits-20,level:x.level+1}:null}
];}
export function plan(start:State,goal:(s:State)=>boolean,limit=400):string[]|null{
const queue=[{s:start,p:[] as string[],cost:0}],seen=new Map<string,number>();seen.set(JSON.stringify(start),0);
for(let i=0;i<limit&&queue.length;i++){queue.sort((a,b)=>a.cost-b.cost);const n=queue.shift()!;if(goal(n.s))return n.p;for(const a of actions(n.s)){const s=a.apply(n.s);if(!s)continue;const k=JSON.stringify(s),cost=n.cost+a.cost;if((seen.get(k)??Infinity)<=cost)continue;seen.set(k,cost);queue.push({s,p:[...n.p,a.name],cost});}}return null;
}
export class Genesis{
state:State={fuel:20,cargo:0,credits:4,ore:100,location:'station',danger:false,level:0,site:0,sites:Array.from({length:12},(_,id)=>({id,distance:2+id%5,ore:id===0?100:null,risk:0}))};
tick=0;goal='';pending:string[]=[];scores:{name:string;score:number}[]=[];log:string[]=[];reason='';private idleKey='';planningCalls=0;
private note(message:string){this.log.unshift(this.tick+': '+message);this.log.length=Math.min(100,this.log.length);}
setDanger(value:boolean){if(value===this.state.danger)return;const s=this.state;this.state={...s,danger:value,sites:value&&s.location==='belt'?replace(s,s.site,{risk:Math.min(1,current(s).risk+0.4)}):s.sites};this.pending=[];this.idleKey='';this.note(value?'Threat detected; memory updated if in belt':'Threat cleared');}
step(){this.tick++;const s=this.state;const key=JSON.stringify(s);if(this.idleKey===key)return;
const known=s.sites.some(x=>(x.ore??0)>0&&x.risk<0.8),unknown=s.sites.some(x=>x.ore===null&&x.risk<0.8);
const goals=[
{name:'Safety',score:s.danger&&s.location==='belt'?100:0,test:(x:State)=>x.location==='station'},
{name:'Refuel',score:(20-s.fuel)*4,test:(x:State)=>x.fuel===20},
{name:'Upgrade',score:s.level<3?Math.min(70,20+s.credits*2):0,test:(x:State)=>x.level>s.level},
{name:'Earn credits',score:!s.danger&&(known||s.cargo>0)?45+s.cargo*5:0,test:(x:State)=>x.credits>=s.credits+4},
{name:'Explore',score:!s.danger&&unknown?(known?15:65):0,test:(x:State)=>x.sites.some((v,i)=>v.ore!==null&&s.sites[i].ore===null)}
];goals.sort((a,b)=>b.score-a.score);this.scores=goals.map(({name,score})=>({name,score}));
if(!this.pending.length){this.goal='Idle';for(const g of goals){if(g.score<=0)continue;this.planningCalls++;const p=plan(s,g.test);if(p?.length){this.goal=g.name;this.pending=p;break;}}}
const name=this.pending.shift();let next=actions(s).find(a=>a.name===name)?.apply(s);
if(next){if(name==='Survey'){const ore=s.site%4===0?0:30+(s.site*37)%91;next={...next,ore,sites:replace(next,s.site,{ore})};this.pending=[];this.note('Survey site '+s.site+': '+ore+' ore discovered');}this.state=next;this.reason='';this.note(this.goal+' / '+name);}
else{this.pending=[];this.goal='Idle';this.reason=s.danger?'Waiting for threat to clear':!known&&!unknown&&!s.cargo?'All accessible deposits exhausted or avoided':'No feasible plan within search budget';this.idleKey=key;this.note(this.reason);}
}
}
