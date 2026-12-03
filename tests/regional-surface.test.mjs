import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {regionalSphere,regionalFocus} from '../src/astronomy/regional-surface.ts';
const focus=new Vector3(1,0,0),g=regionalSphere(2,48,32,focus),p=g.getAttribute('position');
assert.equal(p.count,49*33);
const v=new Vector3();let near=0;
for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);assert.ok(Math.abs(v.length()-2)<1e-5);if(v.x/2>=Math.cos(Math.PI/6)-1e-6)near++;}
assert.ok(near/p.count>.49);
assert.ok(regionalFocus(new Vector3(1,.01,0)).distanceTo(focus)<1e-6);
g.dispose();
console.log('Regional surface passed');
