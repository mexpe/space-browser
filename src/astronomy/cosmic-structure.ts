import {objectSeed} from './catalog.ts';
export type CosmicEnvironment='cluster'|'filament'|'field';
type Vec=[number,number,number];
const random=(id:string)=>objectSeed(id)/4294967296;
export function cosmicNodes(seed:number):Vec[]{
 return Array.from({length:32},(_,i)=>{
 const s=Math.floor(i/4),k=i%4;
 const center=[s%2?24:-24,s&2?24:-24,s&4?24:-24];
 return center.map((v,j)=>v+8*(random(seed+'/node/'+s+'/'+k+'/'+j)*2-1)) as Vec;
 });
}
export function cosmicStructure(seed:number,index:number){
 const id=seed+'/structure/'+index;
 const r=(k:string)=>random(id+'/'+k);
 const nodes=cosmicNodes(seed);
 const node=Math.floor(r('node')*nodes.length);
 const environment:CosmicEnvironment=index===0?'field':r('kind')<.6?'cluster':r('kind')<.94?'filament':'field';
 let coordinates:Vec;
 if(index===0)coordinates=[0,0,0];
 else if(environment==='cluster')coordinates=nodes[node].map((v,j)=>v+2.5*(r('a'+j)+r('b'+j)-1)) as Vec;
 else if(environment==='filament'){
 const other=(node+1+Math.floor(r('other')*(nodes.length-1)))%nodes.length;
 const t=.1+.8*r('t');
 coordinates=nodes[node].map((v,j)=>v*(1-t)+nodes[other][j]*t+1.5*(r('offset'+j)*2-1)) as Vec;
 }else coordinates=[0,1,2].map(j=>80*r('field'+j)-40) as Vec;
 return {environment,supercluster:environment==='cluster'?Math.floor(node/4):null,cluster:environment==='cluster'?node:null,coordinatesMLY:coordinates};
}
