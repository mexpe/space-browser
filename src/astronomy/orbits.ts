import {AU_METRES,SOLAR_MASS_KG} from './stellar-physics.ts';
const TAU=2*Math.PI;
export interface Orbit {
 semiMajorAU:number; eccentricity:number; inclination:number;
 ascendingNode:number; argumentOfPeriapsis:number; meanAnomaly:number;
 periodSeconds:number;
}
export function orbitalPeriod(aAU:number,massSolar:number){
 return TAU*Math.sqrt((aAU*AU_METRES)**3/(6.67430e-11*massSolar*SOLAR_MASS_KG));
}
export function orbitalPosition(o:Orbit,timeSeconds:number){
 const M=((o.meanAnomaly+TAU*(timeSeconds%o.periodSeconds)/o.periodSeconds)%TAU+TAU)%TAU;
 let E=M;
 for(let i=0;i<24;i++){
  const delta=(E-o.eccentricity*Math.sin(E)-M)/(1-o.eccentricity*Math.cos(E));
  E-=delta;
  if(Math.abs(delta)<1e-12)break;
 }
 const x=o.semiMajorAU*(Math.cos(E)-o.eccentricity);
 const y=o.semiMajorAU*Math.sqrt(1-o.eccentricity**2)*Math.sin(E);
 const c=Math.cos(o.argumentOfPeriapsis),s=Math.sin(o.argumentOfPeriapsis);
 const u=x*c-y*s,v=x*s+y*c;
 const N=o.ascendingNode,I=o.inclination;
 return {x:u*Math.cos(N)-v*Math.cos(I)*Math.sin(N),y:v*Math.sin(I),z:u*Math.sin(N)+v*Math.cos(I)*Math.cos(N)};
}
