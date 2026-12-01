import type {Geography,Polygon} from './geography';
export interface Population {ids:Uint32Array;positions:Float32Array;states:Uint8Array;count:number;requested:number}
type Area={polygon:Polygon;kind:string;bridge:boolean};
function ringContains(ring:number[][],x:number,z:number){let inside=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
function contains(p:Polygon,x:number,z:number){return ringContains(p[0],x,z)&&!p.slice(1).some(h=>ringContains(h,x,z));}
export function createWalkableIndex(data:Geography){
 const cells=new Map<string,Area[]>(),size=10,extent=data.metadata.extent;
 for(const f of data.features)for(const polygon of f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.coordinates){const area={polygon,kind:f.properties.kind,bridge:f.properties.bridge};let minX=Infinity,minZ=Infinity,maxX=-Infinity,maxZ=-Infinity;for(const p of polygon[0]){minX=Math.min(minX,p[0]);maxX=Math.max(maxX,p[0]);minZ=Math.min(minZ,p[1]);maxZ=Math.max(maxZ,p[1]);}for(let x=Math.floor(minX/size);x<=Math.floor(maxX/size);x++)for(let z=Math.floor(minZ/size);z<=Math.floor(maxZ/size);z++){const key=`${x},${z}`;const bucket=cells.get(key)??[];bucket.push(area);cells.set(key,bucket);}}
 function elevation(x:number,z:number):number|null{let road=false,bridge=false,water=false;for(const a of cells.get(`${Math.floor(x/size)},${Math.floor(z/size)}`)??[]){if(!contains(a.polygon,x,z))continue;if(a.kind==='building')return null;if(a.kind==='water')water=true;if(a.kind==='road'){road=true;bridge ||= a.bridge;}}return road&&(!water||bridge)?(bridge?.15:.08):null;}
 function segmentValid(ax:number,az:number,bx:number,bz:number){
  if(elevation(ax,az)===null||elevation(bx,bz)===null)return false;
  const cuts=[0,1],dx=bx-ax,dz=bz-az,seen=new Set<Area>();
  for(let x=Math.floor(Math.min(ax,bx)/size);x<=Math.floor(Math.max(ax,bx)/size);x++)for(let z=Math.floor(Math.min(az,bz)/size);z<=Math.floor(Math.max(az,bz)/size);z++)for(const area of cells.get(`${x},${z}`)??[]){if(seen.has(area))continue;seen.add(area);for(const ring of area.polygon)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
   const cx=ring[j][0],cz=ring[j][1],ex=ring[i][0]-cx,ez=ring[i][1]-cz,den=dx*ez-dz*ex;
   if(Math.abs(den)<1e-12)continue;const t=((cx-ax)*ez-(cz-az)*ex)/den,u=((cx-ax)*dz-(cz-az)*dx)/den;if(t>0&&t<1&&u>=0&&u<=1)cuts.push(t);
  }}
  cuts.sort((a,b)=>a-b);for(let i=1;i<cuts.length;i++){const t=(cuts[i-1]+cuts[i])/2;if(elevation(ax+dx*t,az+dz*t)===null)return false;}return true;
 }
 return {extent,elevation,segmentValid};
}
export function generatePopulation(index:ReturnType<typeof createWalkableIndex>,requested:number,seed:number):Population {
 requested=Math.max(0,Math.min(50000,Math.floor(Number.isFinite(requested)?requested:0)));let state=seed>>>0;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const positions=new Float32Array(requested*3),ids=new Uint32Array(requested),states=new Uint8Array(requested);let count=0;
 // Bounded rejection sampling; test rounded Float32 coordinates, which are rendered.
 for(let attempt=0;count<requested&&attempt<requested*500;attempt++){const x=Math.fround((random()-.5)*index.extent),z=Math.fround((random()-.5)*index.extent),y=index.elevation(x,z);if(y===null)continue;ids[count]=count;positions.set([x,y+.035,z],count*3);count++;}
 return {ids,positions,states,count,requested};
}
