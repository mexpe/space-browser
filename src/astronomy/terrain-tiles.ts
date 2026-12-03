import {BufferGeometry,Float32BufferAttribute,Vector3} from 'three';
const axes=[new Vector3(1,0,0),new Vector3(-1,0,0),new Vector3(0,1,0),new Vector3(0,-1,0),new Vector3(0,0,1),new Vector3(0,0,-1)];
// Each face has a coarse boundary and independently selectable interior resolution.
export function terrainTiles(radius:number,focus:Vector3,coarse=32,fine=128){
 const positions:number[]=[],indices:number[]=[],edges:{index:number;a:number;b:number;t:number}[]=[];
 for(const axis of axes){
  const u=new Vector3().crossVectors(Math.abs(axis.y)>.5?new Vector3(0,0,1):new Vector3(0,1,0),axis).normalize();
  const v=new Vector3().crossVectors(axis,u);
  const n=axis.dot(focus)>.45?fine:coarse;
  const start=positions.length/3;
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){
   const p=axis.clone().addScaledVector(u,2*i/n-1).addScaledVector(v,2*j/n-1).normalize().multiplyScalar(radius);
   positions.push(p.x,p.y,p.z);
   if(n>coarse&&(i===0||i===n||j===0||j===n)){
    const k=i===0||i===n?j:i,step=n/coarse,lo=Math.floor(k/step)*step,hi=Math.min(n,lo+step);
    if(k!==lo&&hi>lo){const vertical=i===0||i===n;edges.push({index:start+j*(n+1)+i,a:start+(vertical?lo*(n+1)+i:j*(n+1)+lo),b:start+(vertical?hi*(n+1)+i:j*(n+1)+hi),t:(k-lo)/(hi-lo)});}
   }
  }
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=start+j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;indices.push(a,b,d,a,d,c);}
 }
 const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(positions,3));g.setIndex(indices);g.userData.terrainEdges=edges;return g;
}
// Stitch after displacement so fine boundary vertices lie on the coarse edge.
export function stitchTerrain(g:BufferGeometry){
 const p=g.getAttribute('position'),c=g.getAttribute('color');
 for(const e of (g.userData.terrainEdges??[]) as {index:number;a:number;b:number;t:number}[]){
  const mix=(a:number,b:number)=>a+(b-a)*e.t;
  p.setXYZ(e.index,mix(p.getX(e.a),p.getX(e.b)),mix(p.getY(e.a),p.getY(e.b)),mix(p.getZ(e.a),p.getZ(e.b)));
  if(c)c.setXYZ(e.index,mix(c.getX(e.a),c.getX(e.b)),mix(c.getY(e.a),c.getY(e.b)),mix(c.getZ(e.a),c.getZ(e.b)));
 }
}

 // Match normals at duplicate vertices and interpolate across resolution boundaries.
export function smoothTerrainNormals(g:BufferGeometry){
 const p=g.getAttribute('position'),normal=g.getAttribute('normal');
 const groups=new Map<string,number[]>(),v=new Vector3(),sum=new Vector3();
 const scale=Math.max(1e-12,g.boundingSphere?.radius??1);
 for(let i=0;i<p.count;i++){
  const key=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x/scale*1e7)).join(',');
  const ids=groups.get(key);if(ids)ids.push(i);else groups.set(key,[i]);
 }
 for(const ids of groups.values()){
  if(ids.length<2)continue;
  sum.set(0,0,0);for(const i of ids)sum.add(v.fromBufferAttribute(normal,i));sum.normalize();
  for(const i of ids)normal.setXYZ(i,sum.x,sum.y,sum.z);
 }
 for(const e of (g.userData.terrainEdges??[]) as {index:number;a:number;b:number;t:number}[]){
  v.fromBufferAttribute(normal,e.a).lerp(sum.fromBufferAttribute(normal,e.b),e.t).normalize();
  normal.setXYZ(e.index,v.x,v.y,v.z);
 }
 normal.needsUpdate=true;
}
