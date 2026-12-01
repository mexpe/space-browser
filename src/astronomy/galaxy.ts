import {stellarPhysics} from './stellar-physics.ts';
import {Catalog,objectSeed,type AstronomicalObject} from './catalog.ts';
import {LIGHT_YEAR,ZERO,position,subtract} from './coordinates.ts';
export const REGION_COUNT=512;
export const SYSTEMS_PER_REGION=128;
export const GALAXY_RADIUS_LY=50000;
function random(seed:number){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),1|s);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};}
function ly(v:number){return BigInt(Math.round(v*1000000))*LIGHT_YEAR/1000000n;}
function index(i:number,max:number){if(!Number.isInteger(i)||i<0||i>=max)throw new RangeError('Invalid astronomical index');}
function ensure(c:Catalog,kind:'galaxy'|'region'|'system'|'star',parent:string,key:string,origin:ReturnType<typeof position>,radius:bigint):AstronomicalObject{
 const id=parent+'/'+kind+'/'+key;
 const existing=c.children(parent).find(o=>o.id===id);
 return existing??c.add(kind,parent,key,origin,radius);
}
export type GalaxyMorphology='spiral'|'barred'|'elliptical'|'lenticular'|'irregular';
export function generateGalaxy(c:Catalog,morphology:GalaxyMorphology='spiral',destination?:{index:number;origin:ReturnType<typeof position>;radiusLY:number}){
 if(destination&&destination.index!==0)return ensure(c,'galaxy',c.root.id,String(destination.index),destination.origin,BigInt(destination.radiusLY)*LIGHT_YEAR);
 return ensure(c,'galaxy',c.root.id,morphology==='spiral'?'0':morphology,ZERO,BigInt(GALAXY_RADIUS_LY)*LIGHT_YEAR);
}
// Regions are radial/angular strata, not physical star clusters.
const TAU=Math.PI*2;
const RINGS=16, SLICES=32;
function spiral(radius:number){return 2.6*Math.log(Math.max(radius,2500)/4500);}
export function regionPosition(galaxyId:string,i:number){
 index(i,REGION_COUNT);
 const ring=Math.floor(i/SLICES),slice=i%SLICES;
 const radius=48000*Math.sqrt((ring+.5)/RINGS);
 const theta=TAU*(slice+.5)/SLICES+spiral(radius)+(objectSeed(galaxyId)/4294967296)*TAU;
 return position([ly(radius*Math.cos(theta)),0n,ly(radius*Math.sin(theta))]);
}
export function generateRegion(c:Catalog,i:number,morphology:GalaxyMorphology='spiral',destination?:Parameters<typeof generateGalaxy>[2]){
 const g=generateGalaxy(c,morphology,destination);
 return ensure(c,'region',g.id,String(i),scaleGalaxyPosition(regionPosition(g.id,i),destination?.radiusLY),16000n*LIGHT_YEAR);
}
export function scaleGalaxyPosition(p:ReturnType<typeof position>,radiusLY=50000){return position([p.metres[0]*BigInt(radiusLY)/50000n,p.metres[1]*BigInt(radiusLY)/50000n,p.metres[2]*BigInt(radiusLY)/50000n]);}
export function systemPosition(regionId:string,i:number,shape?:GalaxyMorphology){
 index(i,SYSTEMS_PER_REGION);
 const split=regionId.lastIndexOf('/region/');
 const galaxyId=regionId.slice(0,split),region=Number(regionId.slice(split+8));
 index(region,REGION_COUNT);
 const r=random(objectSeed(regionId+'/system/'+i));
 const ring=Math.floor(region/SLICES),slice=region%SLICES;
 const phase=objectSeed(galaxyId)/4294967296*TAU;
 // Stratified sampling with a continuous spiral density field.
 let radius=0,theta=0;
 for(let attempt=0;attempt<64;attempt++){
  radius=48000*Math.sqrt((ring+r())/RINGS);
  const a=TAU*(slice+r())/SLICES;
  theta=a+spiral(radius)+phase;
  const arm=Math.cos(4*a+.45*Math.sin(radius/3800)+.25*Math.sin(theta*3));
  const density=.12+.88*Math.pow((1+arm)/2,3);
  if(r()<density)break;
 }
 // Equal counts per stratum would flatten the density field. Move most
 // disk samples toward the nearest arm, retaining a diffuse interarm population.
 if(r()<.76){
  const a=theta-spiral(radius)-phase;
  const nearest=Math.round(a/(TAU/4))*(TAU/4);
  theta=nearest+spiral(radius)+phase+.12*Math.sin(radius/3800)+.07*Math.sin(a*3)+(r()+r()+r()-1.5)*.42;
 }
 let height=(r()+r()+r()-1.5)*(450+radius*.018);
 const component=r();
 if(component<.12){
  radius=6500*Math.pow(r(),1.7);theta=TAU*r();
  height=(r()+r()+r()-1.5)*3500;
 }else if(component<.15){
  radius=45000*Math.cbrt(r());theta=TAU*r();
  height=(r()*2-1)*Math.sqrt(48000**2-radius**2)*.55;
 }
 const morphology=shape??galaxyId.slice(galaxyId.lastIndexOf('/')+1);
 if(morphology==='elliptical'){
  radius=46000*Math.pow(r(),1.7);theta=TAU*r();
  const latitude=2*r()-1;
  height=radius*latitude*.65;
  radius*=Math.sqrt(1-latitude*latitude);
  const absolute=position([ly(radius*Math.cos(theta)),ly(height),ly(.75*radius*Math.sin(theta))]);
  return subtract(absolute,regionPosition(galaxyId,region));
 }else if(morphology==='lenticular'){
  radius=46000*Math.pow(r(),1.15);theta=TAU*r();
  height=(r()+r()+r()-1.5)*(700+5000*Math.exp(-radius/6000));
 }else if(morphology==='barred'){
  if(r()<.24){const x=(r()*2-1)*15000,z=(r()+r()+r()-1.5)*2300;radius=Math.hypot(x,z);theta=Math.atan2(z,x)+phase;height=(r()+r()-1)*1200;}
  else{const a=theta-spiral(radius)-phase;theta=Math.round(a/Math.PI)*Math.PI+phase+2.6*Math.log(Math.max(radius,15000)/15000)+(r()+r()+r()-1.5)*.6;}
 }else if(morphology==='irregular'){
  const k=Math.floor(r()*5),a=k*TAU/5+.4*Math.sin(k*8),d=8000+5000*Math.sin(k*3);
  const spread=18000*Math.sqrt(r()),angle=TAU*r();
  const x=d*Math.cos(a)+spread*Math.cos(angle),z=d*Math.sin(a)+spread*Math.sin(angle);
  radius=Math.hypot(x,z);theta=Math.atan2(z,x);height=(r()+r()+r()-1.5)*7000;
 }
 const absolute=position([ly(radius*Math.cos(theta)),ly(height),ly(radius*Math.sin(theta))]);
 return subtract(absolute,regionPosition(galaxyId,region));
}
export function generateSystem(c:Catalog,regionIndex:number,systemIndex:number,morphology:GalaxyMorphology='spiral',destination?:Parameters<typeof generateGalaxy>[2]){
 index(systemIndex,SYSTEMS_PER_REGION);
 const region=generateRegion(c,regionIndex,morphology,destination);
 const system=ensure(c,'system',region.id,String(systemIndex),scaleGalaxyPosition(systemPosition(region.id,systemIndex,morphology),destination?.radiusLY),15000000000000n);
 const physics=stellarPhysics(system.id);
 const star=ensure(c,'star',system.id,'0',ZERO,BigInt(Math.round(physics.radiusMetres)));
 return {region,system,star,physics};
}
