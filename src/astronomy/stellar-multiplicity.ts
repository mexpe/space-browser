import {objectSeed} from './catalog.ts';
import {stellarPhysics,AU_METRES,SOLAR_MASS_KG} from './stellar-physics.ts';
const G=6.67430e-11;
export function stellarMultiplicity(id:string){
 const random=(key:string)=>objectSeed(id+'/'+key)/4294967296;
 const primary=stellarPhysics(id);
 const u=random('multiplicity');
 const count=u<.65?1:u<.94?2:3;
 const stars=Array.from({length:count},(_,i)=>({id:id+'/star/'+i,physics:i===0?primary:stellarPhysics(id+'/companion/'+i)}));
 const innerAU=count>1?.2+20*random('inner-separation')**2:0;
 const outerAU=count===3?innerAU*(12+30*random('outer-separation')):0;
 const period=(a:number,m:number)=>2*Math.PI*Math.sqrt((a*AU_METRES)**3/(G*m*SOLAR_MASS_KG));
 const innerMass=stars.slice(0,2).reduce((sum,s)=>sum+s.physics.massSolar,0);
 const totalMass=stars.reduce((sum,s)=>sum+s.physics.massSolar,0);
 const innerPeriodSeconds=count>1?period(innerAU,innerMass):0;
 const outerPeriodSeconds=count===3?period(outerAU,totalMass):0;
 const outerOffset=count===3?-outerAU*stars[2].physics.massSolar/totalMass:0;
 const offsetsAU=stars.map((s,i)=>i===0?outerOffset-(count>1?innerAU*stars[1].physics.massSolar/innerMass:0):i===1?outerOffset+innerAU*stars[0].physics.massSolar/innerMass:outerAU*innerMass/totalMass);
 return {count,stars,innerAU,outerAU,innerPeriodSeconds,outerPeriodSeconds,offsetsAU,totalMass};
}
