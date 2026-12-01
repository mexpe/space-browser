import assert from 'node:assert/strict';
import {asteroidBelts,generateAsteroid} from '../src/astronomy/asteroid-belts.ts';
import {planetarySystem} from '../src/astronomy/planetary-systems.ts';
let count=0;
for(let i=0;i<512;i++){
 const id='system/'+i,s=planetarySystem(id),belts=asteroidBelts(id);
 assert.deepEqual(belts,asteroidBelts(id));
 for(const b of belts){
  count++;
  assert.ok(b.innerAU>=s.innerAU&&b.outerAU<=s.outerAU&&b.outerAU>b.innerAU);
  for(const p of s.planets)assert.ok(b.outerAU<p.semiMajorAU*(1-p.orbit.eccentricity)||b.innerAU>p.semiMajorAU*(1+p.orbit.eccentricity));
  for(const j of [0,b.count-1]){
   const a=generateAsteroid(b,j,1),o=a.orbit;
   assert.deepEqual(a,generateAsteroid(b,j,1));
   assert.ok(a.massKg>0&&o.periodSeconds>0);
   assert.ok(o.semiMajorAU*(1-o.eccentricity)>=b.innerAU-1e-10&&o.semiMajorAU*(1+o.eccentricity)<=b.outerAU+1e-10);
  }
  assert.throws(()=>generateAsteroid(b,b.count,1),RangeError);
 }
}
assert.ok(count>0);
