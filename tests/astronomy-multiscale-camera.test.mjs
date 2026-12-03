import assert from 'node:assert/strict';
import {MultiscaleCamera,zoomDistance,MIN_DISTANCE_METRES,MAX_DISTANCE_METRES} from '../src/astronomy/multiscale-camera.ts';
import {position,add} from '../src/astronomy/coordinates.ts';
const pivot=position([10n**24n,-(10n**24n),0n]);
const c=new MultiscaleCamera(pivot,[0,0,2],100);
assert.ok(Math.abs(c.project(pivot,1)[2]+100)<1e-10);
c.zoom(Math.log(.1));assert.ok(Math.abs(c.distanceMetres-10)<1e-10);
c.zoom(Math.log(10));assert.ok(Math.abs(c.distanceMetres-100)<1e-10);
const delta=position([1n,2n,3n]);
const before=c.project(pivot,1);c.pan(delta);
assert.deepEqual(c.project(add(pivot,delta),1),before);
assert.ok(Math.abs(zoomDistance(100,-1000)-MIN_DISTANCE_METRES)<1e-10);
assert.ok(Math.abs(zoomDistance(100,1000)/MAX_DISTANCE_METRES-1)<1e-12);
assert.throws(()=>c.setDirection([0,0,0]),RangeError);
assert.throws(()=>c.zoom(NaN),RangeError);
for(let exponent=1;exponent<=23;exponent++){const d=10**exponent;const camera=new MultiscaleCamera(pivot,[1,0,0],d);assert.ok(Math.abs(camera.project(pivot,d)[0]+1)<1e-12);}
