import {planetProperties} from './planet-properties.ts';
import {planetarySatellites} from './planetary-satellites.ts';
import {orbitalPeriod,orbitalPosition} from './orbits.ts';
import {objectSeed} from './catalog.ts';
import {stellarMultiplicity} from './stellar-multiplicity.ts';
export type PlanetKind='rocky'|'super-earth'|'gas-giant'|'ice-giant';
export function planetarySystem(id:string){
 const m=stellarMultiplicity(id);
 const random=(key:string)=>objectSeed(id+'/planets/'+key)/4294967296;
 const primary=m.stars[0].physics;
 // Circumprimary orbits only; conservative heuristic for circular stellar orbits.
 const outer=m.count>1?Math.min(60,m.innerAU*.1):60;
 const inner=Math.max(.035,primary.radiusMetres/149597870700*8,Math.sqrt(primary.luminositySolar)*.025);
 const frost=2.7*Math.sqrt(primary.luminositySolar);
 const planets=[];
 let a=inner*(1.1+random('start'));
 const count=Math.floor(random('count')*10);
 for(let i=0;i<count&&a<outer;i++){
  const u=random(i+'/kind'),v=random(i+'/mass');
  const kind:PlanetKind=a<frost?(u<.65?'rocky':'super-earth'):(u<.25?'rocky':u<.45?'super-earth':u<.75?'ice-giant':'gas-giant');
  const massEarth=kind==='rocky'?.1+1.9*v:kind==='super-earth'?2+8*v:kind==='ice-giant'?10+30*v:50+350*v;
  const radiusEarth=kind==='rocky'||kind==='super-earth'?massEarth**.27:kind==='ice-giant'?3+2*v:9+3*v;
  const albedo=kind==='rocky'?.3:kind==='super-earth'?.35:.45;
  const equilibriumK=278.3*primary.luminositySolar**.25*(1-albedo)**.25/Math.sqrt(a);
  const eccentricity=Math.max(0,Math.min(.2*random(i+'/eccentricity'),1-inner/a,outer/a-1));
  const orbit={semiMajorAU:a,eccentricity,inclination:random(i+'/inclination')*.12,ascendingNode:random(i+'/node')*2*Math.PI,argumentOfPeriapsis:random(i+'/periapsis')*2*Math.PI,meanAnomaly:random(i+'/phase')*2*Math.PI,periodSeconds:orbitalPeriod(a,primary.massSolar)};
  planets.push({orbit,epochPositionAU:orbitalPosition(orbit,0),id:id+'/planet/'+i,kind,massEarth,radiusEarth,densityKgM3:5514*massEarth/radiusEarth**3,semiMajorAU:a,equilibriumK,albedo});
  a*=1.8+random(i+'/spacing')*.9;
 }
 return {hostId:m.stars[0].id,innerAU:inner,outerAU:outer,frostLineAU:frost,planets:planets.map(p=>({...p,properties:planetProperties(p),satellites:planetarySatellites(p,primary.massSolar)}))};
}
