import assert from 'node:assert/strict';
import {dustDensity,dustTransmission} from '../src/astronomy/interstellar-dust.ts';
const id='universe/1477/galaxy/0';
let max=0;
for(let i=0;i<360;i++){
 const a=i*Math.PI/180,x=20000*Math.cos(a),z=20000*Math.sin(a);
 const d=dustDensity(id,x,0,z);
 assert.ok(d>=0&&d<=1);
 assert.equal(d,dustDensity(id,x,0,z));
 assert.ok(dustDensity(id,x,3000,z)<=d);
 max=Math.max(max,d);
}
assert.ok(max>.2);
assert.equal(dustTransmission(0),1);
assert.ok(dustTransmission(max)<.5);
assert.equal(dustDensity(id,0,0,0),0);
