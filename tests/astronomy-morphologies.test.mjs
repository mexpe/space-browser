import assert from 'node:assert/strict';
import {Catalog} from '../src/astronomy/catalog.ts';
import {generateSystem} from '../src/astronomy/galaxy.ts';
import {sampleGalaxy} from '../src/astronomy/galaxy-view.ts';
import {add} from '../src/astronomy/coordinates.ts';
const ids=new Set();
for(const morphology of ['spiral','barred','elliptical','lenticular','irregular']){
 const samples=sampleGalaxy(1477,128,morphology);
 assert.equal(samples.length,512);
 assert.deepEqual(samples,sampleGalaxy(1477,128,morphology));
 const s=samples[37];
 const {region,system}=generateSystem(new Catalog(1477),s.region,s.system,morphology);
 assert.equal(s.id,system.id);
 assert.deepEqual(s.position,add(region.origin,system.origin));
 ids.add(s.id);
}
assert.equal(ids.size,5);
