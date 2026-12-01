import assert from 'node:assert/strict';
import {planetarySystem} from '../src/astronomy/planetary-systems.ts';
import {AU_METRES} from '../src/astronomy/stellar-physics.ts';
let moons=0,rings=0;
for(let i=0;i<2048;i++){
 const id='system/'+i,s=planetarySystem(id);
 assert.deepEqual(s,planetarySystem(id));
 for(const p of s.planets){
  const q=p.satellites;
  assert.ok(q.hillMetres>0&&q.rocheMetres>0);
  let last=0;
  for(const m of q.moons){
   moons++;
   const a=m.orbit.semiMajorAU*AU_METRES;
   assert.ok(a>last&&a>q.rocheMetres&&a<.3*q.hillMetres);
   assert.ok(m.massEarth>0&&m.radiusEarth>0&&m.orbit.periodSeconds>0);
   last=a;
  }
  if(q.rings){
   rings++;
   assert.ok(q.rings.innerMetres>p.radiusEarth*6371000);
   assert.ok(q.rings.outerMetres>q.rings.innerMetres&&q.rings.outerMetres<q.rocheMetres&&q.rings.outerMetres<.3*q.hillMetres);
  }
 }
}
assert.ok(moons>0&&rings>0);
