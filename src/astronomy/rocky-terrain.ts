export function rockyTerrain(seed:number,desert=false){
 let state=seed>>>0;
 const random=()=>{state=(state+0x6d2b79f5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
 const waves=Array.from({length:12},(_,i)=>({x:random()*2-1,y:random()*2-1,z:random()*2-1,phase:random()*Math.PI*2,f:3*1.48**i,a:.65**i}));
 const craters=Array.from({length:40},()=>{const z=random()*2-1,a=random()*Math.PI*2,s=Math.sqrt(1-z*z);return {x:s*Math.cos(a),y:s*Math.sin(a),z,r:.045+.23*random()**2,depth:.003+.012*random()};});
 const small=Array.from({length:160},()=>{const z=random()*2-1,a=random()*Math.PI*2,s=Math.sqrt(1-z*z),r=.012+.065*random()**2;return {x:s*Math.cos(a),y:s*Math.sin(a),z,r,depth:r*.055};});
 const all=[...craters,...small].map(c=>({...c,limit:1.4*c.r}));
 const phase=random()*Math.PI*2;
 return (x:number,y:number,z:number)=>{
  let noise=0,weight=0;
  for(const w of waves){noise+=Math.sin((x*w.x+y*w.y+z*w.z)*w.f+w.phase)*w.a;weight+=w.a;}
  noise/=weight;
  let height=.018*noise;
  const ridge=Math.sin(19*x+13*y+7*z+2*Math.sin(9*z-5*y)+phase);
  height+=.008*(1-Math.abs(ridge))**3-.002;
  height+=.0025*Math.sin(73*x+31*y-49*z+phase)*Math.sin(39*z+27*y);
  if(desert)height+=.0018*Math.sin(91*x+173*y+57*z+4*Math.sin(14*z+phase));
  for(const c of all){
   const dot=x*c.x+y*c.y+z*c.z;
   if(dot<1-c.limit*c.limit/2)continue;
   const d=Math.sqrt(Math.max(0,2-2*dot))/c.r;
   height+=c.depth*(-Math.max(0,1-d*d)+.55*Math.exp(-((d-1)**2)/.018));
  }
  // Seeded continuous fine relief, independent of mesh LOD.
  for(let i=0;i<5;i++){
   const f=180*2**i,a=.00065*.48**i;
   const p=Math.sin(f*(x+.37*y-.21*z)+phase+i*2.1);
   const q=Math.sin(f*(z-.42*x+.19*y)-phase);
   height+=a*(desert?Math.sin(f*(.23*x+y+.47*z)+2*p+phase):p*q);
  }
  return {height:Math.max(-.035,Math.min(.035,height)),mineral:Math.max(0,Math.min(1,.5+.5*noise))};
 };
}
