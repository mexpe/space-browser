// Exact metre anchors with local fractional offsets; never flatten absolute positions to Number.
export type Axis3<T> = readonly [T,T,T];
export type Position = { metres: Axis3<bigint>; offset: Axis3<number> };
export const ZERO: Position = {metres:[0n,0n,0n],offset:[0,0,0]};
export const AU = 149597870700n;
export const LIGHT_YEAR = 9460730472580800n;
export function position(metres: Axis3<bigint>, offset: Axis3<number> = [0,0,0]): Position {
 const axes = offset.map((v,i)=>{
  if (!Number.isFinite(v) || !Number.isSafeInteger(Math.floor(v))) throw new RangeError('Invalid local offset');
  const whole = Math.floor(v);
  return {m:metres[i]+BigInt(whole), f:v-whole};
 });
 return {metres:[axes[0].m,axes[1].m,axes[2].m],offset:[axes[0].f,axes[1].f,axes[2].f]};
}
export function add(a:Position,b:Position):Position {
 return position([a.metres[0]+b.metres[0],a.metres[1]+b.metres[1],a.metres[2]+b.metres[2]],
 [a.offset[0]+b.offset[0],a.offset[1]+b.offset[1],a.offset[2]+b.offset[2]]);
}
export function subtract(a:Position,b:Position):Position {
 return position([a.metres[0]-b.metres[0],a.metres[1]-b.metres[1],a.metres[2]-b.metres[2]],
 [a.offset[0]-b.offset[0],a.offset[1]-b.offset[1],a.offset[2]-b.offset[2]]);
}
export interface Frame { id:string; parent:Frame|null; origin:Position }
export function absolute(frame:Frame,local:Position=ZERO):Position {
 const seen=new Set<Frame>();
 let result=local;
 for(let f:Frame|null=frame;f;f=f.parent){
  if(seen.has(f)) throw new Error('Cyclic astronomical frame');
  seen.add(f);result=add(result,f.origin);
 }
 return result;
}
export function relative(a:Frame,local:Position,b:Frame):Position {
 return subtract(absolute(a,local),absolute(b));
}
// Conversion only after subtracting the observer; caller chooses the render scale.
export function renderVector(delta:Position,metresPerUnit:number):Axis3<number> {
 if(!Number.isFinite(metresPerUnit)||metresPerUnit<=0) throw new RangeError('Invalid render scale');
 const axis=(i:number)=>{const v=Number(delta.metres[i])/metresPerUnit+delta.offset[i]/metresPerUnit;
 if(!Number.isFinite(v))throw new RangeError('Render coordinate overflow');return v;};
 return [axis(0),axis(1),axis(2)];
}
