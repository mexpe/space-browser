import assert from 'node:assert/strict';
import {Vector3,Raycaster} from 'three';
import {generateDust,dustCount,nebulaBudget} from '../src/nebulae.ts';
import {NebulaRenderer} from '../src/nebula-renderer.ts';
import {chunkAt} from '../src/universe.ts';

const ids=new Set(),clouds=new Map(),sample=[];
let fixture;
for(const seed of [1,42,1477,9137])for(let x=-6;x<=6;x++)for(let y=-4;y<=4;y++)for(let z=-4;z<=4;z++){
  const coord=[x,y,z],dust=generateDust(seed,coord);
  assert.ok(dust.length<=144);
  if(!dust.length)continue;
  fixture??={seed,coord,dust};
  for(const p of dust){
    assert.deepEqual(chunkAt(p.position),coord);
    assert.ok(!ids.has(p.id));ids.add(p.id);
    const key=p.id.split('/').slice(0,-1).join('/');
    const owners=clouds.get(key)??new Set();owners.add(coord.join(','));clouds.set(key,owners);
    sample.push(p);
  }
}
assert.ok(fixture&&sample.length>500);
assert.ok([...clouds.values()].some(o=>o.size>1));
for(let axis=0;axis<3;axis++){
  let sin=0,cos=0;
  for(const p of sample){const a=p.position[axis]*2*Math.PI/20000;sin+=Math.sin(a);cos+=Math.cos(a);}
  assert.ok(Math.hypot(sin,cos)/sample.length<.4);
}
assert.deepEqual(generateDust(fixture.seed,fixture.coord),fixture.dust);
assert.notDeepEqual(generateDust(fixture.seed+1,fixture.coord),fixture.dust);
const view=new NebulaRenderer(), origin=new Vector3(),chunks=new Map([['fixture',{data:{coord:fixture.coord}}]]);
const sync=(profile='Ultra',enabled=true)=>view.sync(chunks,fixture.seed,origin,profile,1,.3,false,enabled,360,800);
sync();
const {mesh}=view.batches.get('fixture'),data=mesh.geometry.getAttribute('dust').array;
for(const profile of Object.keys(nebulaBudget)){
  sync(profile);assert.equal(mesh.geometry.instanceCount,dustCount(profile,1,fixture.dust.length));
  assert.equal(mesh.geometry.getAttribute('dust').array,data);
}
const before=mesh.position.clone();origin.set(20000,0,-20000);sync();
assert.ok(mesh.position.clone().add(origin).equals(before));
assert.equal(mesh.userData.rotationPivot,false);
assert.equal(new Raycaster().intersectObject(mesh).length,0);
let disposed=0;mesh.geometry.addEventListener('dispose',()=>disposed++);
sync('Eco',false);assert.equal(disposed,1);assert.equal(view.batches.size,0);
sync();assert.deepEqual(view.batches.get('fixture').mesh.geometry.getAttribute('dust').array,data);
const reloaded=view.batches.get('fixture').mesh;
let unloaded=false;
reloaded.geometry.addEventListener('dispose',()=>unloaded=true);
view.sync(new Map(),fixture.seed,origin,'Ultra',1,.3,false,true,360,800);
assert.ok(unloaded);assert.equal(view.batches.size,0);
sync();assert.deepEqual(view.batches.get('fixture').mesh.geometry.getAttribute('dust').array,data);
let materialDisposed=false;view.material.addEventListener('dispose',()=>materialDisposed=true);
view.dispose();assert.ok(materialDisposed);assert.equal(view.batches.size,0);
console.log('PASS nebula ownership, four-seed spatial sample, continuity, deterministic reload, profiles, rebase, pivot exclusion and disposal');
