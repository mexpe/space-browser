export type Contact={x:number;y:number};
export function gestureDelta(before:Contact[],after:Contact[]){
 const zero={panX:0,panY:0,ratio:1,yaw:0,tilt:0,x:0,y:0};if(before.length!==after.length||!after.length)return zero;
 if(after.length===1)return {...zero,panX:after[0].x-before[0].x,panY:after[0].y-before[0].y};
 const [a,b]=before,[c,d]=after,old=Math.hypot(b.x-a.x,b.y-a.y),distance=Math.hypot(d.x-c.x,d.y-c.y);
 const angle=Math.atan2(d.y-c.y,d.x-c.x)-Math.atan2(b.y-a.y,b.x-a.x),yaw=Math.atan2(Math.sin(angle),Math.cos(angle))*180/Math.PI;
 const dy1=c.y-a.y,dy2=d.y-b.y,parallel=dy1*dy2>0&&Math.abs(dy1-dy2)<Math.max(3,Math.abs(dy1+dy2)*.35);
 return {...zero,ratio:old>10&&Math.abs(distance-old)>2?distance/old:1,yaw:Math.abs(yaw)>1?yaw:0,tilt:parallel&&Math.abs((dy1+dy2)/2)>3?(dy1+dy2)/2*.2:0,x:(c.x+d.x)/2,y:(c.y+d.y)/2};
}
export function installTouch(canvas:HTMLCanvasElement,apply:(delta:ReturnType<typeof gestureDelta>)=>void,schedule:(callback:()=>void)=>void=callback=>{if(typeof requestAnimationFrame==='function')requestAnimationFrame(callback);else callback();},begin:(contacts:Contact[])=>void=()=>{}){
 const points=new Map<number,Contact>();let baseline:Contact[]=[],tiltBaseline:Contact[]=[];
 const snapshot=()=>Array.from(points.values()).slice(0,2).map(p=>({...p}));
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch')return;e.preventDefault();epoch++;pending=false;points.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);baseline=snapshot();tiltBaseline=snapshot();begin(baseline);});
 let pending=false,epoch=0;
 function flush(){const next=snapshot(),delta=gestureDelta(baseline,next);if(next.length===2){const dy=(next[0].y+next[1].y-tiltBaseline[0].y-tiltBaseline[1].y)/2;delta.tilt=Math.abs(dy)>3?dy*.2:0;if(delta.tilt!==0)tiltBaseline=next.map(p=>({...p}));}if(Math.hypot(delta.panX,delta.panY)>2||delta.ratio!==1||delta.yaw!==0||delta.tilt!==0){apply(delta);baseline=next;}}
 canvas.addEventListener('pointermove',e=>{if(e.pointerType!=='touch'||!points.has(e.pointerId))return;e.preventDefault();points.set(e.pointerId,{x:e.clientX,y:e.clientY});if(points.size===1){flush();return;}if(!pending){pending=true;const generation=epoch;schedule(()=>{if(generation!==epoch)return;pending=false;flush();});}});

 const end=(e:PointerEvent)=>{if(!points.delete(e.pointerId))return;epoch++;pending=false;baseline=snapshot();tiltBaseline=snapshot();begin(baseline);if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);};
 canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);canvas.addEventListener('lostpointercapture',end);
 return ()=>{epoch++;pending=false;for(const id of points.keys())if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);points.clear();baseline=[];tiltBaseline=[];begin([]);};
}
// Convert screen-space gesture to orbit target input (mouse mapping is separate).
export function touchCameraDelta(gesture:ReturnType<typeof gestureDelta>){return {panX:-gesture.panX,panY:-gesture.panY,yaw:gesture.yaw};}
