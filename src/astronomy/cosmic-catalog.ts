import {Catalog,objectSeed} from './catalog.ts';
import {generateGalaxy,type GalaxyMorphology} from './galaxy.ts';
export const COSMIC_GALAXY_COUNT=4096;
export interface CosmicGalaxy {index:number;id:string;seed:number;morphology:GalaxyMorphology;radiusLY:number}
export function cosmicGalaxy(universeSeed:number,index:number):CosmicGalaxy{
 if(!Number.isSafeInteger(universeSeed)||!Number.isInteger(index)||index<0||index>=COSMIC_GALAXY_COUNT)throw new RangeError('Invalid cosmic index or seed');
 const id='universe/'+universeSeed+'/galaxy/'+index;
 const seed=objectSeed(id);
 const r=(key:string)=>objectSeed(id+'/'+key)/4294967296;
 const u=r('morphology');
 const morphology:GalaxyMorphology=index===0?'spiral':u<.35?'spiral':u<.55?'barred':u<.8?'elliptical':u<.9?'lenticular':'irregular';
 return {index,id,seed,morphology,radiusLY:index===0?50000:5000+Math.round(95000*r('radius')**2)};
}
export function cosmicCatalog(seed:number){
 return Array.from({length:COSMIC_GALAXY_COUNT},(_,i)=>cosmicGalaxy(seed,i));
}
export function homeGalaxy(catalog:Catalog){return generateGalaxy(catalog,'spiral');}
