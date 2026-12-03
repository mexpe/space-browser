import {quadtreeTerrain} from './terrain-quadtree.ts';
import {terrainTiles,stitchTerrain,smoothTerrainNormals} from './terrain-tiles.ts';
import {regionalSphere} from './regional-surface.ts';
import {Float32BufferAttribute,Color,Vector3} from 'three';
import {rockyTerrain} from './rocky-terrain.ts';
import type {planetProperties} from './planet-properties.ts';
type Properties=ReturnType<typeof planetProperties>;
export function worldSampler(q:Properties){
 const terrain=rockyTerrain(q.surfaceSeed),climate=rockyTerrain(q.surfaceSeed^0x9e3779b9);
 // Equal-area samples estimate the sea level for the requested ocean fraction.
 const levels=Array.from({length:2048},(_,i)=>{const y=1-2*(i+.5)/2048,a=i*2.39996323,r=Math.sqrt(1-y*y);return terrain(r*Math.cos(a),y,r*Math.sin(a)).height;}).sort((a,b)=>a-b);
 const sea=levels[Math.min(2047,Math.floor(q.liquidWaterFraction*2048))];
 return (x:number,y:number,z:number)=>{
  const t=terrain(x,y,z),c=climate(x,y,z);
  const water=q.liquidWaterFraction>0&&t.height<=sea;
  const polar=Math.abs(y)+.12*(c.mineral-.5);
  const ice=q.iceFraction>0&&polar>1-q.iceFraction;
  const lava=q.surface==='volcanic'&&Math.abs(c.mineral-.5)<.018+.025*q.geologicalActivity;
  const biome:'ice'|'water'|'lava'|'land'|'frost-rock'|'basalt'=ice?'ice':water?'water':lava?'lava':q.surface==='temperate'?'land':q.surface==='frozen'?'frost-rock':'basalt';
  return {biome,height:water?sea:t.height,mineral:t.mineral,depth:Math.max(0,sea-t.height)};
 };
}
export function worldSurface(radius:number,q:Properties,width=96,height=64,focus?:Vector3,depth=0){
 const geometry=focus&&width>=192?(depth>0?quadtreeTerrain(radius,focus,depth):terrainTiles(radius,focus,32,width)):regionalSphere(radius,width,height,focus),p=geometry.getAttribute('position'),sample=worldSampler(q);
 const colors=new Float32Array(p.count*3),v=new Vector3(),color=new Color();
 const palette={ice:[0x91b8ce,0xf1faff],water:[0x082b59,0x2698b5],lava:[0xd72b08,0xffc04b],land:[0x355d36,0xa39a69],'frost-rock':[0x596c7b,0xb7d2df],basalt:[0x211d22,0x766052]} as const;
 const low=new Color(),high=new Color();
 for(let i=0;i<p.count;i++){
  v.fromBufferAttribute(p,i).normalize();const s=sample(v.x,v.y,v.z);
  p.setXYZ(i,v.x*radius*(1+s.height),v.y*radius*(1+s.height),v.z*radius*(1+s.height));
  const pair=palette[s.biome];low.set(pair[0]);high.set(pair[1]);
  color.copy(low).lerp(high,s.biome==='water'?Math.max(0,1-s.depth/.012):s.mineral);
  if(s.biome!=='water'&&s.biome!=='lava')color.multiplyScalar(Math.max(.5,1+s.height*12));
  color.toArray(colors,i*3);
 }
 geometry.setAttribute('color',new Float32BufferAttribute(colors,3));stitchTerrain(geometry);geometry.computeVertexNormals();geometry.computeBoundingSphere();if(geometry.userData.terrainEdges)smoothTerrainNormals(geometry);return geometry;
}
