import assert from 'node:assert/strict';
import {stellarMultiplicity} from '../src/astronomy/stellar-multiplicity.ts';
const counts=new Set();
for(let i=0;i<1024;i++){
 const id='system/'+i,m=stellarMultiplicity(id);
 counts.add(m.count);
 assert.deepEqual(m,stellarMultiplicity(id));
 assert.equal(m.stars.length,m.count);
 assert.ok(Math.abs(m.stars.reduce((sum,s,j)=>sum+s.physics.massSolar*m.offsetsAU[j],0))<1e-8);
 if(m.count>1)assert.ok(m.innerAU>0&&m.innerPeriodSeconds>0);
 if(m.count===3)assert.ok(m.outerAU>=12*m.innerAU&&m.outerPeriodSeconds>m.innerPeriodSeconds);
}
assert.equal(counts.size,3);
