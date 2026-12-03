import assert from 'node:assert/strict';
import {planetProperties} from '../src/astronomy/planet-properties.ts';
import {planetarySystem} from '../src/astronomy/planetary-systems.ts';
const earth={id:'test/earth',kind:'rocky',massEarth:1,radiusEarth:1,equilibriumK:288};
assert.equal(planetProperties(earth).gravityMS2,9.80665);
assert.deepEqual(planetProperties(earth),planetProperties(earth));
assert.equal(planetProperties({...earth,equilibriumK:100}).surface,'frozen');
assert.equal(planetProperties({...earth,kind:'gas-giant'}).surface,'gas-giant');
for(let i=0;i<100;i++){
 const s=planetarySystem('test/system/'+i);
 for(const p of s.planets){
  const q=p.properties;
  assert.ok(Number.isFinite(q.gravityMS2)&&q.gravityMS2>0);
  assert.ok(q.liquidWaterFraction>=0&&q.iceFraction>=0&&q.liquidWaterFraction+q.iceFraction<=1);
  assert.deepEqual(q,planetProperties(p));
 }
}
console.log('Planet properties passed');
