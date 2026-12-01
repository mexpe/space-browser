import {densityAt,hash,type Point} from './organic-geography.ts';
import {CHUNK_SIZE} from './universe.ts';

export const nebulaBudget = {Eco:32, Balanced:80, Ultra:144} as const;
export type NebulaProfile = keyof typeof nebulaBudget;
export interface Dust {id:string; position:Point; radius:number; color:string; rank:number}
const spacing = 48731;
const palette = ['#659ed4','#9d77c6','#c76c80','#c89b68','#67b9b3'];

function buildCloud(seed:number, cell:Point):Dust[] {
  let state = hash(seed,...cell,6037);
  const random = () => ((state = (Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const center = cell.map(n=>(n+random())*spacing) as unknown as Point;
  const density = densityAt(seed,center);
  if(random() > Math.max(0,density-.22)*1.25) return [];
  const length = 4000+random()*14000, spread = 900+random()*5500;
  const azimuth=random()*Math.PI*2, vertical=random()*2-1, horizontal=Math.sqrt(1-vertical**2);
  const axis=[horizontal*Math.cos(azimuth),vertical,horizontal*Math.sin(azimuth)];
  const side=[-Math.sin(azimuth),0,Math.cos(azimuth)];
  const normal=[vertical*side[2],axis[2]*side[0]-axis[0]*side[2],-vertical*side[0]];
  const shape=Math.floor(random()*4), color=palette[Math.floor(random()*palette.length)], phase=random()*6.28;
  const count=140+Math.floor(density*470), result:Dust[]=[];
  for(let i=0;i<count;i++){
    const t=random()*2-1, angle=random()*6.28, radial=Math.sqrt(random());
    const envelope=Math.sqrt(1-t*t), width=spread*envelope*(shape===0?1:shape===3?.28:.65);
    const bend=shape===0?0:Math.sin(t*4+phase)*spread*.65;
    const branch=shape===2&&t>0?(i%2?1:-1)*t*spread:0;
    const x=t*length,y=Math.cos(angle)*radial*width+bend+branch,z=Math.sin(angle)*radial*width;
    const position=center.map((n,k)=>n+axis[k]*x+side[k]*y+normal[k]*z) as unknown as Point;
    result.push({id:`${seed}/dust/${cell.join(',')}/${i}`,position,radius:180+random()*1200,color,rank:random()});
  }
  return result;
}

const cloudCache=new Map<string,Dust[]>();
function cloud(seed:number,cell:Point){
  const key=seed+'/'+cell.join(',');
  const cached=cloudCache.get(key);
  if(cached)return cached;
  const particles=buildCloud(seed,cell);
  if(cloudCache.size>=96)cloudCache.delete(cloudCache.keys().next().value!);
  cloudCache.set(key,particles);
  return particles;
}

// A conservative halo includes every generator whose centres can enter the chunk.
export function generateDust(seed:number, chunk:Point):Dust[] {
  const min=chunk.map(n=>n*CHUNK_SIZE-CHUNK_SIZE/2);
  const max=min.map(n=>n+CHUNK_SIZE);
  const low=min.map(n=>Math.floor((n-40000)/spacing)), high=max.map(n=>Math.floor((n+40000)/spacing));
  const result:Dust[]=[];
  for(let x=low[0];x<=high[0];x++) for(let y=low[1];y<=high[1];y++) for(let z=low[2];z<=high[2];z++){
    for(const particle of cloud(seed,[x,y,z])){
      if(particle.position.every((n,k)=>n>=min[k]&&n<max[k])) result.push(particle);
    }
  }
  return result.sort((a,b)=>a.rank-b.rank).slice(0,nebulaBudget.Ultra);
}
export function dustCount(profile:NebulaProfile,density:number,available:number){
  return Math.floor(Math.min(available,nebulaBudget[profile])*Math.max(0,Math.min(1,density)));
}
