export function rockyTerrain(seed:number){
 let state=seed>>>0;
 const random=()=>{state=(state+0x6d2b79f5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
 const waves=Array.from({length:12},(_,i)=>({x:random()*2-1,y:random()*2-1,z:random()*2-1,phase:random()*Math.PI*2,f:3*1.48**i,a:.65**i}));
 const craters=Array.from({length:40},()=>{const z=random()*2-1,a=random()*Math.PI*2,s=Math.sqrt(1-z*z);return {x:s*Math.cos(a),y:s*Math.sin(a),z,r:.045+.23*random()**2,depth:.003+.012*random()};});
 return (x:number,y:number,z:number)=>{
  let noise=0,weight=0;
  for(const w of waves){noise+=Math.sin((x*w.x+y*w.y+z*w.z)*w.f+w.phase)*w.a;weight+=w.a;}
  noise/=weight;
  let height=.018*noise;
  for(const c of craters){const d=Math.sqrt(Math.max(0,2-2*(x*c.x+y*c.y+z*c.z)))/c.r;if(d<1.4)height+=c.depth*(-Math.max(0,1-d*d)+.35*Math.exp(-((d-1)**2)/.025));}
  return {height:Math.max(-.035,Math.min(.035,height)),mineral:Math.max(0,Math.min(1,.5+.5*noise))};
 };
}
