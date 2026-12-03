import {SphereGeometry,Vector3,Quaternion} from 'three';
// Concentrate latitude rings in the observer-facing cap, retaining a closed mesh.
export function regionalSphere(radius:number,width:number,height:number,focus?:Vector3){
 const g=new SphereGeometry(radius,width,height);
 if(!focus||focus.lengthSq()<.5)return g;
 const p=g.getAttribute('position'),v=new Vector3();
 const rotation=new Quaternion().setFromUnitVectors(new Vector3(0,1,0),focus.clone().normalize());
 for(let j=0;j<=height;j++){
  const t=j/height;
  // Half the rings cover the first 30 degrees; the remainder cover the far surface.
  const theta=t<=.5?t*Math.PI/3:Math.PI/6+(t-.5)*5*Math.PI/3;
  for(let i=0;i<=width;i++){
   const phi=i/width*2*Math.PI;
   v.set(-Math.cos(phi)*Math.sin(theta),Math.cos(theta),Math.sin(phi)*Math.sin(theta)).applyQuaternion(rotation).multiplyScalar(radius);
   p.setXYZ(j*(width+1)+i,v.x,v.y,v.z);
  }
 }
 return g;
}
export function regionalFocus(direction:Vector3){
 const v=direction.clone().normalize();
 // Quantized direction avoids rebuilding for tiny camera movements.
 v.set(Math.round(v.x*8),Math.round(v.y*8),Math.round(v.z*8));
 return v.normalize();
}
