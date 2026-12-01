import {position,ZERO,type Position,type Frame} from './coordinates.ts';
export type Kind='universe'|'galaxy'|'region'|'system'|'star'|'planet'|'moon'|'nebula'|'sector';
const parents:Record<Kind,readonly Kind[]>={universe:[],galaxy:['universe'],region:['galaxy'],system:['region'],star:['system'],planet:['system'],moon:['planet'],nebula:['region'],sector:['system','planet','moon','region']};
export interface AstronomicalObject {readonly id:string;readonly kind:Kind;readonly seed:number;readonly parentId:string|null;readonly origin:Position;readonly radiusMetres:bigint}
export function objectSeed(id:string):number {
 let h=2166136261;
 for(let i=0;i<id.length;i++)h=Math.imul(h^id.charCodeAt(i),16777619);
 return h>>>0;
}
export class Catalog {
 private readonly objects=new Map<string,AstronomicalObject>();
 readonly root:AstronomicalObject;
 constructor(seed:number){
  if(!Number.isSafeInteger(seed))throw new RangeError('Invalid universe seed');
  this.root=this.insert('universe',null,String(seed),ZERO,0n);
 }
 private insert(kind:Kind,parentId:string|null,key:string,origin:Position,radiusMetres:bigint):AstronomicalObject{
  if(!/^[a-zA-Z0-9_-]+$/.test(key)||radiusMetres<0n)throw new RangeError('Invalid astronomical object');
  const id=parentId===null?kind+'/'+key:parentId+'/'+kind+'/'+key;
  if(this.objects.has(id))throw new Error('Duplicate object: '+id);
  const p=position(origin.metres,origin.offset);
  Object.freeze(p.metres);Object.freeze(p.offset);Object.freeze(p);
  const object=Object.freeze({id,kind,seed:objectSeed(id),parentId,origin:p,radiusMetres});
  this.objects.set(id,object);return object;
 }
 add(kind:Exclude<Kind,'universe'>,parentId:string,key:string,origin:Position,radiusMetres:bigint):AstronomicalObject{
  const parent=this.get(parentId);
  if(!parents[kind].includes(parent.kind))throw new Error('Invalid astronomical parent');
  return this.insert(kind,parentId,key,origin,radiusMetres);
 }
 get(id:string):AstronomicalObject{
  const object=this.objects.get(id);
  if(!object)throw new Error('Unknown object: '+id);
  return object;
 }
 children(id:string):AstronomicalObject[]{
  this.get(id);
  return [...this.objects.values()].filter(o=>o.parentId===id).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 }
 frame(id:string):Frame{
  const object=this.get(id);
  return {id,origin:object.origin,parent:object.parentId===null?null:this.frame(object.parentId)};
 }
}
