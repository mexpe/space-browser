import {position,add,subtract,renderVector,ZERO,type Position,type Axis3} from './coordinates.ts';
// Physical camera state is independent of the current render scale.
export const MIN_DISTANCE_METRES=1;
export const MAX_DISTANCE_METRES=1e24;
export function zoomDistance(distance:number,logDelta:number){
 if(!Number.isFinite(distance)||distance<=0||!Number.isFinite(logDelta))throw new RangeError('Invalid zoom');
 return Math.exp(Math.max(Math.log(MIN_DISTANCE_METRES),Math.min(Math.log(MAX_DISTANCE_METRES),Math.log(distance)+logDelta)));
}
export function displacement(direction:Axis3<number>,distance:number):Position{
 if(!Number.isFinite(distance)||!direction.every(Number.isFinite))throw new RangeError('Invalid displacement');
 const v=direction.map(x=>x*distance);
 if(!v.every(Number.isFinite))throw new RangeError('Invalid displacement');
 const whole=v.map(x=>BigInt(Math.trunc(x)));
 return position([whole[0],whole[1],whole[2]],[v[0]-Math.trunc(v[0]),v[1]-Math.trunc(v[1]),v[2]-Math.trunc(v[2])]);
}
export class MultiscaleCamera {
 public pivot:Position;
 public direction:Axis3<number>;
 public distanceMetres:number;
 constructor(pivot:Position=ZERO,direction:Axis3<number>=[0,0,1],distanceMetres=1e21){
  this.pivot=pivot;this.direction=direction;
  this.setDirection(direction);this.distanceMetres=zoomDistance(distanceMetres,0);
 }
 setDirection(direction:Axis3<number>){
  const n=Math.hypot(...direction);if(!Number.isFinite(n)||n===0)throw new RangeError('Invalid camera direction');
  this.direction=[direction[0]/n,direction[1]/n,direction[2]/n];
 }
 zoom(logDelta:number){this.distanceMetres=zoomDistance(this.distanceMetres,logDelta);}
 get observer(){return add(this.pivot,displacement(this.direction,this.distanceMetres));}
 pan(delta:Position){this.pivot=add(this.pivot,delta);}
 project(point:Position,metresPerUnit:number){return renderVector(subtract(point,this.observer),metresPerUnit);}
}
