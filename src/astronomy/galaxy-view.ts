import {Catalog} from './catalog.ts';
import {generateGalaxy,scaleGalaxyPosition,regionPosition,systemPosition,REGION_COUNT,SYSTEMS_PER_REGION,type GalaxyMorphology} from './galaxy.ts';
import {add,subtract,renderVector,LIGHT_YEAR,ZERO,type Position} from './coordinates.ts';
export interface StarSample {id:string;region:number;system:number;position:Position}
export function sampleGalaxy(seed:number,stride=1,morphology:GalaxyMorphology='spiral',destination?:Parameters<typeof generateGalaxy>[2]):StarSample[]{
 if(!Number.isInteger(stride)||stride<1)throw new RangeError('Invalid sample stride');
 const c=new Catalog(seed),g=generateGalaxy(c,morphology,destination),out:StarSample[]=[];
 for(let region=0;region<REGION_COUNT;region++){
  const id=g.id+'/region/'+region,p=regionPosition(g.id,region);
  for(let system=0;system<SYSTEMS_PER_REGION;system+=stride){
   out.push({id:id+'/system/'+system,region,system,position:scaleGalaxyPosition(add(p,systemPosition(id,system,morphology)),destination?.radiusLY)});
  }
 }
 return out;
}
export function projectStars(stars:readonly StarSample[],observer:Position=ZERO,metresPerUnit=Number(LIGHT_YEAR)){
 const data=new Float32Array(stars.length*3);
 stars.forEach((star,i)=>data.set(renderVector(subtract(star.position,observer),metresPerUnit),i*3));
 return data;
}
