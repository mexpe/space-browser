import {Genesis} from './engine.ts';
export type Individual={id:number;parent:number|null;born:number;generation:number;engine:Genesis};
export class Population{
 tick=0;limit=16;births=0;investment=0;events:string[]=[];agents:Individual[]=[{id:1,parent:null,born:0,generation:0,engine:new Genesis()}];
 deposits=new Map<number,number>(); private projects=new Map<number,number>();
 private note(s:string){this.events.unshift(this.tick+': '+s);this.events.length=Math.min(64,this.events.length);}
 private sync(g:Genesis){const s=g.state;let changed=false;const sites=s.sites.map(v=>{if(v.ore===null)return v;const ore=this.deposits.get(v.id);if(ore===undefined){this.deposits.set(v.id,v.ore);return v;}if(ore===v.ore)return v;changed=true;return {...v,ore};});if(changed){g.state={...s,sites,ore:sites.find(v=>v.id===s.site)?.ore??0};}}
 step(){this.tick++;const active=[...this.agents];const offset=this.tick%active.length;
 for(let i=0;i<active.length;i++){const a=active[(i+offset)%active.length],g=a.engine;g.surveyOre=id=>this.deposits.get(id)??(id%4===0?0:30+(id*37)%91);this.sync(g);g.step();for(const v of g.state.sites){if(v.ore!==null)this.deposits.set(v.id,Math.min(this.deposits.get(v.id)??v.ore,v.ore));}this.sync(g);
 const due=this.projects.get(a.id);if(due!==undefined&&due<=this.tick){this.projects.delete(a.id);const child=new Genesis();const base=child.state;const start=12+((this.agents.length-1)%9)*12;const sites=base.sites.map((v,j)=>({...v,id:start+j,ore:j===0?(this.deposits.get(start)??(start%4===0?0:30+(start*37)%91)):null}));child.state={...base,site:start,sites,ore:sites[0].ore??0,frontier:start+12};this.agents.push({id:this.agents.length+1,parent:a.id,born:this.tick,generation:a.generation+1,engine:child});this.births++;this.note('Birth '+this.agents.length+' from '+a.id);}
 if(this.tick%200===a.id%200&&!this.projects.has(a.id)&&this.agents.length+this.projects.size<this.limit&&g.state.hull===6&&g.state.industry.shipyard&&!g.state.danger&&g.state.credits>=30000){const cost=5000+10*18+5*45+4;g.state={...g.state,credits:g.state.credits-cost};this.investment+=cost;this.projects.set(a.id,this.tick+200);this.note('Construction by '+a.id);}
 }}
 snapshot(){return {tick:this.tick,count:this.agents.length,births:this.births,investment:this.investment,knownDeposits:this.deposits.size,remainingKnownOre:[...this.deposits.values()].reduce((a,b)=>a+b,0),projects:[...this.projects],events:this.events,individuals:this.agents.map(a=>({id:a.id,parent:a.parent,born:a.born,generation:a.generation,tick:a.engine.tick,hull:a.engine.state.hull,credits:a.engine.state.credits,goal:a.engine.goal,planningCalls:a.engine.planningCalls,planningMs:Math.round(a.engine.planningMs),fleet:a.engine.fleet.length}))};}
}
