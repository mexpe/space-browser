import {ZERO,subtract,renderVector,type Position} from './coordinates.ts';
// Rebase only the render frame; physical positions are never mutated.
export class FloatingOrigin {
 private anchor:Position=ZERO;
 private scale=1;
 private revision=0;
 get origin(){return this.anchor;}
 get metresPerUnit(){return this.scale;}
 get generation(){return this.revision;}
 update(observer:Position,metresPerUnit:number,threshold=1024){
  if(!Number.isFinite(metresPerUnit)||metresPerUnit<=0||!Number.isFinite(threshold)||threshold<=0)throw new RangeError('Invalid render frame');
  const changed=metresPerUnit!==this.scale||Math.hypot(...renderVector(subtract(observer,this.anchor),metresPerUnit))>=threshold;
  if(changed){this.anchor=observer;this.scale=metresPerUnit;this.revision++;}
  return changed;
 }
 project(point:Position){return renderVector(subtract(point,this.anchor),this.scale);}
 relativeToObserver(point:Position,observer:Position){return renderVector(subtract(point,observer),this.scale);}
}
