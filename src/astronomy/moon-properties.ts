import {planetProperties,type SurfaceKind} from './planet-properties.ts';
import {objectSeed} from './catalog.ts';
export function moonProperties(m:{id:string;massEarth:number;radiusEarth:number;orbit:{periodSeconds:number}},temperature:number,giant:boolean){
 const base=planetProperties({...m,kind:'rocky',equilibriumK:temperature});
 const u=(objectSeed(m.id+'/moon-activity')>>>0)/4294967296;
 const activity=giant?Math.min(1,u+.2):u*.5;
 const surface:SurfaceKind=giant&&activity>.88&&m.orbit.periodSeconds<7*86400?'volcanic':temperature<230?'frozen':'rocky';
 return {...base,surface,liquidWaterFraction:0,iceFraction:surface==='frozen'?.55+.4*u:0,geologicalActivity:activity,rotationHours:m.orbit.periodSeconds/3600,axialTiltDegrees:0};
}
