import {objectSeed} from './catalog.ts';
import type {PlanetKind} from './planetary-systems.ts';
export type SurfaceKind='rocky'|'desert'|'oceanic'|'temperate'|'frozen'|'volcanic'|'gas-giant'|'ice-giant';
type Input={id:string;kind:PlanetKind;massEarth:number;radiusEarth:number;equilibriumK:number};
export function planetProperties(p:Input){
 const random=(key:string)=>{
  let x=objectSeed(p.id+'/surface/'+key);
  x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);
  return ((x^(x>>>16))>>>0)/4294967296;
 };
 const giant=p.kind==='gas-giant'||p.kind==='ice-giant';
 const waterInventory=random('water'),activity=random('activity');
 const surface:SurfaceKind=giant?p.kind as 'gas-giant'|'ice-giant':p.equilibriumK>650&&activity>.55?'volcanic':p.equilibriumK<230?'frozen':p.equilibriumK>340?'desert':waterInventory>.8?'oceanic':waterInventory>.35&&p.equilibriumK>=250&&p.equilibriumK<=310?'temperate':'rocky';
 const liquidWaterFraction=surface==='oceanic'?.8+.19*waterInventory:surface==='temperate'?.2+.55*waterInventory:0;
 const iceFraction=surface==='frozen'?waterInventory:surface==='temperate'?.03+.08*random('ice'):0;
 return {surface,gravityMS2:9.80665*p.massEarth/p.radiusEarth**2,escapeVelocityMS:11186*Math.sqrt(p.massEarth/p.radiusEarth),liquidWaterFraction,iceFraction,geologicalActivity:giant?0:activity,rotationHours:giant?8+12*random('rotation'):10+90*random('rotation'),axialTiltDegrees:45*random('tilt'),surfaceSeed:objectSeed(p.id+'/terrain')};
}
