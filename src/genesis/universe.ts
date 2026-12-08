import {LIGHT_YEAR,renderVector,subtract} from '../astronomy/coordinates.ts';
import {cosmicGalaxy} from '../astronomy/cosmic-catalog.ts';
import {scaleGalaxyPosition,systemPosition,SYSTEMS_PER_REGION,type GalaxyMorphology} from '../astronomy/galaxy.ts';
import {Population,type PopulationOptions} from './population.ts';
import {GenesisSpace} from './space.ts';
import type {SkillTemplate} from './skills.ts';
import {mutateTraits,type Traits} from './traits.ts';

type System = {population:Population; founded:number; origin:string|null; parent:number|null};
export type Destination = {id:string;distanceLY:number};
type Expedition = Destination & {origin:string;parent:number;started:number;arrives:number;colony:Population};
export const systemLimit=8;
const launchCosts={credits:8000,materials:8,parts:4};

export function systemRoutes(origin:string){
  const [universe,seed,galaxy,key,region,band,system,index]=origin.split('/');
  const galaxyId=[universe,seed,galaxy,key].join('/');
  const regionId=galaxyId+'/'+region+'/'+band;
  const numericGalaxy=/^\d+$/.test(key);
  const remote=numericGalaxy&&Number(key)<4096?cosmicGalaxy(Number(seed),Number(key)):null;
  const shapes:GalaxyMorphology[]=['spiral','barred','elliptical','lenticular','irregular'];
  const morphology=remote?.morphology??shapes.find(shape=>shape===key)??'spiral';
  const position=(i:number)=>scaleGalaxyPosition(systemPosition(regionId,i,morphology),remote?.radiusLY);
  const routes:Destination[]=[];
  if(Number.isInteger(Number(index))&&Number(index)<SYSTEMS_PER_REGION&&Number(band)<512){
   const here=position(Number(index));
   for(let candidate=0;candidate<SYSTEMS_PER_REGION;candidate++){
    if(candidate===Number(index))continue;
    const delta=renderVector(subtract(position(candidate),here),Number(LIGHT_YEAR));
    routes.push({id:regionId+'/'+system+'/'+candidate,distanceLY:Math.hypot(...delta)});
   }
   routes.sort((a,b)=>a.distanceLY-b.distanceLY||a.id.localeCompare(b.id));
  }
  return routes;
 }


export function findBuilder(population:Population){
 return population.livingAgents().find(agent=>{
  const state=agent.engine.state;
  return !state.danger&&state.hull===6&&state.industry.shipyard&&
   state.credits>=launchCosts.credits+30000&&state.materials>=launchCosts.materials&&state.parts>=launchCosts.parts;
 });
}

type Options=Omit<PopulationOptions,'space'>;
export type FounderCargo={
 parent:number; generation:number; traits:Traits|undefined;
 preferences:Readonly<Record<string,number>>|undefined; skills:SkillTemplate[]|undefined;
};

export function prepareFounder(builder:NonNullable<ReturnType<typeof findBuilder>>,options:Options,serial:number):FounderCargo{
 const state=builder.engine.state;
 const inheritance=options.inheritanceEnabled!==false;
 const traits=inheritance?(options.mutationEnabled===false?builder.engine.traits:
  mutateTraits(builder.engine.traits,options.mutationSeed??1,serial)):options.founderTraits;
 builder.engine.state={...state,credits:state.credits-launchCosts.credits,
  materials:state.materials-launchCosts.materials,parts:state.parts-launchCosts.parts};
 return {parent:builder.id,generation:builder.generation+1,traits,
  preferences:inheritance?builder.engine.learning.inheritancePreferences():undefined,
  skills:inheritance?builder.engine.skills.inheritanceTemplates():undefined};
}

export function arrive(space:GenesisSpace,options:Options,cargo?:FounderCargo){
 const colony=new Population({...options,space,initialFounders:cargo?1:options.initialFounders,founderTraits:cargo?cargo.traits:options.founderTraits});
 if(cargo){
  const founder=colony.agents[0];
  founder.generation=cargo.generation;
  if(founder.engine.learningEnabled){
   if(cargo.preferences)founder.engine.learning.receivePreferences(cargo.preferences);
   if(cargo.skills)founder.engine.skills.receiveInheritance(cargo.skills);
  }
 }
 return colony;
}

export class GenesisUniverse{
 readonly initial:Population;
 private readonly populations=new Map<string,System>();
 private readonly expeditions=new Map<string,Expedition>();
 private readonly destinations=new Map<string,Destination[]>();
 private readonly options:Omit<PopulationOptions,'space'>;
 tick=0;
 launches=0;
 arrivals=0;

 constructor(space:GenesisSpace,options:Omit<PopulationOptions,'space'>={}){
  this.options={...options};
  this.initial=arrive(space,options);
  this.populations.set(space.systemId,{population:this.initial,founded:0,origin:null,parent:null});
 }

 private routes(origin:string){
  let routes=this.destinations.get(origin);
  if(!routes){routes=systemRoutes(origin);this.destinations.set(origin,routes);}
  return routes;
 }

 private launch(origin:string,population:Population){
  if(this.populations.size+this.expeditions.size>=systemLimit||
   [...this.expeditions.values()].some(expedition=>expedition.origin===origin))return;
  const builder=findBuilder(population);
  if(!builder)return;
  for(const route of this.routes(origin)){
   if(this.populations.has(route.id)||this.expeditions.has(route.id))continue;
   const space=new GenesisSpace(route.id);
   if(space.site(0).ore<=0||space.count<2)continue;
   const cargo=prepareFounder(builder,this.options,this.launches+1);
   const colony=arrive(space,this.options,cargo);
   this.expeditions.set(route.id,{...route,origin,parent:builder.id,started:this.tick,
    arrives:this.tick+120+Math.ceil(route.distanceLY),colony});
   this.launches++;
   return;
  }
 }

 step(){
  this.tick++;
  for(const {population} of this.populations.values())if(population.count)population.step();
  for(const [id,flight] of this.expeditions){
   if(flight.arrives>this.tick)continue;
   this.expeditions.delete(id);
   this.populations.set(id,{population:flight.colony,founded:this.tick,origin:flight.origin,parent:flight.parent});
   this.arrivals++;
  }
  if(this.tick%12===8){
   for(const [id,{population}] of this.populations)this.launch(id,population);
  }
 }

 populationAt(id:string){return this.populations.get(id)?.population;}

 get count(){return [...this.populations.values()].reduce((sum,{population})=>sum+population.count,0);}
 get running(){return this.count>0||this.expeditions.size>0;}

 snapshot(){
  return {tick:this.tick,count:this.count,launches:this.launches,arrivals:this.arrivals,
   expeditions:[...this.expeditions.values()].map(({colony:_,...flight})=>flight),
   systems:[...this.populations].map(([id,{population,founded,origin,parent}])=>({
    id,founded,origin,parent,count:population.count,peakCount:population.peakCount,births:population.births,deaths:population.deaths,
    outposts:population.construction?.built??0,
   })),
  };
 }
}
