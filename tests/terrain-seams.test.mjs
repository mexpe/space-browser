import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {quadtreeTerrain} from '../src/astronomy/terrain-quadtree.ts';
import {rockySurface} from '../src/astronomy/rocky-surface.ts';
const focus=new Vector3(1,.13,.21).normalize();
const a=quadtreeTerrain(1,focus,4),b=quadtreeTerrain(1,focus,7);
assert.ok(b.userData.tileCount>a.userData.tileCount);
const g=rockySurface(1,123,true,192,128,focus,6);
const n=g.getAttribute('normal');
for(const x of n.array)assert.ok(Number.isFinite(x));
for(const e of g.userData.terrainEdges){
 const expected=new Vector3().fromBufferAttribute(n,e.a).lerp(new Vector3().fromBufferAttribute(n,e.b),e.t).normalize();
 assert.ok(expected.distanceTo(new Vector3().fromBufferAttribute(n,e.index))<.001);
}
a.dispose();b.dispose();g.dispose();
