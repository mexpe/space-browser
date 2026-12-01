import assert from 'node:assert/strict';
import {cosmicPosition,cosmicDistanceLY,spatialCosmicCatalog,COSMIC_RADIUS_LY} from '../src/astronomy/cosmic-positions.ts';
import {ZERO,LIGHT_YEAR} from '../src/astronomy/coordinates.ts';
const seed=1477,g=spatialCosmicCatalog(seed);
assert.deepEqual(cosmicPosition(seed,0),ZERO);
assert.deepEqual(g,spatialCosmicCatalog(seed));
assert.equal(new Set(g.map(x=>x.origin.metres.join(','))).size,g.length);
for(const x of g){
 assert.ok(x.origin.metres.every(a=>typeof a==='bigint'));
 assert.ok(cosmicDistanceLY(seed,0,x.index)<COSMIC_RADIUS_LY);
 if(x.index)assert.ok(cosmicDistanceLY(seed,0,x.index)>0);
}
assert.equal(cosmicDistanceLY(seed,10,10),0);
assert.equal(cosmicDistanceLY(seed,10,20),cosmicDistanceLY(seed,20,10));
assert.notDeepEqual(cosmicPosition(seed,1),cosmicPosition(seed+1,1));
assert.throws(()=>cosmicPosition(seed,-1),RangeError);

assert.equal(new Set(g.map(x=>x.environment)).size,3);
assert.ok(new Set(g.filter(x=>x.environment==='cluster').map(x=>x.cluster)).size>1);
assert.ok(g.filter(x=>x.environment==='cluster').every(x=>x.supercluster===Math.floor(x.cluster/4)));
