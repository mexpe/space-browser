import {quadtreeTerrain} from './terrain-quadtree.ts';
import {terrainTiles,stitchTerrain,smoothTerrainNormals} from './terrain-tiles.ts';
import {regionalSphere} from './regional-surface.ts';
import {Float32BufferAttribute,Color,Vector3} from 'three';
import {rockyTerrain} from './rocky-terrain.ts';
export function rockySurface(radius:number,seed:number,desert:boolean,width=96,height=64,focus?:Vector3,depth=0){
 const geometry=focus&&width>=192?(depth>0?quadtreeTerrain(radius,focus,depth):terrainTiles(radius,focus,32,width)):regionalSphere(radius,width,height,focus),p=geometry.getAttribute('position'),terrain=rockyTerrain(seed,desert);
 const colors=new Float32Array(p.count*3),v=new Vector3(),color=new Color();
 const low=new Color(desert?0x805034:0x514b47),high=new Color(desert?0xe4bc81:0xbdb5a8);
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).normalize();const sample=terrain(v.x,v.y,v.z);
  p.setXYZ(i,v.x*radius*(1+sample.height),v.y*radius*(1+sample.height),v.z*radius*(1+sample.height));
  color.copy(low).lerp(high,sample.mineral).multiplyScalar(Math.max(.45,Math.min(1.3,1+sample.height*15)));
  color.toArray(colors,i*3);
 }
 geometry.setAttribute('color',new Float32BufferAttribute(colors,3));stitchTerrain(geometry);geometry.computeVertexNormals();geometry.computeBoundingSphere();if(geometry.userData.terrainEdges)smoothTerrainNormals(geometry);return geometry;
}
