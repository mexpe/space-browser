import {MathUtils, Matrix4, OrthographicCamera, Vector3} from 'three';

// Analytical orthonormal basis: no lookAt singularity at pitch = 0.
export function orbitBasis(yawDegrees:number, tiltDegrees:number) {
  const yaw=MathUtils.degToRad(yawDegrees), tilt=MathUtils.degToRad(tiltDegrees);
  const right=new Vector3(Math.cos(yaw),0,-Math.sin(yaw));
  const back=new Vector3(Math.sin(tilt)*Math.sin(yaw),Math.cos(tilt),Math.sin(tilt)*Math.cos(yaw));
  const up=new Vector3().crossVectors(back,right);
  return {right,up,back};
}
export function applyOrbit(camera:OrthographicCamera,target:Vector3,yaw:number,tilt:number) {
  const {right,up,back}=orbitBasis(yaw,tilt);
  camera.position.copy(target).addScaledVector(back,900);
  camera.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(right,up,back));
}
// Ground-plane displacement matching screen pixels, including foreshortening.
export function panOffset(x:number,y:number,yaw:number,tilt:number,scale:number) {
  const r=MathUtils.degToRad(yaw), depth=y*scale/Math.cos(MathUtils.degToRad(tilt));
  return new Vector3(x*Math.cos(r)*scale+depth*Math.sin(r),0,-x*Math.sin(r)*scale+depth*Math.cos(r));
}
