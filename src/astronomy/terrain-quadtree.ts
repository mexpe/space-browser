import {BufferGeometry,Float32BufferAttribute,Vector3} from 'three';
type Tile={axis:Vector3;u:Vector3;v:Vector3;x:number;y:number;size:number;depth:number};
const axes=[new Vector3(1,0,0),new Vector3(-1,0,0),new Vector3(0,1,0),new Vector3(0,-1,0),new Vector3(0,0,1),new Vector3(0,0,-1)];
export function quadtreeTerrain(radius:number,focus:Vector3,maxDepth=3){
 const depth=Math.max(0,Math.min(7,Math.floor(maxDepth))),n=16,leaves:Tile[]=[];
 function visit(t:Tile){
  const center=t.axis.clone().addScaledVector(t.u,t.x+t.size/2).addScaledVector(t.v,t.y+t.size/2).normalize();
  if(t.depth<depth&&center.dot(focus)>Math.cos(Math.min(1.4,t.size*1.05))){
   const size=t.size/2;
   for(let j=0;j<2;j++)for(let i=0;i<2;i++)visit({...t,x:t.x+i*size,y:t.y+j*size,size,depth:t.depth+1});
  }else leaves.push(t);
 }
 for(const axis of axes){
  const u=new Vector3().crossVectors(Math.abs(axis.y)>.5?new Vector3(0,0,1):new Vector3(0,1,0),axis).normalize();
  visit({axis,u,v:new Vector3().crossVectors(axis,u),x:-1,y:-1,size:2,depth:0});
 }
 const positions:number[]=[],indices:number[]=[],edges:{index:number;a:number;b:number;t:number}[]=[];
 const lines=new Map<string,{start:number;end:number;step:number;ids:number[]}[]>();
 const cube=(t:Tile,i:number,j:number)=>t.axis.clone().addScaledVector(t.u,t.x+t.size*i/n).addScaledVector(t.v,t.y+t.size*j/n);
 for(const t of leaves){
  const start=positions.length/3;
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const p=cube(t,i,j).normalize().multiplyScalar(radius);positions.push(p.x,p.y,p.z);}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=start+j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;indices.push(a,b,d,a,d,c);}
  for(let side=0;side<4;side++){
   const vertical=side<2,k=side%2*n;
   const a=cube(t,vertical?k:0,vertical?0:k).toArray(),b=cube(t,vertical?k:n,vertical?n:k).toArray();
   const dim=a.findIndex((x,i)=>x!==b[i]);
   const key=dim+':'+a.filter((_,i)=>i!==dim).join(',');
   const ids=Array.from({length:n+1},(_,i)=>start+(vertical?i*(n+1)+k:k*(n+1)+i));
   if(a[dim]>b[dim])ids.reverse();
   const list=lines.get(key)??[];list.push({start:Math.min(a[dim],b[dim]),end:Math.max(a[dim],b[dim]),step:t.size/n,ids});lines.set(key,list);
  }
 }
 for(const list of lines.values())for(const fine of list)for(let i=0;i<=n;i++){
  const x=fine.start+i*fine.step;
  const coarse=list.filter(e=>e.step>fine.step&&x>e.start&&x<e.end).sort((a,b)=>b.step-a.step)[0];
  if(!coarse)continue;
  const k=(x-coarse.start)/coarse.step,lo=Math.floor(k);
  if(k!==lo)edges.push({index:fine.ids[i],a:coarse.ids[lo],b:coarse.ids[lo+1],t:k-lo});
 }
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(positions,3));g.setIndex(indices);g.userData.terrainEdges=edges;g.userData.tileCount=leaves.length;return g;
}
