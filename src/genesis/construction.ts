import type {Individual} from './population.ts';
import type {GenesisSpace} from './space.ts';

type Outpost={site:number;owner:number;started:number;readyAt:number;status:'building'|'active'|'abandoned'};

const costs={credits:120,cargo:4,materials:2};

export class SpaceConstruction{
 private readonly outposts=new Map<number,Outpost>();
 private readonly ownerOutposts=new Map<number,Outpost[]>();
 built=0;
 abandoned=0;

 supports(owner:number,site:number){
  const outpost=this.outposts.get(site);
  return outpost?.owner===owner&&outpost.status==='active';
 }

 review(space:GenesisSpace,tick:number,agent:Individual){
  const {engine,id,home}=agent;
  const existing=this.ownerOutposts.get(id)??[];
  if(agent.died!==null){
   for(const outpost of existing){
    outpost.status='abandoned';
    this.abandoned++;
   }
   this.ownerOutposts.delete(id);
   return;
  }
  for(const outpost of existing){
   if(outpost.status!=='building'||tick<outpost.readyAt)continue;
   outpost.status='active';
   this.built++;
  }
  const state=engine.state;
  if(tick%30!==id%30||existing.some(outpost=>outpost.status==='building')||existing.length>=3||
   state.hull!==6||!state.industry.shipyard||!engine.fleet.some(drone=>drone.role==='miner')||
   state.danger||engine.transit||state.credits<costs.credits+500||
   state.cargo<costs.cargo||state.materials<costs.materials)return;

  const target=state.sites.filter(site=>site.id!==home&&site.ore!==null&&site.ore>=12&&site.risk<0.8&&
   space.site(site.id).kind!=='anchorage'&&!this.outposts.has(site.id))
   .sort((a,b)=>(b.ore??0)/b.distance-(a.ore??0)/a.distance||a.id-b.id)[0];
  if(!target)return;
  engine.state={...state,credits:state.credits-costs.credits,cargo:state.cargo-costs.cargo,materials:state.materials-costs.materials};
  const outpost:Outpost={site:target.id,owner:id,started:tick,readyAt:tick+60+target.distance,status:'building'};
  this.outposts.set(target.id,outpost);
  existing.push(outpost);
  this.ownerOutposts.set(id,existing);
 }

 snapshot(){
  return {built:this.built,abandoned:this.abandoned,outposts:[...this.outposts.values()].map(outpost=>({...outpost}))};
 }
}
