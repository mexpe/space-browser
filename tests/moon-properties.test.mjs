import assert from 'node:assert/strict';
import {moonProperties} from '../src/astronomy/moon-properties.ts';
import {rockySurface} from '../src/astronomy/rocky-surface.ts';
import {worldSurface} from '../src/astronomy/world-surface.ts';
const m={id:'test/moon',massEarth:.01,radiusEarth:.2,orbit:{periodSeconds:86400}};
const a=moonProperties(m,100,false);
assert.equal(a.surface,'frozen');assert.equal(a.rotationHours,24);
assert.deepEqual(a,moonProperties(m,100,false));
assert.equal(moonProperties(m,300,false).surface,'rocky');
assert.ok(a.iceFraction>=.55&&a.iceFraction<=.95);
for(const g of [rockySurface(1,123,false,48,32),worldSurface(1,a,48,32)]){
 assert.equal(g.getAttribute('position').count,49*33);
 assert.equal(g.getAttribute('color').count,49*33);
 assert.ok(Number.isFinite(g.boundingSphere.radius));g.dispose();
}
console.log('Moon properties passed');
