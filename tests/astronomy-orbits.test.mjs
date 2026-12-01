import assert from 'node:assert/strict';
import {orbitalPeriod,orbitalPosition} from '../src/astronomy/orbits.ts';
import {planetarySystem} from '../src/astronomy/planetary-systems.ts';
const period=orbitalPeriod(1,1);
assert.ok(Math.abs(period/86400-365.25)<.1);
const o={semiMajorAU:1,eccentricity:.2,inclination:0,ascendingNode:0,argumentOfPeriapsis:0,meanAnomaly:0,periodSeconds:period};
assert.ok(Math.abs(orbitalPosition(o,0).x-.8)<1e-10);
assert.ok(Math.abs(orbitalPosition(o,period/2).x+1.2)<1e-10);
assert.deepEqual(orbitalPosition(o,0),orbitalPosition(o,period));
for(let i=0;i<512;i++){
 const s=planetarySystem('system/'+i);
 for(const p of s.planets){
  const q=p.orbit;
  assert.ok(q.periodSeconds>0);
  assert.ok(q.semiMajorAU*(1-q.eccentricity)>=s.innerAU-1e-10);
  assert.ok(q.semiMajorAU*(1+q.eccentricity)<=s.outerAU+1e-10);
  for(const t of [0,q.periodSeconds/4,q.periodSeconds/2,-q.periodSeconds/3]){
   const v=orbitalPosition(q,t),r=Math.hypot(v.x,v.y,v.z);
   assert.ok(r>=q.semiMajorAU*(1-q.eccentricity)-1e-9&&r<=q.semiMajorAU*(1+q.eccentricity)+1e-9);
  }
 }
}
