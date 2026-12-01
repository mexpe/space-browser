import {cosmicStructure} from './cosmic-structure.ts';
import {LIGHT_YEAR,ZERO,position,subtract,renderVector,type Position} from './coordinates.ts';
import {cosmicGalaxy,COSMIC_GALAXY_COUNT} from './cosmic-catalog.ts';
export const COSMIC_RADIUS_LY=100000000;
// Hierarchical distribution in million light years.
export function cosmicPosition(seed:number,index:number):Position{
 cosmicGalaxy(seed,index);
 if(index===0)return ZERO;
 const metres=cosmicStructure(seed,index).coordinatesMLY.map(a=>BigInt(Math.round(a*1000000))*LIGHT_YEAR);
 return position([metres[0],metres[1],metres[2]]);
}
export function cosmicDistanceLY(seed:number,a:number,b:number){
 return Math.hypot(...renderVector(subtract(cosmicPosition(seed,a),cosmicPosition(seed,b)),Number(LIGHT_YEAR)));
}
export function spatialCosmicCatalog(seed:number){
 return Array.from({length:COSMIC_GALAXY_COUNT},(_,i)=>({...cosmicGalaxy(seed,i),origin:cosmicPosition(seed,i),...cosmicStructure(seed,i)}));
}
