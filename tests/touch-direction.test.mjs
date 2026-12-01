import assert from 'node:assert/strict';
import {Vector3,OrthographicCamera} from 'three';
import {applyOrbit,panOffset} from '../src/orbit.ts';
import {gestureDelta,touchCameraDelta} from '../src/touch.ts';
const camera=new OrthographicCamera();
function project(point,target,yaw,tilt,zoom){Object.assign(camera,{left:-325*2/zoom,right:325*2/zoom,top:325/zoom,bottom:-325/zoom,near:-10000,far:15000});camera.updateProjectionMatrix();applyOrbit(camera,target,yaw,tilt);camera.updateMatrixWorld();const p=point.clone().project(camera);return {x:p.x*800,y:-p.y*400};}
for(const yaw of [0,25,90,180,270])for(const tilt of [0,38,60])for(const zoom of [.1,1,80,160])for(const [dx,dy] of [[0,-20],[0,20],[-20,0],[20,0]]){
 const g=touchCameraDelta(gestureDelta([{x:0,y:0}],[{x:dx,y:dy}])),target=new Vector3(),point=new Vector3(1,0,1),before=project(point,target,yaw,tilt,zoom);target.add(panOffset(g.panX,g.panY,yaw,tilt,650/800/zoom));const after=project(point,target,yaw,tilt,zoom);assert.ok(Math.abs(after.x-before.x-dx)<1e-7);assert.ok(Math.abs(after.y-before.y-dy)<1e-7);
}
for(const yaw of [0,90,180,270])for(const sign of [-1,1]){const point=new Vector3(100,0,0),origin=new Vector3(),before=project(point,origin,yaw,0,1);const delta=touchCameraDelta(gestureDelta([{x:0,y:0},{x:100,y:0}],[{x:0,y:0},{x:100*Math.cos(.2),y:sign*100*Math.sin(.2)}]));const after=project(point,origin,yaw+delta.yaw,0,1);assert.equal(Math.sign(before.x*after.y-before.y*after.x),sign);}
console.log('PASS projected visual pan in all directions/rotations/tilts/zooms and clockwise/counterclockwise map rotation');
