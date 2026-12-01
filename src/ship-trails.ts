import type {Fleet} from './universe-traffic.ts';
import type {Point} from './organic-geography.ts';
import {STEP} from './space.ts';
const profiles={Eco:{samples:8,ships:700},Balanced:{samples:16,ships:2700},Ultra:{samples:32,ships:6400}};
export const trailProfile=(profile:string)=>profile==='Eco'?profiles.Eco:profile==='Balanced'?profiles.Balanced:profiles.Ultra;
export const trailFade=(age:number,duration:number)=>Math.max(0,Math.min(1,1-age/duration));
export class TrailHistory {
 positions:Float64Array;times:Float64Array;head=0;count=0;next=0;last=0;
 capacity:number;duration:number;
 constructor(capacity:number,duration:number){this.capacity=capacity;this.duration=duration;this.positions=new Float64Array(capacity*3);this.times=new Float64Array(capacity);}
 push(t:number,x:number,y:number,z:number){const p=this.head*3;this.times[this.head]=t;this.positions[p]=x;this.positions[p+1]=y;this.positions[p+2]=z;this.head=(this.head+1)%this.capacity;this.count=Math.min(this.count+1,this.capacity);}
 record(time:number,px:number,py:number,pz:number,x:number,y:number,z:number){const interval=this.duration/(this.capacity-1);if(!this.count){this.push(time-STEP,px,py,pz);this.next=time-STEP+interval;}while(this.next<=time+1e-9){const f=Math.max(0,Math.min(1,(this.next-(time-STEP))/STEP));this.push(this.next,px+(x-px)*f,py+(y-py)*f,pz+(z-pz)*f);this.next+=interval;}this.last=time;}
 configure(capacity:number,duration:number){if(capacity===this.capacity&&duration===this.duration)return;const oldPositions=this.positions,oldTimes=this.times,oldCap=this.capacity,oldCount=this.count,oldHead=this.head;this.capacity=capacity;this.duration=duration;this.positions=new Float64Array(capacity*3);this.times=new Float64Array(capacity);this.count=0;this.head=0;let start=0;while(start+1<oldCount&&oldTimes[(oldHead-oldCount+start+1+oldCap)%oldCap]<=this.last-duration)start++;const remaining=oldCount-start,keep=Math.min(remaining,capacity);for(let i=0;i<keep;i++){const logical=start+(keep===1?remaining-1:Math.round(i*(remaining-1)/(keep-1))),slot=(oldHead-oldCount+logical+oldCap)%oldCap;this.push(oldTimes[slot],oldPositions[slot*3],oldPositions[slot*3+1],oldPositions[slot*3+2]);}this.next=this.last+duration/(capacity-1);}
}
export type SegmentWriter=(ax:number,ay:number,az:number,bx:number,by:number,bz:number,fadeA:number,fadeB:number)=>void;
export class ShipTrails {
 readonly histories=new Map<string,TrailHistory>();private activeIds=new Set<string>();enabled=true;samples=16;duration=3;limit=2700;
 clear(){this.histories.clear();this.activeIds.clear();}
 configure(enabled:boolean,samples:number,duration:number,limit:number){if(!enabled){if(this.enabled)this.clear();this.enabled=false;return;}this.enabled=true;this.samples=samples;this.duration=duration;this.limit=limit;while(this.histories.size>limit)this.histories.delete(this.histories.keys().next().value!);for(const h of this.histories.values())h.configure(samples,duration);}
 retain(fleets:Iterable<Fleet>){if(!this.enabled)return;const ids=this.activeIds;ids.clear();let count=0;for(const f of fleets)for(let i=0;i<f.population.count&&count<this.limit;i++,count++)ids.add(f.shipIds[i]);for(const id of this.histories.keys())if(!ids.has(id))this.histories.delete(id);}
 recordFleet(f:Fleet){if(!this.enabled)return;const sim=f.simulation,t=sim.ticks*STEP;for(let i=0;i<f.population.count;i++){const id=f.shipIds[i],p=i*3;let history=this.histories.get(id);if(!history){if(this.histories.size>=this.limit)continue;history=new TrailHistory(this.samples,this.duration);this.histories.set(id,history);}history.record(t,f.anchor[0]+sim.previous[p],f.anchor[1]+sim.previous[p+1],f.anchor[2]+sim.previous[p+2],f.anchor[0]+sim.current[p],f.anchor[1]+sim.current[p+1],f.anchor[2]+sim.current[p+2]);}}
 write(fleets:Iterable<Fleet>,origin:Point,emit:SegmentWriter){if(!this.enabled)return;for(const f of fleets){const sim=f.simulation,time=Math.max(0,(sim.ticks-1+sim.alpha)*STEP);for(let i=0;i<f.population.count;i++){const history=this.histories.get(f.shipIds[i]);if(!history)continue;const p=i*3;let x=f.anchor[0]-origin[0]+sim.previous[p]+(sim.current[p]-sim.previous[p])*sim.alpha,y=f.anchor[1]-origin[1]+sim.previous[p+1]+(sim.current[p+1]-sim.previous[p+1])*sim.alpha,z=f.anchor[2]-origin[2]+sim.previous[p+2]+(sim.current[p+2]-sim.previous[p+2])*sim.alpha,fade=1;
 for(let j=0;j<history.count;j++){const slot=(history.head-1-j+history.capacity)%history.capacity,t=history.times[slot];if(t>time+1e-9)continue;const q=slot*3,nx=history.positions[q]-origin[0],ny=history.positions[q+1]-origin[1],nz=history.positions[q+2]-origin[2],nextFade=trailFade(time-t,this.duration);if(Math.hypot(x-nx,y-ny,z-nz)>1e-7)emit(x,y,z,nx,ny,nz,fade,nextFade);x=nx;y=ny;z=nz;fade=nextFade;if(nextFade===0)break;
 }}}
 }
}
