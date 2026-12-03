import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {terrainTiles,stitchTerrain} from '../src/astronomy/terrain-tiles.ts';
import {rockySurface} from '../src/astronomy/rocky-surface.ts';
const focus=new Vector3(1,0,0),g=terrainTiles(1,focus,8,32);
assert.equal(g.getAttribute('position').count,33**2+5*9**2);
const p=g.getAttribute('position'),idx=g.getIndex(),a=new Vector3(),b=new Vector3(),c=new Vector3();
for(let i=0;i<idx.count;i+=3){
 a.fromBufferAttribute(p,idx.getX(i));b.fromBufferAttribute(p,idx.getX(i+1));c.fromBufferAttribute(p,idx.getX(i+2));
 assert.ok(b.sub(a).cross(c.sub(a)).dot(a)>0);
}
stitchTerrain(g);
const h=rockySurface(1,123,true,192,128,focus),hp=h.getAttribute('position');
assert.equal(hp.count,193**2+5*33**2);
for(const e of h.userData.terrainEdges){
 a.fromBufferAttribute(hp,e.a);b.fromBufferAttribute(hp,e.b);c.fromBufferAttribute(hp,e.index);
 assert.ok(a.lerp(b,e.t).distanceTo(c)<1e-6);
}
assert.ok(Number.isFinite(h.boundingSphere.radius));
g.dispose();h.dispose();
console.log('Terrain tiles passed');
