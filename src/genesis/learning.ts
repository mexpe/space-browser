export type Experience={attempts:number;successes:number;credits:number;reward:number;bias:number;last:number};
type ConsolidatedExperience={samples:number;meanReward:number;last:number};

export class Learning{
private readonly memory=new Map<string,ConsolidatedExperience>();
private readonly memoryEnabled:boolean;
constructor(memoryEnabled=true){this.memoryEnabled=memoryEnabled;}

longTermSnapshot(){
 return [...this.memory].map(([activity,entry])=>({activity,...entry}));
}

private consolidate(activity:string,reward:number,tick:number){
 if(!this.memoryEnabled)return;
 let entry=this.memory.get(activity);
 if(!entry){
  if(this.memory.size>=64){
   const oldest=this.memory.keys().next().value;
   if(oldest!==undefined)this.memory.delete(oldest);
  }
  entry={samples:0,meanReward:0,last:tick};
 }else this.memory.delete(activity);
 entry.samples++;
 entry.meanReward+=(reward-entry.meanReward)/Math.min(entry.samples,200);
 entry.last=tick;
 this.memory.set(activity,entry);
}

strategicPreference(activity:string){
 const entry=this.memory.get(activity);
 return entry&&entry.samples>=20?Math.round(entry.meanReward*8):0;
}

private memoryBias(activity:string){
 const entry=this.memory.get(activity);
 return entry&&entry.samples>=20?Math.round(4*entry.meanReward):0;
}

inheritedPreferences: Readonly<Record<string,number>> = Object.freeze({});
inheritancePreferences(){
 return Object.fromEntries(Object.entries(this.profiles)
  .filter(([,profile])=>profile.attempts>=5&&Math.abs(profile.bias)>=2)
  .sort(([,a],[,b])=>Math.abs(b.bias)-Math.abs(a.bias))
  .slice(0,4)
  .map(([goal,profile])=>[goal,Math.trunc(profile.bias/2)]));
}
receivePreferences(preferences:Readonly<Record<string,number>>){
 this.inheritedPreferences=Object.freeze({...preferences});
}
inheritPreferences(parent:Learning){
 this.receivePreferences(parent.inheritancePreferences());
}
profiles:Record<string,Experience>={};episodes:{tick:number;activity:string;success:boolean;reward:number;credits:number}[]=[];reviews=0;experiments=0;decision='';private seed=1234567;
observe(activity:string,success:boolean,credits:number,reward:number,tick:number){
this.consolidate(activity,reward,tick);
if(!this.profiles[activity]&&Object.keys(this.profiles).length>=32){const oldest=Object.keys(this.profiles).sort((a,b)=>this.profiles[a].last-this.profiles[b].last)[0];delete this.profiles[oldest];}
const p=this.profiles[activity]??={attempts:0,successes:0,credits:0,reward:0,bias:0,last:tick};p.attempts++;p.successes+=Number(success);p.credits+=credits;p.reward=p.reward*.9+reward*.1;p.last=tick;
if(p.attempts===1||!success||p.attempts%20===0){this.episodes.unshift({tick,activity,success,reward,credits});this.episodes.length=Math.min(64,this.episodes.length);}
}
review(tick:number){this.reviews++;for(const p of Object.values(this.profiles)){p.bias=Math.round(Math.max(-12,Math.min(12,p.reward*12))*Math.max(0,1-(tick-p.last)/2000));}}
adjust<T extends {name:string;score:number}>(goals:T[],tick:number,allowExperiment:boolean){
for(const g of goals)if(g.score>0&&g.name!=='Safety'&&g.name!=='Refuel')g.score=Math.max(1,g.score+(this.profiles[g.name]?.bias??0)+this.memoryBias(g.name)+Math.trunc((this.inheritedPreferences[g.name]??0)*Math.max(0,1-tick/2000)));
goals.sort((a,b)=>b.score-a.score);this.decision='Learned preference: '+(goals[0]?.name??'none');
if(!allowExperiment||goals[0]?.name==='Safety'||goals[0]?.name==='Refuel')return;
this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
if(this.seed/4294967296>=.05)return;
const alternative=goals.find((g,i)=>i>0&&g.score>0&&g.name!=='Safety'&&g.name!=='Refuel'&&g.score>=goals[0].score*.5);
if(alternative){alternative.score=goals[0].score+1;this.experiments++;this.decision='Experiment: '+alternative.name+' at '+tick;}
}
}
