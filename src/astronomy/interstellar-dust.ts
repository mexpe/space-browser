import {objectSeed} from './catalog.ts';
const TAU=2*Math.PI;
export function dustDensity(galaxyId:string,x:number,y:number,z:number):number{
 const r=Math.hypot(x,z),theta=Math.atan2(z,x);
 const phase=objectSeed(galaxyId)/4294967296*TAU;
 const a=theta-2.6*Math.log(Math.max(r,2500)/4500)-phase;
 const warp=.12*Math.sin(r/3800)+.07*Math.sin(a*3);
 const lane=4*(a-warp-.13-.055*Math.sin(r/1700+theta*5));
 const ridge=Math.pow((1+Math.cos(lane))/2,12);
 const filaments=.25+.75*Math.pow(.5+.5*Math.sin(x/1100+Math.sin(z/1600)*2+Math.cos(y/230)),2);
 const vertical=Math.exp(-Math.abs(y)/420);
 const envelope=(1-Math.exp(-r/3500))*Math.exp(-Math.pow(r/46000,4));
 return ridge*filaments*vertical*envelope;
}
// Local extinction proxy, not a camera-dependent optical-depth integral.
export function dustTransmission(density:number):number{
 return Math.exp(-3.8*Math.max(0,Math.min(1,density)));
}
