import {objectSeed} from './catalog.ts';
export const SOLAR_RADIUS_METRES=695700000;
export const SOLAR_MASS_KG=1.98847e30;
export const SOLAR_LUMINOSITY_W=3.828e26;
export const AU_METRES=149597870700;
export function stellarPhysics(id:string){
 const u=objectSeed(id+'/temperature')/4294967296;
 const massSolar=.1+12*Math.pow(u,5);
 const radiusSolar=Math.pow(massSolar,massSolar<1?.8:.57);
 const luminositySolar=massSolar<.43?.23*Math.pow(massSolar,2.3):massSolar<2?Math.pow(massSolar,4):1.5*Math.pow(massSolar,3.5);
 const temperature=5772*Math.pow(luminositySolar/(radiusSolar*radiusSolar),.25);
 const spectralClass=temperature>=30000?'O':temperature>=10000?'B':temperature>=7500?'A':temperature>=6000?'F':temperature>=5200?'G':temperature>=3700?'K':'M';
 return {massSolar,radiusSolar,luminositySolar,temperature,spectralClass,
 massKg:massSolar*SOLAR_MASS_KG,radiusMetres:radiusSolar*SOLAR_RADIUS_METRES,luminosityWatts:luminositySolar*SOLAR_LUMINOSITY_W,
 lifetimeGyr:10*massSolar/luminositySolar,
 habitableInnerAU:Math.sqrt(luminositySolar/1.1),habitableOuterAU:Math.sqrt(luminositySolar/.35)};
}
