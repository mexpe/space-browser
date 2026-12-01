import {createSpaceSimulation,generateShips,type Body} from './space.ts';
export const CHUNK_SIZE=20000;
export type Coord=readonly [number,number,number];
export type UniverseObject=Body&{id:string;type:'asteroid'|'station'|'star'|'planet'|'moon'};
export interface UniverseConfig {seed:number;asteroidDensity:number;stationDensity:number}
export function chunkAt(position:Coord):Coord{return position.map(v=>Math.floor((v+CHUNK_SIZE/2)/CHUNK_SIZE)) as unknown as Coord;}
export const chunkKey=(c:Coord)=>c.join(',');
function hash(seed:number,x:number,y:number,z:number){let h=(seed^Math.imul(x,73856093)^Math.imul(y,19349663)^Math.imul(z,83492791))>>>0;h=Math.imul(h^(h>>>16),2246822507);h=Math.imul(h^(h>>>13),3266489909);return (h^(h>>>16))>>>0;}
// Coherent trilinear value noise; categorical regions vary over several chunks.
export function regionNoise(seed:number,c:Coord){const p=c.map(v=>v/4),base=p.map(Math.floor),f=p.map((v,i)=>{const t=v-base[i];return t*t*(3-2*t);});let sum=0;for(let x=0;x<2;x++)for(let y=0;y<2;y++)for(let z=0;z<2;z++)sum+=hash(seed,base[0]+x,base[1]+y,base[2]+z)/4294967296*(x?f[0]:1-f[0])*(y?f[1]:1-f[1])*(z?f[2]:1-f[2]);return sum;}
export function generateChunk(config:UniverseConfig,coord:Coord){let s=hash(config.seed,...coord);const rand=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};const noise=regionNoise(config.seed,coord),region=coord.every(v=>v===0)?'civilized':noise<.32?'deep':noise<.5?'asteroids':noise<.72?'civilized':'system';const objects:UniverseObject[]=[];
 const add=(type:UniverseObject['type'],x:number,y:number,z:number,radius:number,kind=0)=>{const b={id:`${config.seed}/${chunkKey(coord)}/${type}/${objects.length}`,type,x,y,z,radius,kind};if(objects.every(o=>Math.hypot(o.x-x,o.y-y,o.z-z)>o.radius+radius+20))objects.push(b);};
 // Macrocell ownership guarantees one stellar system; outer bodies may cross chunk borders.
 const owner=coord.every(v=>((v%4)+4)%4===0);
 if(region==='system'&&owner){add('star',0,0,0,5000+rand()*2000);for(let i=0;i<2;i++){const angle=i*Math.PI+rand()*.3,radius=1000+rand()*1200,distance=11000+i*5000;const x=Math.cos(angle)*distance,z=Math.sin(angle)*distance;add('planet',x,0,z,radius);add('moon',x,3000+radius,z,200+rand()*400);}}
 let reserved=false;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){const c:Coord=[coord[0]+dx,coord[1]+dy,coord[2]+dz];if(c.every(v=>((v%4)+4)%4===0)&&regionNoise(config.seed,c)>=.72&&!(c.every(v=>v===0)))reserved=true;}
 const stationCount=!reserved&&region==='civilized'?Math.floor(5*config.stationDensity):0;
 for(let i=0;i<stationCount;i++)add('station',(rand()-.5)*1400,(rand()-.5)*800,(rand()-.5)*1400,30+rand()*120,i%5);
 const asteroidCount=reserved?0:region==='asteroids'?Math.floor(100*config.asteroidDensity):region==='civilized'?Math.floor(20*config.asteroidDensity):0;
 for(let i=0;i<asteroidCount;i++)add('asteroid',(rand()-.5)*18000,(rand()-.5)*18000,(rand()-.5)*18000,5+rand()*75,i);
 return {key:chunkKey(coord),coord:[...coord] as unknown as Coord,region,objects};
}
export type ChunkData=ReturnType<typeof generateChunk>;
export function createChunkState(data:ChunkData,seed:number){const stations=data.objects.filter(o=>o.type==='station'),asteroids=data.objects.filter(o=>o.type!=='station');const sector={stations,asteroids,bodies:data.objects,extent:CHUNK_SIZE};const population=generateShips(sector,stations.length?Math.min(100,stations.length*20):0,seed);return {data,population,shipIds:Array.from(population.ids, id=>`${seed}/${data.key}/ship/${id}`),simulation:createSpaceSimulation(population,sector,null,seed)};}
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
