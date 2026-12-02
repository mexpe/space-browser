import assert from 'node:assert/strict';
import {pickScreenPoint} from '../src/astronomy/screen-picking.ts';
const points=[{index:0,x:105,y:100,z:.8},{index:1,x:102,y:100,z:.9},{index:2,x:100,y:100,z:2}];
assert.equal(pickScreenPoint(points,100,100,16),1);
assert.equal(pickScreenPoint(points,0,0,16),-1);
assert.equal(pickScreenPoint([{index:0,x:0,y:0,z:.9},{index:1,x:0,y:0,z:.1}],0,0,7),1);
assert.equal(pickScreenPoint(points,100,100,1),-1);
