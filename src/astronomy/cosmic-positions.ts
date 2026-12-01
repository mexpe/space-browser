import {objectSeed} from './catalog.ts';
import {LIGHT_YEAR,ZERO,position,subtract,renderVector,type Position} from './coordinates.ts';
import {cosmicGalaxy,COSMIC_GALAXY_COUNT} from './cosmic-catalog.ts';
export const COSMIC_RADIUS_LY=100000000;
export const COSMIC_CELL_LY=5000000;
// One galaxy per cell, with bounded deterministic jitter; reserve the central cell for home.
export function cosmicPosition(seed:number,index:number):Position{
 const g=cosmicGalaxy(seed,index);
 if(index===0)return ZERO;
 const cell=index-1;
 const x=cell%16-8,y=Math.floor(cell/16)%16-8,z=Math.floor(cell/256)-8;
 // The last cell is unused; swap the central cell into that vacant slot.
 const axes=x===0&&y===0&&z===0?[7,7,7]:[x,y,z];
 const metres=axes.map((a,i)=>{
  const jitter=objectSeed(g.id+'/position/'+i)/4294967296-.5;
  return BigInt(Math.round((a+jitter*.6)*COSMIC_CELL_LY))*LIGHT_YEAR;
 });
 return position([metres[0],metres[1],metres[2]]);
}
export function cosmicDistanceLY(seed:number,a:number,b:number){
 return Math.hypot(...renderVector(subtract(cosmicPosition(seed,a),cosmicPosition(seed,b)),Number(LIGHT_YEAR)));
}
export function spatialCosmicCatalog(seed:number){
 return Array.from({length:COSMIC_GALAXY_COUNT},(_,i)=>({...cosmicGalaxy(seed,i),origin:cosmicPosition(seed,i)}));
}
