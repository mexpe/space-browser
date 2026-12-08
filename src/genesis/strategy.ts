import type { State } from './types.ts';
import { hold, miningAccess, nextIndustry, prices, shipCanWork } from './modules.ts';

type Mission = 'liquidity' | 'survey' | 'industry' | 'production';
type Measure = 'credits' | 'surveys' | 'parts' | keyof State['industry'];
type Assessment = ReturnType<typeof assess>;
type Candidate = {
 mission: Mission;
 milestone: string;
 measure: Measure;
 progress: number;
 target: number;
 score: number;
};
type Plan = Candidate & { started: number; reviewAt: number };

const horizon = 180;
const reviewInterval = 30;

export function assess(state: State){
 const access = miningAccess(state);
 const unknown = state.hull<6 && state.sites.some(site=>site.ore===null&&site.risk<0.8);
 return {
  ...access,
  unknown,
  canSurvey: unknown&&state.sites.some(site=>site.ore===null&&shipCanWork(state,site)),
  canRefine: Boolean(state.industry.refinery),
  canManufacture: Boolean(state.industry.factory),
  freeCargo: hold(state)-state.cargo,
  liquidCredits: state.credits,
 };
}

function candidates(state:State, ability:Assessment,surveys:number):Candidate[]{
 const target=nextIndustry(state);
 const stock=state.cargo+state.materials+state.parts;
 const options:Candidate[]=[];
 if(stock>0||ability.reachableShipOre>0){
  options.push({mission:'liquidity',milestone:'Build an operating reserve',measure:'credits',progress:state.credits,target:32,
   score: state.credits<32?80:0});
 }
 if(ability.canSurvey){
  options.push({mission:'survey',milestone:'Survey the frontier',measure:'surveys',progress:surveys,target:surveys+4,
   score:ability.reachableShipOre<12?84:36});
 }
 if(target){
  const cost=prices[target]+4;
  const funded=state.credits>=cost;
  const milestone=funded?(target==='shipyard'&&state.parts<5?'Prepare shipyard components':'Install '+target):'Fund '+target;
  const progress=funded?(target==='shipyard'&&state.parts<5?state.parts:state.industry[target]):state.credits;
  const goal=funded?(target==='shipyard'&&state.parts<5?5:1):cost;
  const canAdvance=funded
   ? target!=='shipyard'||state.parts>=5||state.credits>=249||stock>0||ability.reachableShipOre>0
   : stock>0||ability.reachableShipOre>0;
  const measure:Measure=!funded?'credits':target==='shipyard'&&state.parts<5?'parts':target;
  if(canAdvance)options.push({mission:'industry',milestone,measure,progress,target:goal,score: funded?90:64});
 }
 if((ability.canRefine&&state.cargo>=2)||(ability.canManufacture&&state.materials>=2)||state.parts>0){
  options.push({mission:'production',milestone:'Convert stock into operating income',measure:'credits',progress:state.credits,
   target:state.credits+24,score:state.hull===6?82:59});
 }
 return options.filter(option=>option.score>0);
}

const priorities:Record<Mission,string[]>={
 liquidity:['Earn credits','Trade products'],
 survey:['Explore'],
 industry:['Earn credits','Buy project parts','Buy project materials','Buy project ore','Produce shipyard components','Acquire ore','Refine ore'],
 production:['Refine ore','Manufacture components','Trade products'],
};

export class Strategy{
 plan:Plan|null=null;
 assessment:Assessment|null=null;
 reason='Awaiting first review';
 revisions=0;
 deferred=0;
 completed=0;
 readonly selections:Record<Mission,number>={liquidity:0,survey:0,industry:0,production:0};
 private nextReview=0;
 private pausedAt:number|null=null;
 private lastMilestone:string|null=null;
 private cooldownUntil=0;

 review(state:State,tick:number,surveys:number,experience:(goal:string)=>number){
  const threatChanged=state.danger!==(this.pausedAt!==null);
  if(tick<this.nextReview&&!threatChanged)return false;
  this.nextReview=tick+reviewInterval;
  this.assessment=assess(state);
  if(state.danger){
   this.pausedAt??=tick;
   this.reason='Suspended for safety';
   return threatChanged;
  }
  if(this.pausedAt!==null&&this.plan)this.plan={...this.plan,reviewAt:this.plan.reviewAt+tick-this.pausedAt};
  this.pausedAt=null;
  const available=candidates(state,this.assessment,surveys);
  const old=this.plan;
  let previousResult='';
  if(old){
   const progress=old.measure==='surveys'?surveys:
    old.measure==='credits'||old.measure==='parts'?state[old.measure]:state.industry[old.measure];
   const viable=available.some(option=>option.milestone===old.milestone);
   if(progress>=old.target){
    this.completed++;
    previousResult='Milestone completed';
   }else if(viable&&tick<old.reviewAt){
    this.plan={...old,progress};
    if(threatChanged)this.reason='Resumed after threat';
    return threatChanged;
   }else{
    this.deferred++;
    this.lastMilestone=old.milestone;
    this.cooldownUntil=tick+horizon;
    previousResult=viable?'Deadline reached':'Milestone no longer viable';
   }
  }
  const score=(option:Candidate)=>{
   const evidence=priorities[option.mission].map(experience).filter(value=>value!==0);
   return option.score+(evidence.length?evidence.reduce((sum,value)=>sum+value,0)/evidence.length:0);
  };
  const selected=available.filter(option=>tick>=this.cooldownUntil||option.milestone!==this.lastMilestone)
   .sort((a,b)=>score(b)-score(a))[0];
  if(selected)this.selections[selected.mission]++;
  this.plan=selected?{...selected,started:tick,reviewAt:tick+horizon}:null;
  this.reason=(previousResult?previousResult+' · ':'')+(selected?'Viable milestone selected':'No viable strategic milestone');
  if(!old&&!this.plan)return threatChanged;
  this.revisions++;
  return true;
 }

 bonus(goal:string){
  const mission=this.plan?.mission;
  if(this.pausedAt!==null||!mission)return 0;
  if(mission==='industry'&&goal.startsWith('Industrial investment '))return 12;
  return priorities[mission].includes(goal)?12:0;
 }
}
