import assert from 'node:assert/strict';
import {Catalog} from '../src/astronomy/catalog.ts';
import {absolute,LIGHT_YEAR} from '../src/astronomy/coordinates.ts';
import {generateGalaxy,generateRegion,generateSystem,regionPosition,REGION_COUNT,SYSTEMS_PER_REGION} from '../src/astronomy/galaxy.ts';
const a=new Catalog(1477),b=new Catalog(1477),other=new Catalog(42);
const g=generateGalaxy(a);
const first=generateSystem(a,10,7);
generateSystem(a,400,127);
generateSystem(b,400,127);
assert.deepEqual(first,generateSystem(b,10,7));
assert.equal(generateSystem(a,10,7).star,first.star);
assert.notDeepEqual(first.system.origin,generateSystem(other,10,7).system.origin);
const positions=new Set();
for(let i=0;i<REGION_COUNT;i++){
 const p=regionPosition(g.id,i);
 const [x,y,z]=p.metres.map(v=>Number(v)/Number(LIGHT_YEAR));
 assert.ok(Math.hypot(x,y,z)<50000);
 positions.add(p.metres.join(','));
}
assert.equal(positions.size,REGION_COUNT);
assert.equal(a.children(g.id).length,2);
assert.deepEqual(absolute(a.frame(first.star.id)),absolute(a.frame(first.system.id)));
assert.throws(()=>generateRegion(a,REGION_COUNT),RangeError);
assert.throws(()=>generateSystem(a,0,SYSTEMS_PER_REGION),RangeError);
console.log('Astronomical galaxy tests passed');
