import assert from 'node:assert/strict';
import {Catalog} from '../src/astronomy/catalog.ts';
import {generateSystem,REGION_COUNT,SYSTEMS_PER_REGION} from '../src/astronomy/galaxy.ts';
import {absolute,LIGHT_YEAR} from '../src/astronomy/coordinates.ts';
import {sampleGalaxy,projectStars} from '../src/astronomy/galaxy-view.ts';
const stars=sampleGalaxy(1477,8),c=new Catalog(1477);
assert.equal(stars.length,REGION_COUNT*SYSTEMS_PER_REGION/8);
assert.equal(new Set(stars.map(s=>s.id)).size,stars.length);
for(const s of [stars[0],stars[111],stars.at(-1)]){
 const actual=generateSystem(c,s.region,s.system).system;
 assert.equal(actual.id,s.id);
 assert.deepEqual(absolute(c.frame(actual.id)),s.position);
}
const p=projectStars(stars,stars[111].position,Number(LIGHT_YEAR));
assert.deepEqual(Array.from(p.slice(333,336)),[0,0,0]);
assert.ok(p.every(Number.isFinite));
assert.throws(()=>sampleGalaxy(1477,0),RangeError);
console.log('Galaxy rendering data tests passed');
