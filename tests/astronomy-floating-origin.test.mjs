import assert from 'node:assert/strict';
import {FloatingOrigin} from '../src/astronomy/floating-origin.ts';
import {position,add} from '../src/astronomy/coordinates.ts';
const f=new FloatingOrigin();
const observer=position([10n**24n,-(10n**24n),10n**22n]);
const point=add(observer,position([3n,4n,5n],[.125,.25,.5]));
assert.equal(f.update(observer,1),true);
assert.deepEqual(f.project(point),[3.125,4.25,5.5]);
assert.equal(f.update(observer,1),false);
const next=add(observer,position([2048n,0n,0n]));
const before=f.relativeToObserver(point,next);
assert.equal(f.update(next,1),true);
assert.deepEqual(f.project(point),before);
assert.equal(f.update(next,1e12),true);
assert.equal(f.generation,3);
const scaled=f.project(point);
for(let i=0;i<3;i++){
 const expected=before[i]/1e12;
 assert.ok(Math.abs(scaled[i]-expected)<=Math.abs(expected)*1e-15,
  'Scaled projection exceeds floating-point tolerance on axis '+i);
}
assert.throws(()=>f.update(next,0),RangeError);
assert.deepEqual(observer.metres,[10n**24n,-(10n**24n),10n**22n]);
console.log('Astronomical floating origin tests passed');
