import {objectSeed} from './catalog.ts';
export type CosmicEnvironment='cluster'|'filament'|'field';
type Vec=[number,number,number];
const random=(id:string)=>objectSeed(id)/4294967296;
// Uniform volume sampling, with independent deterministic angular coordinates.
function sphere(id:string,radius:number):Vec{
 const z=2*random(id+'/z')-1,phi=2*Math.PI*random(id+'/phi');
 const d=radius*Math.cbrt(random(id+'/radius')),s=Math.sqrt(1-z*z);
 return [d*s*Math.cos(phi),d*s*Math.sin(phi),d*z];
}
export function cosmicNodes(seed:number):Vec[]{
 return Array.from({length:32},(_,i)=>sphere(seed+'/node/'+i,8.5));
}
export function cosmicStructure(seed:number,index:number){
 const id=seed+'/structure/'+index;
 const r=(k:string)=>random(id+'/'+k);
 const nodes=cosmicNodes(seed);
 const node=Math.floor(r('node')*nodes.length);
 const environment:CosmicEnvironment=index===0?'field':r('kind')<.25?'cluster':r('kind')<.5?'filament':'field';
 let coordinates:Vec;
 if(index===0)coordinates=[0,0,0];
 else if(environment==='cluster'){
 const offset=sphere(id+'/cluster',1.25);
 coordinates=nodes[node].map((v,j)=>v+offset[j]) as Vec;
 }else if(environment==='filament'){
 const other=(node+1+Math.floor(r('other')*(nodes.length-1)))%nodes.length;
 const t=.1+.8*r('t'),offset=sphere(id+'/offset',1.1);
 coordinates=nodes[node].map((v,j)=>v*(1-t)+nodes[other][j]*t+offset[j]) as Vec;
 }else coordinates=sphere(id+'/field',10);
 return {environment,supercluster:environment==='cluster'?Math.floor(node/4):null,cluster:environment==='cluster'?node:null,coordinatesMLY:coordinates};
}
