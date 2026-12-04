export type State = {fuel:number; cargo:number; credits:number; ore:number; location:'station'|'belt'; danger:boolean; level:number};
type Action = {name:string; cost:number; apply:(s:State)=>State|null};
const actions:Action[]=[
{name:'Travel to belt',cost:2,apply:s=>s.location==='station'&&s.fuel>=2&&!s.danger?{...s,location:'belt',fuel:s.fuel-2}:null},
{name:'Return to station',cost:2,apply:s=>s.location==='belt'&&s.fuel>=2?{...s,location:'station',fuel:s.fuel-2}:null},
{name:'Mine',cost:3,apply:s=>s.location==='belt'&&!s.danger&&s.ore>0&&s.cargo<5&&s.fuel>=3?{...s,ore:s.ore-1,cargo:s.cargo+1,fuel:s.fuel-1}:null},
{name:'Sell',cost:1,apply:s=>s.location==='station'&&s.cargo>0?{...s,credits:s.credits+s.cargo*4,cargo:0}:null},
{name:'Refuel',cost:1,apply:s=>s.location==='station'&&s.fuel<20&&s.credits>=2?{...s,fuel:20,credits:s.credits-2}:null},
{name:'Upgrade',cost:2,apply:s=>s.location==='station'&&s.credits>=20&&s.level<3?{...s,credits:s.credits-20,level:s.level+1}:null}
];
export function plan(start:State,goal:(s:State)=>boolean,limit=400):string[]|null {
 const queue=[{s:start,p:[] as string[],cost:0}]; const seen=new Set<string>();
 for(let i=0;i<limit&&queue.length;i++){queue.sort((a,b)=>a.cost-b.cost);const n=queue.shift()!;const key=JSON.stringify(n.s);if(seen.has(key))continue;seen.add(key);if(goal(n.s))return n.p;for(const a of actions){const s=a.apply(n.s);if(s&&!seen.has(JSON.stringify(s)))queue.push({s,p:[...n.p,a.name],cost:n.cost+a.cost});}}
 return null;
}
export class Genesis {
 state:State={fuel:20,cargo:0,credits:4,ore:100,location:'station',danger:false,level:0};
 tick=0; goal=''; pending:string[]=[]; scores:{name:string;score:number}[]=[]; log:string[]=[];
 setDanger(value:boolean){this.state.danger=value;this.pending=[];}
 step(){this.tick++;const s=this.state;const goals=[
 {name:'Safety',score:s.danger&&s.location==='belt'?100:0,test:(x:State)=>x.location==='station'},
 {name:'Refuel',score:(20-s.fuel)*4,test:(x:State)=>x.fuel===20},
 {name:'Upgrade',score:s.level<3?Math.min(70,20+s.credits*2):0,test:(x:State)=>x.level>s.level},
 {name:'Earn credits',score:s.danger?0:45+s.cargo*5,test:(x:State)=>x.credits>=s.credits+4}
 ];goals.sort((a,b)=>b.score-a.score);this.scores=goals.map(({name,score})=>({name,score}));
 if(!this.pending.length|| (s.danger&&s.location==='belt'&&this.goal!=='Safety')){this.pending=[];this.goal='Idle';for(const g of goals){if(g.score<=0)continue;const p=plan(s,g.test);if(p?.length){this.goal=g.name;this.pending=p;break;}}}
 const name=this.pending.shift();const next=actions.find(a=>a.name===name)?.apply(s);if(next)this.state=next;else this.pending=[];
 this.log.unshift(this.tick+': '+this.goal+' / '+(next?name:'Wait'));this.log.length=Math.min(100,this.log.length);
 }
}
