export type Experience={attempts:number;successes:number;credits:number;reward:number;bias:number;last:number};
export class Learning{
profiles:Record<string,Experience>={};episodes:{tick:number;activity:string;success:boolean;reward:number;credits:number}[]=[];reviews=0;experiments=0;decision='';private seed=1234567;
observe(activity:string,success:boolean,credits:number,reward:number,tick:number){
if(!this.profiles[activity]&&Object.keys(this.profiles).length>=32){const oldest=Object.keys(this.profiles).sort((a,b)=>this.profiles[a].last-this.profiles[b].last)[0];delete this.profiles[oldest];}
const p=this.profiles[activity]??={attempts:0,successes:0,credits:0,reward:0,bias:0,last:tick};p.attempts++;p.successes+=Number(success);p.credits+=credits;p.reward=p.reward*.9+reward*.1;p.last=tick;
if(p.attempts===1||!success||p.attempts%20===0){this.episodes.unshift({tick,activity,success,reward,credits});this.episodes.length=Math.min(64,this.episodes.length);}
}
review(tick:number){this.reviews++;for(const p of Object.values(this.profiles)){p.bias=Math.round(Math.max(-12,Math.min(12,p.reward*12))*Math.max(0,1-(tick-p.last)/2000));}}
adjust<T extends {name:string;score:number}>(goals:T[],tick:number,allowExperiment:boolean){
for(const g of goals)if(g.score>0&&g.name!=='Safety'&&g.name!=='Refuel')g.score=Math.max(1,g.score+(this.profiles[g.name]?.bias??0));
goals.sort((a,b)=>b.score-a.score);this.decision='Learned preference: '+(goals[0]?.name??'none');
if(!allowExperiment||goals[0]?.name==='Safety'||goals[0]?.name==='Refuel')return;
this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;
if(this.seed/4294967296>=.05)return;
const alternative=goals.find((g,i)=>i>0&&g.score>0&&g.name!=='Safety'&&g.name!=='Refuel'&&g.score>=goals[0].score*.5);
if(alternative){alternative.score=goals[0].score+1;this.experiments++;this.decision='Experiment: '+alternative.name+' at '+tick;}
}
}
