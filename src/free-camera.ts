import {Vector2,Vector3,Quaternion,Raycaster,Plane,OrthographicCamera,Object3D} from 'three';
export class FreeCamera {
 readonly pivot=new Vector3();
 private ray=new Raycaster();
 readonly camera:OrthographicCamera;
 constructor(camera:OrthographicCamera){this.camera=camera;}
 pick(ndc:Vector2,objects:Object3D[]){this.camera.updateMatrixWorld();this.ray.setFromCamera(ndc,this.camera);for(const object of objects)object.updateWorldMatrix(true,true);const hit=this.ray.intersectObjects(objects,true)[0];if(hit)return hit.point.clone();const normal=this.camera.getWorldDirection(new Vector3());return this.ray.ray.intersectPlane(new Plane().setFromNormalAndCoplanarPoint(normal,this.pivot),new Vector3())??this.pivot.clone();}
 begin(ndc:Vector2,objects:Object3D[]){this.pivot.copy(this.pick(ndc,objects));}
 rotate(pitch:number,yaw:number,roll=0){const local=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),yaw).multiply(new Quaternion().setFromAxisAngle(new Vector3(1,0,0),pitch)).multiply(new Quaternion().setFromAxisAngle(new Vector3(0,0,1),roll));const world=this.camera.quaternion.clone().multiply(local).multiply(this.camera.quaternion.clone().invert());this.camera.position.sub(this.pivot).applyQuaternion(world).add(this.pivot);this.camera.quaternion.multiply(local).normalize();this.camera.updateMatrixWorld();}
 basis(){return {right:new Vector3(1,0,0).applyQuaternion(this.camera.quaternion),up:new Vector3(0,1,0).applyQuaternion(this.camera.quaternion)};}
 translate(delta:Vector3,movePivot=true){this.camera.position.add(delta);if(movePivot)this.pivot.add(delta);}
}
