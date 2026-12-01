import {aggregation,queryGeography,hash,type GeoConfig,type Point} from './organic-geography.ts';
import {createSpaceSimulation,STEP} from './space.ts';
import {chunkAt,chunkKey,CHUNK_SIZE,type ChunkState} from './universe.ts';
import type {Population} from './population';
export function createFleet(id:string,config:GeoConfig){const cell=id.split('/')[2].split(',').map(Number) as unknown as Point,source=aggregation(config,cell),anchor=source.center;const objects=queryGeography(config,anchor.map(v=>v-45000) as unknown as Point,anchor.map(v=>v+45000) as unknown as Point),stations=objects.filter(o=>o.group===id&&o.type==='station');const local=objects.map(o=>({...o,x:o.x-anchor[0],y:o.y-anchor[1],z:o.z-anchor[2]})),localStations=local.filter(o=>o.group===id&&o.type==='station');
 const seed=hash(config.seed,...cell,321),count=stations.length?Math.min(100,stations.length*(2+seed%9)):0,population:Population={count,requested:count,ids:Uint32Array.from({length:count},(_,i)=>i),states:new Uint8Array(count),positions:new Float32Array(count*3)};
 for(let i=0;i<count;i++){const station=localStations[i%localStations.length];let placed=false;for(let attempt=0;attempt<100;attempt++){const angle=(i*2.4+attempt)*1.234,d=station.radius+40+attempt*3,x=station.x+Math.cos(angle)*d,y=station.y+d,z=station.z+Math.sin(angle)*d;if(local.every(o=>Math.hypot(x-o.x,y-o.y,z-o.z)>o.radius+4)){population.positions.set([x,y,z],i*3);placed=true;break;}}if(!placed){population.count=i;break;}}
 const sector={stations:localStations,asteroids:local.filter(o=>o.type!=='station'),bodies:local,extent:90000},simulation=createSpaceSimulation(population,sector,null,seed),owners=new Map<string,Set<number>>(),shipIds=Array.from(population.ids,slot=>`${id}/ship/${slot}`);
 return {id,anchor,population,simulation,owners,shipIds,stationIds:stations.map(s=>s.id),homes:new Set(stations.map(s=>chunkKey(chunkAt([s.x,s.y,s.z]))))};
}
export type Fleet=ReturnType<typeof createFleet>;
export function ownership(fleet:Fleet){const owners=new Map<string,Set<number>>();for(let i=0;i<fleet.population.count;i++){const p=i*3,key=chunkKey(chunkAt([fleet.anchor[0]+fleet.simulation.current[p],fleet.anchor[1]+fleet.simulation.current[p+1],fleet.anchor[2]+fleet.simulation.current[p+2]]));const set=owners.get(key)??new Set<number>();set.add(i);owners.set(key,set);}return owners;}
export class UniverseTraffic {
 onFleetTick:((fleet:Fleet)=>void)|undefined;
 readonly fleets=new Map<string,Fleet>();readonly active=new Map<string,Fleet>();private byChunk=new Map<string,Set<string>>();private pending=new Set<string>();paused=false;speed=1;ticks=0;
 constructor(readonlyConfig:GeoConfig){this.config={...readonlyConfig};}readonly config:GeoConfig;
 private register(key:string,id:string){const set=this.byChunk.get(key)??new Set<string>();set.add(id);this.byChunk.set(key,set);}
 private reindex(fleet:Fleet){for(const key of fleet.owners.keys())if(!fleet.homes.has(key)){const set=this.byChunk.get(key);set?.delete(fleet.id);if(set?.size===0)this.byChunk.delete(key);}fleet.owners=ownership(fleet);for(const key of new Set([...fleet.homes,...fleet.owners.keys()]))this.register(key,fleet.id);}
 refresh(chunks:Iterable<ChunkState>,maxShips:number){const keys=new Set<string>(),discovered=new Set<string>();for(const chunk of chunks){keys.add(chunk.data.key);for(const o of chunk.data.objects)if(o.type==='station'){discovered.add(o.group);if(!this.fleets.has(o.group))this.pending.add(o.group);}}
 // One new shared activity group per frame, independently of streaming order.
 for(const id of this.pending)if(!discovered.has(id))this.pending.delete(id);const next=Array.from(this.pending).sort()[0];if(next){this.pending.delete(next);const fleet=createFleet(next,this.config);fleet.simulation.onTick=()=>this.onFleetTick?.(fleet);this.fleets.set(next,fleet);this.reindex(fleet);}
 const ids=new Set<string>();for(const key of keys){const c=key.split(',').map(Number);for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)for(const id of this.byChunk.get([c[0]+x,c[1]+y,c[2]+z].join(','))??[])ids.add(id);}
 const retained=Array.from(this.active.keys()).filter(id=>ids.has(id)),order=[...retained,...Array.from(ids).filter(id=>!this.active.has(id)).sort()];this.active.clear();let count=0;for(const id of order){const fleet=this.fleets.get(id)!;if(count+fleet.population.count>maxShips)continue;this.active.set(id,fleet);count+=fleet.population.count;}
 }
 advance(seconds:number){let ticks=0;for(const fleet of this.active.values()){const sim=fleet.simulation;sim.paused===this.paused||(sim.paused=this.paused);sim.speed=this.speed;ticks=Math.max(ticks,sim.advance(seconds));if(ticks)this.reindex(fleet);}this.ticks+=ticks;return ticks;}
 reset(){for(const f of this.fleets.values()){f.simulation.reset();this.reindex(f);}this.ticks=0;}
 get moving(){let n=0;for(const f of this.active.values())n+=f.simulation.moving;return n;}
 write(output:Float32Array,origin:Point){let count=0;for(const f of this.active.values())for(let i=0;i<f.population.count;i++){const offset=i*3,p=count*3;if(p+2>=output.length)return count;for(let axis=0;axis<3;axis++)output[p+axis]=f.anchor[axis]-origin[axis]+f.simulation.previous[offset+axis]+(f.simulation.current[offset+axis]-f.simulation.previous[offset+axis])*f.simulation.alpha;count++;}return count;}
}
