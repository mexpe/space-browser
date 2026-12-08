import {REGION_COUNT,SYSTEMS_PER_REGION} from '../astronomy/galaxy.ts';
import {asteroidBelts, generateAsteroid} from '../astronomy/asteroid-belts.ts';
import {orbitalPosition} from '../astronomy/orbits.ts';
import {planetarySystem} from '../astronomy/planetary-systems.ts';
import {stellarMultiplicity} from '../astronomy/stellar-multiplicity.ts';
import type {Site} from './types.ts';

export const defaultSystemId='universe/1477/galaxy/0/region/0/system/2';
export const transferAU=0.075;
const maxSites=4096;
const systemPattern=/^universe\/[0-9]+\/galaxy\/[a-zA-Z0-9_-]+\/region\/[0-9]+\/system\/[0-9]+$/;

export type SpatialSite={
 id:string;
 kind:'planet'|'asteroid'|'anchorage';
 position:Readonly<{x:number;y:number;z:number}>;
 ore:number;
};

export class GenesisSpace{
 readonly systemId:string;
 readonly count:number;
 private readonly planets:SpatialSite[];
 private readonly belts:ReturnType<typeof asteroidBelts>;
 private readonly massSolar:number;
 private readonly samples=new Map<number,SpatialSite>();
 constructor(systemId=defaultSystemId){
  if(systemId.length>128||!systemPattern.test(systemId))throw new RangeError('Invalid astronomical system ID');
  const [,seed,,,,region,,system]=systemId.split('/');
  if(!Number.isSafeInteger(Number(seed))||Number(region)>=REGION_COUNT||Number(system)>=SYSTEMS_PER_REGION){
   throw new RangeError('Astronomical system is outside the catalogue');
  }
  this.systemId=systemId;
  this.massSolar=stellarMultiplicity(systemId).stars[0].physics.massSolar;
  this.planets=planetarySystem(systemId).planets.map(planet=>({
   id:planet.id,kind:'planet',position:planet.epochPositionAU,
   ore:planet.kind==='rocky'||planet.kind==='super-earth'?Math.round(65+35*Math.sqrt(planet.massEarth)):0,
  }));
  this.belts=asteroidBelts(systemId);
  this.count=Math.max(1,Math.min(maxSites,this.planets.length+this.belts.reduce((sum,belt)=>sum+belt.count,0)));
 }

 site(index:number):SpatialSite{
  if(!Number.isInteger(index)||index<0||index>=this.count)throw new RangeError('Spatial site index out of range');
  const planet=this.planets[index];
  if(planet)return planet;
  const cached=this.samples.get(index);
  if(cached)return cached;
  if(!this.belts.length)return {id:this.systemId+'/anchorage',kind:'anchorage',position:{x:0,y:0,z:0},ore:0};
  let asteroidIndex=index-this.planets.length;
  for(const belt of this.belts){
   if(asteroidIndex>=belt.count){asteroidIndex-=belt.count;continue;}
   const asteroid=generateAsteroid(belt,asteroidIndex,this.massSolar);
   const ore=asteroid.composition==='icy'?0:Math.min(140,12+Math.round(10*Math.log2(1+asteroid.radiusMetres/50)));
   const site:SpatialSite={id:asteroid.id,kind:'asteroid',position:orbitalPosition(asteroid.orbit,0),ore};
   this.samples.set(index,site);
   return site;
  }
  throw new RangeError('No matching asteroid');
 }

 distanceAU(from:number,to:number){
  const a=this.site(from).position,b=this.site(to).position;
  return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
 }

 candidate(home:number,id:number,ore:number|null=null):Site{
  return {id,distance:Math.max(1,Math.ceil(this.distanceAU(home,id)/transferAU)),ore,risk:0};
 }
}
