import {Catalog,objectSeed,type AstronomicalObject} from './catalog.ts';
import {LIGHT_YEAR,ZERO,position} from './coordinates.ts';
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
export function generateGalaxy(c:Catalog){
 return ensure(c,'galaxy',c.root.id,'0',ZERO,BigInt(GALAXY_RADIUS_LY)*LIGHT_YEAR);
}
export function regionPosition(galaxyId:string,i:number){
 index(i,REGION_COUNT);
 const r=random(objectSeed(galaxyId+'/region/'+i));
 const core=i<64;
 const radius=core?4500*Math.sqrt(r()):4500+43000*Math.sqrt(r());
 const arm=i%4;
 const theta=core?r()*Math.PI*2:arm*Math.PI/2+2.6*Math.log(radius/4500)+(r()-.5)*.48;
 const height=(r()+r()+r()-1.5)*(core?4000:1100);
 return position([ly(radius*Math.cos(theta)),ly(height),ly(radius*Math.sin(theta))]);
}
export function generateRegion(c:Catalog,i:number){
 const g=generateGalaxy(c);
 return ensure(c,'region',g.id,String(i),regionPosition(g.id,i),1500n*LIGHT_YEAR);
}
export function systemPosition(regionId:string,i:number){
 index(i,SYSTEMS_PER_REGION);
 const r=random(objectSeed(regionId+'/system/'+i));
 const radius=1400*Math.cbrt(r()), z=2*r()-1, theta=2*Math.PI*r(), plane=Math.sqrt(1-z*z);
 return position([ly(radius*plane*Math.cos(theta)),ly(radius*z*.35),ly(radius*plane*Math.sin(theta))]);
}
export function generateSystem(c:Catalog,regionIndex:number,systemIndex:number){
 index(systemIndex,SYSTEMS_PER_REGION);
 const region=generateRegion(c,regionIndex);
 const system=ensure(c,'system',region.id,String(systemIndex),systemPosition(region.id,systemIndex),15000000000000n);
 const r=random(system.seed);
 const star=ensure(c,'star',system.id,'0',ZERO,BigInt(Math.round(250000000+r()*1100000000)));
 return {region,system,star};
}
