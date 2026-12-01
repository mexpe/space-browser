import {Vector2,Vector3,Quaternion,Raycaster,Plane,OrthographicCamera,Object3D,Mesh,InstancedMesh,Matrix4} from 'three';
export class FreeCamera {
 readonly pivot=new Vector3();bodyPivot=false;private pickedBody=false;
 private selected(center:Vector3){this.pickedBody=true;return center;}
 private ray=new Raycaster();
 readonly camera:OrthographicCamera;
 constructor(camera:OrthographicCamera){this.camera=camera;}
 private visible(object:Object3D){for(let node:Object3D|null=object;node;node=node.parent)if(!node.visible||node.userData.rotationPivot===false)return false;return object instanceof Mesh;}
 private center(object:Mesh,instanceId?:number){if(object instanceof InstancedMesh){if(instanceId===undefined||instanceId<0||instanceId>=object.count)return undefined;const matrix=new Matrix4();object.getMatrixAt(instanceId,matrix);return new Vector3().setFromMatrixPosition(matrix).applyMatrix4(object.matrixWorld);}if(!object.geometry.boundingSphere)object.geometry.computeBoundingSphere();return object.geometry.boundingSphere!.center.clone().applyMatrix4(object.matrixWorld);}
 private radius(object:Mesh,instanceId?:number){const radii=object.userData.rotationPivotRadii as number[]|undefined;if(radii&&instanceId!==undefined)return radii[instanceId]*object.matrixWorld.getMaxScaleOnAxis();if(!object.geometry.boundingSphere)object.geometry.computeBoundingSphere();let scale=object.matrixWorld.getMaxScaleOnAxis();if(object instanceof InstancedMesh&&instanceId!==undefined){const m=new Matrix4();object.getMatrixAt(instanceId,m);scale*=m.getMaxScaleOnAxis();}return object.geometry.boundingSphere!.radius*scale;}
 private hits(ndc:Vector2,objects:Object3D[]){this.ray.setFromCamera(ndc,this.camera);return this.ray.intersectObjects(objects,true).filter(hit=>this.visible(hit.object)&&Math.abs(hit.point.clone().project(this.camera).z)<=1+1e-8);}
 private relevant(center:Vector3,radius:number){const depth=center.clone().sub(this.camera.position).dot(this.camera.getWorldDirection(new Vector3()));return depth+radius>=Math.max(0,this.camera.near)&&depth-radius<=this.camera.far;}
 pick(ndc:Vector2,objects:Object3D[],viewportHeight=800){this.pickedBody=false;this.camera.updateMatrixWorld();for(const object of objects)object.updateWorldMatrix(true,true);
  for(const hit of this.hits(ndc,objects)){const mesh=hit.object as Mesh,center=this.center(mesh,hit.instanceId);if(center&&this.relevant(center,this.radius(mesh,hit.instanceId)))return this.selected(center);}
  // Only sufficiently large, central, unobscured bodies qualify for empty-space fallback.
  const candidates:{center:Vector3;object:Mesh;instanceId?:number;screen:Vector3;score:number}[]=[];
  for(const root of objects)root.traverse(object=>{if(!this.visible(object))return;const mesh=object as Mesh,count=mesh instanceof InstancedMesh?mesh.count:1;for(let i=0;i<count;i++){const id=mesh instanceof InstancedMesh?i:undefined,center=this.center(mesh,id);if(!center)continue;const screen=center.clone().project(this.camera),radius=this.radius(mesh,id),pixels=radius*Math.abs(this.camera.projectionMatrix.elements[5])*viewportHeight/2,score=screen.x*screen.x+screen.y*screen.y;const screenRadius=radius*Math.max(Math.abs(this.camera.projectionMatrix.elements[0]),Math.abs(this.camera.projectionMatrix.elements[5]));if(Math.sqrt(score)>.35+screenRadius||pixels<8||!this.relevant(center,radius))continue;candidates.push({center,object:mesh,instanceId:id,screen,score});}});
  candidates.sort((a,b)=>a.score-b.score);for(const candidate of candidates){const radius=this.radius(candidate.object,candidate.instanceId),base=candidate.score>.35*.35?new Vector2():new Vector2(candidate.screen.x,candidate.screen.y),dx=Math.min(.15,radius*Math.abs(this.camera.projectionMatrix.elements[0]))*.2,dy=Math.min(.15,radius*Math.abs(this.camera.projectionMatrix.elements[5]))*.2;let occluded=false;for(const offset of [[0,0],[dx,0],[-dx,0],[0,dy],[0,-dy]]){const hit=this.hits(new Vector2(base.x+offset[0],base.y+offset[1]),objects)[0];if(hit){occluded=true;if(hit.object===candidate.object&&hit.instanceId===candidate.instanceId)return this.selected(candidate.center);}}if(!occluded&&this.camera.position.distanceTo(candidate.center)<radius)return this.selected(candidate.center);}

  this.ray.setFromCamera(ndc,this.camera);const normal=this.camera.getWorldDirection(new Vector3());return this.ray.ray.intersectPlane(new Plane().setFromNormalAndCoplanarPoint(normal,this.pivot),new Vector3())??this.pivot.clone();
 }
 begin(ndc:Vector2,objects:Object3D[],viewportHeight=800){this.pivot.copy(this.pick(ndc,objects,viewportHeight));this.bodyPivot=this.pickedBody;}
 observedTarget(out=new Vector3()){const direction=this.camera.getWorldDirection(new Vector3()),depth=this.pivot.clone().sub(this.camera.position).dot(direction);return out.copy(this.camera.position).addScaledVector(direction,depth);}
 rotate(pitch:number,yaw:number,roll=0){const axis=new Vector3(pitch,yaw,roll),angle=axis.length();if(angle===0)return;const local=new Quaternion().setFromAxisAngle(axis.divideScalar(angle),angle);const world=this.camera.quaternion.clone().multiply(local).multiply(this.camera.quaternion.clone().invert());this.camera.position.sub(this.pivot).applyQuaternion(world).add(this.pivot);this.camera.quaternion.multiply(local).normalize();this.camera.updateMatrixWorld();}
 basis(){return {right:new Vector3(1,0,0).applyQuaternion(this.camera.quaternion),up:new Vector3(0,1,0).applyQuaternion(this.camera.quaternion)};}
 translate(delta:Vector3,movePivot=true){this.camera.position.add(delta);if(movePivot)this.pivot.add(delta);}
}

// Lock acquisition across an entire contact session; 2→1→2 does not repick.
export class TouchPivotLock {private locked=false;rotating=false;get active(){return this.locked;}update(contacts:readonly {x:number;y:number}[],acquire:(x:number,y:number)=>void){this.rotating=contacts.length>=2;if(!contacts.length){this.locked=false;return;}if(this.rotating&&!this.locked){this.locked=true;acquire((contacts[0].x+contacts[1].x)/2,(contacts[0].y+contacts[1].y)/2);}}
}

// Pointer angles use screen Y-down: positive local camera roll gives clockwise scene motion.
export const screenTwistRadians=(degrees:number)=>degrees*Math.PI/180;
