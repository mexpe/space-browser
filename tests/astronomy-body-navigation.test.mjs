import assert from 'node:assert/strict';
import {bodyNavigation} from '../src/astronomy/body-navigation.ts';
for(const radius of [.012,.06,.32,2]){
 const a=bodyNavigation(radius,100);
 assert.ok(a.minimum>radius);
 assert.ok(a.initial>a.minimum);
 assert.ok(a.release>=a.initial);
}
assert.throws(()=>bodyNavigation(0,100),RangeError);
assert.throws(()=>bodyNavigation(1,NaN),RangeError);
console.log('Astronomical body navigation tests passed');
