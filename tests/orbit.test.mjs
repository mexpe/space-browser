import assert from 'node:assert/strict';
import {orbitBasis,applyOrbit,panOffset} from '../src/orbit.ts';
import {OrthographicCamera,Vector3} from 'three';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,`${a} != ${b}`);
for(const tilt of [0,0.000001,38,60])for(let yaw=0;yaw<=360;yaw++){
 const {right,up,back}=orbitBasis(yaw,tilt);
 close(right.y,0);close(right.length(),1);close(up.length(),1);close(back.length(),1);close(right.dot(up),0);
 const camera=new OrthographicCamera(),target=new Vector3(12,0,34);applyOrbit(camera,target,yaw,tilt);close(camera.position.distanceTo(target),900);
 close(camera.getWorldDirection(new Vector3()).dot(back),-1);
 if(tilt===0)close(camera.position.y-target.y,900);
 if(yaw>0)assert.ok(up.distanceTo(orbitBasis(yaw-1,tilt).up)<.02);
}
for(const yaw of [0,90,180,270,360])for(const tilt of [0,38,60]){
 const {right,up}=orbitBasis(yaw,tilt),offset=panOffset(13,27,yaw,tilt,2);
 close(offset.y,0);close(offset.dot(right),26);close(offset.dot(up),-54);
}
console.log('PASS: full orbit, zero roll, top-down, continuity and cardinal pan projections');
