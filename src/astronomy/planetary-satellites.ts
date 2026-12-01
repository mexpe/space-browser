import {objectSeed} from './catalog.ts';
import {AU_METRES,SOLAR_MASS_KG} from './stellar-physics.ts';
import {orbitalPeriod,orbitalPosition} from './orbits.ts';
const EARTH_MASS=5.9722e24,EARTH_RADIUS=6371000;
export function planetarySatellites(p:{id:string;kind:string;massEarth:number;radiusEarth:number;densityKgM3:number;semiMajorAU:number;orbit:{eccentricity:number}},hostMassSolar:number){
 const random=(key:string)=>objectSeed(p.id+'/satellites/'+key)/4294967296;
 const mass=p.massEarth*EARTH_MASS,radius=p.radiusEarth*EARTH_RADIUS;
 const hillMetres=p.semiMajorAU*AU_METRES*(1-p.orbit.eccentricity)*Math.cbrt(mass/(3*hostMassSolar*SOLAR_MASS_KG));
 const rocheMetres=2.44*radius*Math.cbrt(p.densityKgM3/1800);
 const outer=.3*hillMetres;
 const giant=p.kind==='gas-giant'||p.kind==='ice-giant';
 const rings=giant&&random('rings')<.55&&Math.min(rocheMetres,outer)>1.35*radius?{innerMetres:1.2*radius,outerMetres:Math.min(rocheMetres,outer)*.98,opticalDepth:.05+.8*random('opacity')}:null;
 const moons=[];
 let a=Math.max(2*radius,rocheMetres*1.2);
 const count=Math.floor(random('count')*(giant?9:3));
 for(let i=0;i<count&&a<outer;i++){
  const massEarth=p.massEarth*(.000001+.001*random(i+'/mass')**3);
  const radiusEarth=Math.cbrt(massEarth*5514/1800);
  const orbit={semiMajorAU:a/AU_METRES,eccentricity:0,inclination:random(i+'/inclination')*.08,ascendingNode:random(i+'/node')*2*Math.PI,argumentOfPeriapsis:0,meanAnomaly:random(i+'/phase')*2*Math.PI,periodSeconds:orbitalPeriod(a/AU_METRES,mass/SOLAR_MASS_KG)};
  moons.push({id:p.id+'/moon/'+i,massEarth,radiusEarth,orbit,epochPositionAU:orbitalPosition(orbit,0)});
  a*=1.8+random(i+'/spacing')*.6;
 }
 return {hillMetres,rocheMetres,rings,moons};
}
