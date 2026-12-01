import {queryGeography,hash} from './organic-geography.ts';
import {createSpaceSimulation,generateShips,type Body} from './space.ts';
export const CHUNK_SIZE=20000;
export type Coord=readonly [number,number,number];
export type UniverseObject=Body&{id:string;type:'asteroid'|'station'|'star'|'planet'|'moon';group:string};
export interface UniverseConfig {seed:number;asteroidDensity:number;stationDensity:number}
export function chunkAt(position:Coord):Coord{return position.map(v=>Math.floor((v+CHUNK_SIZE/2)/CHUNK_SIZE)) as unknown as Coord;}
export const chunkKey=(c:Coord)=>c.join(',');
export {densityAt as regionNoise} from './organic-geography.ts';
export function generateChunk(config:UniverseConfig,coord:Coord){const min=coord.map(v=>v*CHUNK_SIZE-CHUNK_SIZE/2) as unknown as Coord,max=coord.map(v=>v*CHUNK_SIZE+CHUNK_SIZE/2) as unknown as Coord;const bodies=queryGeography(config,min,max),objects=bodies.map(o=>({...o,x:o.x-coord[0]*CHUNK_SIZE,y:o.y-coord[1]*CHUNK_SIZE,z:o.z-coord[2]*CHUNK_SIZE}));const region=objects.some(o=>o.type==='star'||o.type==='planet')?'system':objects.some(o=>o.type==='station')?'civilized':objects.length?'asteroids':'deep';return {key:chunkKey(coord),coord:[...coord] as unknown as Coord,region,objects};}
export type ChunkData=ReturnType<typeof generateChunk>;
export function createChunkState(data:ChunkData,seed:number){const stations=data.objects.filter(o=>o.type==='station'),asteroids=data.objects.filter(o=>o.type!=='station');const sector={stations,asteroids,bodies:data.objects,extent:CHUNK_SIZE};const population=generateShips(sector,0,seed);return {data,population,shipIds:Array.from(population.ids, id=>`${seed}/${data.key}/ship/${id}`),simulation:createSpaceSimulation(population,sector,null,seed)};}
export type ChunkState=ReturnType<typeof createChunkState>;
export function profileChunkLimit(profile:string){return profile==='Eco'?7:profile==='Balanced'?27:64;}
export class Universe {
 readonly visited=new Map<string,ChunkState>();readonly active=new Map<string,ChunkState>();
 readonly config:UniverseConfig;
 constructor(config:UniverseConfig){this.config={...config};}
 desired(position:Coord,distance:number,limit:number){const center=chunkAt(position),candidates:{c:Coord;d:number}[]=[];const r=Math.max(1,Math.min(3,Math.floor(distance)));for(let x=-r;x<=r;x++)for(let y=-r;y<=r;y++)for(let z=-r;z<=r;z++){const c:Coord=[center[0]+x,center[1]+y,center[2]+z];candidates.push({c,d:x*x+y*y+z*z});}candidates.sort((a,b)=>a.d-b.d||chunkKey(a.c).localeCompare(chunkKey(b.c)));return candidates.slice(0,limit).map(o=>o.c);}
 update(position:Coord,distance:number,limit:number){const desired=this.desired(position,distance,limit),keys=new Set(desired.map(chunkKey));const removed:string[]=[];for(const key of this.active.keys())if(!keys.has(key)){removed.push(key);this.active.delete(key);}let added:ChunkState|undefined;
 for(const c of desired){const key=chunkKey(c);if(this.active.has(key))continue;added=this.visited.get(key);if(!added){added=createChunkState(generateChunk(this.config,c),hash(this.config.seed,...c));this.visited.set(key,added);}this.active.set(key,added);break;}return {added,removed};}
}
// Shift all render-space camera references equally; world/session coordinates are unaffected.
export function originShift(position:Coord):Coord{return chunkAt(position).map(v=>v*CHUNK_SIZE) as unknown as Coord;}
