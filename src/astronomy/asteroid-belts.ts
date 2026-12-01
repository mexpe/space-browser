import {objectSeed} from './catalog.ts';
import {planetarySystem} from './planetary-systems.ts';
import {stellarMultiplicity} from './stellar-multiplicity.ts';
import {orbitalPeriod} from './orbits.ts';
export function asteroidBelts(id:string){
 const s=planetarySystem(id);
 const random=(key:string)=>objectSeed(id+'/belts/'+key)/4294967296;
 const belts=[];
 let previous=s.innerAU;
 const gaps=s.planets.map(p=>({inner:p.semiMajorAU*(1-p.orbit.eccentricity),outer:p.semiMajorAU*(1+p.orbit.eccentricity)}));
 gaps.push({inner:s.outerAU,outer:s.outerAU});
 for(let i=0;i<gaps.length;i++){
  const g=gaps[i],innerAU=previous*1.25,outerAU=g.inner*.8;
  if(outerAU>innerAU*1.3&&random(i+'/presence')<.45){
   const beltId=id+'/belt/'+i;
   belts.push({id:beltId,innerAU,outerAU,count:1000+Math.floor(random(i+'/count')*49000),kind:innerAU>s.frostLineAU?'icy':'mixed'});
  }
  previous=g.outer;
 }
 return belts;
}
export function generateAsteroid(belt:ReturnType<typeof asteroidBelts>[number],index:number,hostMassSolar:number){
 if(!Number.isInteger(index)||index<0||index>=belt.count)throw new RangeError('Asteroid index out of range');
 const id=belt.id+'/asteroid/'+index;
 const r=(key:string)=>objectSeed(id+'/'+key)/4294967296;
 const a=belt.innerAU+(belt.outerAU-belt.innerAU)*(.05+.9*r('a'));
 const eccentricity=Math.min(.12*r('e'),1-belt.innerAU/a,belt.outerAU/a-1);
 const composition=belt.kind==='icy'?'icy':r('composition')<.7?'rocky':'metallic';
 const radiusMetres=50+100000*r('radius')**8;
 const densityKgM3=composition==='icy'?1000:composition==='rocky'?2500:5000;
 return {id,composition,radiusMetres,densityKgM3,massKg:4*Math.PI/3*radiusMetres**3*densityKgM3,orbit:{semiMajorAU:a,eccentricity,inclination:.15*r('i'),ascendingNode:2*Math.PI*r('node'),argumentOfPeriapsis:2*Math.PI*r('periapsis'),meanAnomaly:2*Math.PI*r('phase'),periodSeconds:orbitalPeriod(a,hostMassSolar)}};
}
export function systemAsteroid(id:string,beltIndex:number,index:number){
 const belt=asteroidBelts(id)[beltIndex];
 if(!belt)throw new RangeError('Belt index out of range');
 return generateAsteroid(belt,index,stellarMultiplicity(id).stars[0].physics.massSolar);
}
