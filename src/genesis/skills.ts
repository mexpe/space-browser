import type {State} from './types.ts';
import {actions} from './modules.ts';
const abstract=(steps:string[])=>steps.map(n=>/^Travel \d+$/.test(n)?'Travel $site':n);
export type SkillTemplate={goal:string;steps:string[]};
type Skill={id:number;goal:string;steps:string[];observations:number;uses:number;failures:number;meanCredits:number;meanValue:number;meanTicks:number;last:number};
const value=(s:State)=>s.credits+4*s.cargo+12*s.materials+30*s.parts;
export class Skills{
interrupted=0;unavailable=0;generalized=0;validationChecks=0;library:Skill[]=[];candidates:Skill[]=[];learned=0;reused=0;rejected=0;completed=0;abandoned=0;events:string[]=[];
inherited=0;
composed=0;
compositionChecks=0;

private readonly compositionEnabled:boolean;
constructor(compositionEnabled=true){this.compositionEnabled=compositionEnabled;}

private variants(skill:Skill,state:State){
 if(!skill.steps.includes('Travel $site'))return [[...skill.steps]];
 return state.sites
  .filter(site=>site.risk<0.8&&(skill.goal==='Explore'?site.ore===null:(site.ore??0)>0))
  .sort((a,b)=>a.distance-b.distance)
  .slice(0,4)
  .map(site=>skill.steps.map(step=>step==='Travel $site'?'Travel '+site.id:step));
}

private simulate(initial:State,steps:string[],allowed:(name:string)=>boolean){
 let current=initial;
 for(const step of steps){
  if(!allowed(step))return null;
  const next=actions(current).find(action=>action.name===step)?.apply(current);
  if(!next)return null;
  current=next;
 }
 return current;
}

private compose(goal:string,state:State,test:(state:State)=>boolean,allowed:(name:string)=>boolean,tick:number){
 if(!this.compositionEnabled)return null;
 const trusted=this.library.filter(skill=>skill.observations>=5&&skill.meanValue>=0&&skill.failures<=skill.uses/2);
 const tails=trusted.filter(skill=>skill.goal===goal).slice(0,4);
 const prefixes=trusted.slice(0,4);
 let checked=0;
 for(const prefix of prefixes){
  for(const first of this.variants(prefix,state)){
   const middle=this.simulate(state,first,allowed);
   if(!middle||test(middle))continue;
   for(const tail of tails){
    if(prefix===tail)continue;
    for(const second of this.variants(tail,middle)){
     const steps=[...first,...second];
     if(steps.length>8)continue;
     if(checked===12)return null;
     checked++;
     this.compositionChecks++;
     const result=this.simulate(middle,second,allowed);
     if(!result||!test(result)||value(result)<value(state))continue;
     this.composed++;
     this.begin(goal,steps,state,tick);
     this.note(tick+': combined skills '+prefix.id+' + '+tail.id+' for '+goal);
     return steps;
    }
   }
  }
 }
 return null;
}

private nextId=0;
private portableLibrary(){
 return this.library.filter(skill=>skill.meanValue>=0&&skill.observations>=5&&skill.uses>skill.failures&&
  !skill.steps.some(step=>/^Travel \d+$/.test(step))).sort((a,b)=>b.uses-a.uses);
}

private knows(template:SkillTemplate){
 return this.library.some(local=>local.goal===template.goal&&local.steps.join('|')===template.steps.join('|'));
}

private addTemplate(template:SkillTemplate){
 if(this.library.length>=16||this.knows(template))return false;
 this.library.push({id:++this.nextId,goal:template.goal,steps:[...template.steps],observations:0,
  uses:0,failures:0,meanCredits:0,meanValue:0,meanTicks:0,last:0});
 return true;
}

inheritanceTemplates():SkillTemplate[]{
 return this.portableLibrary().slice(0,2).map(skill=>({goal:skill.goal,steps:[...skill.steps]}));
}
receiveInheritance(templates:SkillTemplate[]){
 for(const skill of templates)if(this.addTemplate(skill))this.inherited++;
}
inheritLibrary(parent:Skills){
 this.receiveInheritance(parent.inheritanceTemplates());
}

cultural=0;
templateFor(recipient:Skills){
 const skill=this.portableLibrary().find(template=>!recipient.knows(template));
 return skill&&recipient.library.length<16?{goal:skill.goal,steps:[...skill.steps]}:null;
}
receiveTemplate(template:SkillTemplate){
 if(!this.addTemplate(template))return false;
 this.cultural++;
 return true;
}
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
if(!k.id&&k.observations>=5&&k.meanValue>=0){this.candidates=this.candidates.filter(x=>x!==k);if(this.library.length>=16){this.library.sort((a,b)=>a.last-b.last);this.library.shift();this.abandoned++;}k.id=++this.nextId;this.learned++;if(k.steps.includes('Travel $site'))this.generalized++;this.library.push(k);this.note(tick+': learned '+k.id+' '+k.goal);}
}
find(goal:string,s:State,test:(s:State)=>boolean,allowed:(n:string)=>boolean,tick:number,compositionAllowed=allowed):string[]|null{
if(s.danger)return null;
for(const k of this.library.filter(k=>k.goal===goal&&k.meanValue>=0&&!(s.hull===6&&k.steps.some(n=>n.startsWith('Travel ')||n==='Mine'||n==='Survey'||n==='Return to station'))).sort((a,b)=>b.last-a.last)){
for(const steps of this.variants(k,s)){
this.validationChecks++;
const result=this.simulate(s,steps,allowed);
if(!result||!test(result)||value(result)<value(s)){this.rejected++;this.unavailable++;continue;}
k.uses++;this.reused++;this.begin(goal,steps,s,tick,k.id);return steps;}
}
return this.compose(goal,s,test,compositionAllowed,tick);
}
}
