import assert from 'node:assert/strict';
import {OrthographicCamera,Vector3,Quaternion} from 'three';
import {FreeCamera} from '../src/free-camera.ts';
import {installTouch} from '../src/touch.ts';
for(const sign of [-1,1])for(const axis of [[1,0,0],[1,1,0],[1,1,1]]){
 const camera=new OrthographicCamera(-50,50,50,-50,.1,5000);camera.position.set(13,25,900);camera.quaternion.setFromAxisAngle(new Vector3(0,0,1),.7);camera.updateMatrixWorld();const free=new FreeCamera(camera);free.pivot.set(4,-12,30);const pivot=free.pivot.clone(),projected=pivot.clone().project(camera),start=camera.quaternion.clone();const direction=new Vector3(...axis).normalize();
 for(let i=0;i<2880;i++){const prev=camera.quaternion.clone();free.rotate(direction.x*sign*Math.PI/180,direction.y*sign*Math.PI/180,direction.z*sign*Math.PI/180);assert.ok(prev.angleTo(camera.quaternion)<.018);assert.ok(Math.abs(camera.quaternion.length()-1)<1e-10);assert.ok(pivot.clone().project(camera).distanceTo(projected)<1e-8);assert.ok(free.pivot.equals(pivot));}
 assert.ok(start.angleTo(camera.quaternion)<1e-6);
}
const h={},queue=[],deltas=[];const canvas={addEventListener:(k,f)=>h[k]=f,setPointerCapture(){},hasPointerCapture(){return false;},releasePointerCapture(){}};installTouch(canvas,d=>deltas.push(d),f=>queue.push(f));const event=(id,x,y)=>({pointerId:id,clientX:x,clientY:y,pointerType:'touch',preventDefault(){}});h.pointerdown(event(1,-100,0));h.pointerdown(event(2,100,0));for(let i=1;i<=40;i++){const a=i*.04,y=i;h.pointermove(event(1,-100*Math.cos(a),y-100*Math.sin(a)));h.pointermove(event(2,100*Math.cos(a),y+100*Math.sin(a)));queue.splice(0).forEach(f=>f());}
// Small parallel tilt must survive frames that independently emit twist.
const hh={},qq=[],dd=[];installTouch({...canvas,addEventListener:(k,f)=>hh[k]=f},d=>dd.push(d),f=>qq.push(f));hh.pointerdown(event(1,-100,0));hh.pointerdown(event(2,100,0));for(let i=1;i<=20;i++){const a=i*.025,y=i*2;hh.pointermove(event(1,-100*Math.cos(a),y-100*Math.sin(a)));hh.pointermove(event(2,100*Math.cos(a),y+100*Math.sin(a)));qq.splice(0).forEach(f=>f());}assert.ok(dd.some(d=>d.tilt!==0));assert.ok(dd.some(d=>d.yaw!==0));console.log('PASS ±2880° vertical/diagonal/three-axis rotation, poles, fixed pivot and independent touch tilt accumulation');
