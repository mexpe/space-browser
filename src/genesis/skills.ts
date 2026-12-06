import type {State} from './types.ts';
import {actions} from './modules.ts';
const abstract=(steps:string[])=>steps.map(n=>/^Travel \d+$/.test(n)?'Travel $site':n);
type Skill={id:number;goal:string;steps:string[];observations:number;uses:number;failures:number;meanCredits:number;meanValue:number;meanTicks:number;last:number};
const value=(s:State)=>s.credits+4*s.cargo+12*s.materials+30*s.parts;
export class Skills{
interrupted=0;unavailable=0;generalized=0;validationChecks=0;library:Skill[]=[];candidates:Skill[]=[];learned=0;reused=0;rejected=0;completed=0;abandoned=0;events:string[]=[];
private active:{goal:string;steps:string[];start:State;tick:number;id?:number;executed:number}|null=null;
private note(s:string){this.events.unshift(s);this.events.length=Math.min(32,this.events.length);}
begin(goal:string,steps:string[],s:State,tick:number,id?:number){this.active=steps.length>=2&&steps.length<=8?{goal,steps:[...steps],start:s,tick,id,executed:0}:null;}
interrupt(tick:number,failed=false){if(this.active?.id!==undefined&&!failed)this.interrupted++;if(failed&&this.active?.id!==undefined){const k=this.library.find(x=>x.id===this.active?.id);if(k){k.failures++;if(k.failures>=3&&k.failures*2>=k.uses){this.library=this.library.filter(x=>x!==k);this.abandoned++;this.note(tick+': retired '+k.id);}}}this.active=null;}
record(s:State,tick:number,finished:boolean){const a=this.active;if(!a)return;a.executed++;if(!finished)return;if(a.executed!==a.steps.length){this.interrupt(tick);return;}this.active=null;const delta=value(s)-value(a.start),cash=s.credits-a.start.credits;
const steps=abstract(a.steps);
let k=[...this.library,...this.candidates].find(x=>x.goal===a.goal&&x.steps.join('|')===steps.join('|'));
if(!k){k={id:0,goal:a.goal,steps,observations:0,uses:0,failures:0,meanCredits:0,meanValue:0,meanTicks:0,last:tick};this.candidates.push(k);if(this.candidates.length>32)this.candidates.shift();}
k.observations++;k.meanCredits+=(cash-k.meanCredits)/k.observations;k.meanValue+=(delta-k.meanValue)/k.observations;k.meanTicks+=(tick-a.tick+1-k.meanTicks)/k.observations;k.last=tick;
if(a.id!==undefined)this.completed++;
if(!k.id&&k.observations>=5&&k.meanValue>=0){this.candidates=this.candidates.filter(x=>x!==k);if(this.library.length>=16){this.library.sort((a,b)=>a.last-b.last);this.library.shift();this.abandoned++;}k.id=++this.learned;if(k.steps.includes('Travel $site'))this.generalized++;this.library.push(k);this.note(tick+': learned '+k.id+' '+k.goal);}
}
find(goal:string,s:State,test:(s:State)=>boolean,allowed:(n:string)=>boolean,tick:number):string[]|null{
if(s.danger)return null;
for(const k of this.library.filter(k=>k.goal===goal&&k.meanValue>=0&&!(s.hull===6&&k.steps.some(n=>n.startsWith('Travel ')||n==='Mine'||n==='Survey'||n==='Return to station'))).sort((a,b)=>b.last-a.last)){
const parameterized=k.steps.includes('Travel $site');
const targets=parameterized?s.sites.filter(v=>v.risk<0.8&&(goal==='Explore'?v.ore===null:(v.ore??0)>0)).sort((a,b)=>a.distance-b.distance).slice(0,4).map(v=>v.id):[null];
for(const target of targets){const steps=k.steps.map(n=>n==='Travel $site'?'Travel '+target:n);let x=s;let valid=true;this.validationChecks++;
for(const n of steps){if(!allowed(n)){valid=false;break;}const y=actions(x).find(a=>a.name===n)?.apply(x);if(!y){valid=false;break;}x=y;}
if(!valid||!test(x)||value(x)<value(s)){this.rejected++;this.unavailable++;continue;}k.uses++;this.reused++;this.begin(goal,steps,s,tick,k.id);return steps;}
}return null;
}
}
