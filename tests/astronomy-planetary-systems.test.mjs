import assert from 'node:assert/strict';
import {planetarySystem} from '../src/astronomy/planetary-systems.ts';
const kinds=new Set();
for(let i=0;i<2048;i++){
 const id='system/'+i,s=planetarySystem(id);
 assert.deepEqual(s,planetarySystem(id));
 let last=0;
 for(const p of s.planets){
  kinds.add(p.kind);
  assert.ok(p.semiMajorAU>=s.innerAU&&p.semiMajorAU<s.outerAU&&p.semiMajorAU>last);
  assert.ok(p.massEarth>0&&p.radiusEarth>0&&p.densityKgM3>0&&Number.isFinite(p.equilibriumK)&&p.equilibriumK>0);
  last=p.semiMajorAU;
 }
}
assert.equal(kinds.size,4);
