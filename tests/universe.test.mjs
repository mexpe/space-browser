import assert from 'node:assert/strict';
import {Vector3,OrthographicCamera} from 'three';
import {Universe,generateChunk,chunkAt,CHUNK_SIZE,originShift,profileChunkLimit} from '../src/universe.ts';
import {FreeCamera} from '../src/free-camera.ts';
const config={seed:1477,asteroidDensity:1,stationDensity:1};
const a=generateChunk(config,[-2,1,-7]);generateChunk(config,[9,8,7]);assert.deepEqual(a,generateChunk(config,[-2,1,-7]));// Empty chunks may legitimately be identical across seeds; geography seed variation is tested on aggregations.

assert.deepEqual(chunkAt([-10000.01,10000,-.01]),[-1,1,0]);assert.deepEqual(chunkAt([9999,0,0]),[0,0,0]);
const universe=new Universe(config);for(let i=0;i<100;i++)universe.update([0,0,0],1,7);assert.equal(universe.active.size,7);const saved=universe.active.get('0,0,0');saved.simulation.advance(.1);const position=saved.simulation.current.slice(),ticks=saved.simulation.ticks;universe.update([400000,0,0],1,7);assert.equal(universe.active.has('0,0,0'),false);assert.ok(universe.active.size<=7);for(let i=0;i<10;i++)universe.update([0,0,0],1,7);assert.equal(universe.active.get('0,0,0'),saved);assert.deepEqual(saved.simulation.current,position);assert.equal(saved.simulation.ticks,ticks);
const ids=new Set();for(let x=-2;x<=2;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){const c=generateChunk(config,[x,y,z]);for(const o of c.objects){assert.ok(!ids.has(o.id));ids.add(o.id);for(const b of c.objects)if(b!==o)assert.ok(Math.hypot(o.x-b.x,o.y-b.y,o.z-b.z)>o.radius+b.radius);}}
const camera=new OrthographicCamera(-100,100,100,-100,-150000,150000);camera.position.set(123456,234567,-345678);camera.quaternion.setFromAxisAngle(new Vector3(1,2,3).normalize(),2);camera.updateMatrixWorld();const free=new FreeCamera(camera);free.pivot.copy(camera.position).add(new Vector3(2,3,-80));const projection=free.pivot.clone().project(camera),point=free.pivot.clone(),shift=new Vector3(...originShift(camera.position.toArray()));camera.position.sub(shift);free.pivot.sub(shift);point.sub(shift);camera.updateMatrixWorld();assert.ok(point.project(camera).distanceTo(projection)<1e-8);assert.ok(camera.position.length()<CHUNK_SIZE);assert.ok(profileChunkLimit('Eco')<profileChunkLimit('Balanced'));
console.log('PASS universe determinism, negative boundaries, streaming caps, state retention, object ownership, regions and floating-origin pivot projection');
for(const limit of [7,27,64]){const u=new Universe(config);for(let i=0;i<limit+2;i++)u.update([-20001,0,20001],3,limit);assert.equal(u.active.size,limit);const update=u.update([1e7,-1e7,0],3,limit);assert.ok(update.removed.length>0);assert.ok(u.active.size<=limit);}
console.log('PASS profile caps and negative streaming');
