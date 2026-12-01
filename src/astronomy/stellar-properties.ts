import {objectSeed} from './catalog.ts';
export function stellarProperties(systemId:string){
 const u=objectSeed(systemId+'/temperature')/4294967296;
 const v=objectSeed(systemId+'/luminosity')/4294967296;
 const temperature=2800+22000*Math.pow(u,5);
 const luminosity=Math.pow(temperature/5772,4)*(.5+v);
 // Approximate blackbody chromaticity for display, not a spectral simulation.
 const t=temperature/100;
 const clamp=(x:number)=>Math.max(0,Math.min(255,x))/255;
 const rgb:[number,number,number]=[
 clamp(t<=66?255:329.698727446*Math.pow(t-60,-.1332047592)),
 clamp(t<=66?99.4708025861*Math.log(t)-161.1195681661:288.1221695283*Math.pow(t-60,-.0755148492)),
 clamp(t>=66?255:t<=19?0:138.5177312231*Math.log(t-10)-305.0447927307)
 ];
 return {temperature,luminosity,rgb};
}
