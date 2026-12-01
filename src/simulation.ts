import type {Population,createWalkableIndex} from './population.ts';
type Index=ReturnType<typeof createWalkableIndex>;
export const STEP=.05;
// Small clearance rejects corner-touch-only links and protects Float32 interpolation.
function safeSegment(index:Index,ax:number,az:number,bx:number,bz:number){for(const [dx,dz] of [[0,0],[.002,0],[-.002,0],[0,.002],[0,-.002]])if(!index.segmentValid(ax+dx,az+dz,bx+dx,bz+dz))return false;return true;}
export function buildNetwork(index:Index){
 const spacing=2,n=Math.ceil(index.extent/spacing)+1,half=index.extent/2,nodes=new Map<number,number>(),coords:number[]=[],links:number[][]=[];
 for(let z=0;z<n;z++)for(let x=0;x<n;x++){const px=x*spacing-half,pz=z*spacing-half,y=index.elevation(px,pz);if(y!==null){nodes.set(z*n+x,coords.length/3);coords.push(px,y+.035,pz);links.push([]);}}
 for(const [cell,id] of nodes){const x=cell%n,z=Math.floor(cell/n);for(const [dx,dz] of [[1,0],[0,1],[1,1],[-1,1]]){const nx=x+dx,nz=z+dz;if(nx<0||nx>=n||nz>=n)continue;const other=nodes.get(nz*n+nx);if(other!==undefined&&safeSegment(index,coords[id*3],coords[id*3+2],coords[other*3],coords[other*3+2])){links[id].push(other);links[other].push(id);}}}
 return {coords:new Float32Array(coords),links,nodes,n,half,spacing};
}
export function createSimulation(population:Population,index:Index,network:ReturnType<typeof buildNetwork>,seed:number){
 const current=population.positions,initial=current.slice(),previous=current.slice(),speeds=new Float32Array(population.count),directions=new Float32Array(population.count*2),destination=new Int32Array(population.count).fill(-1),from=new Int32Array(population.count).fill(-1),rng=new Uint32Array(population.count);
 let ticks=0,moving=0,accumulator=0,paused=false,speed=1;
 const random=(i:number)=>{rng[i]=(Math.imul(rng[i],1664525)+1013904223)>>>0;return rng[i]/4294967296;};
 function reset(){current.set(initial);previous.set(initial);ticks=0;accumulator=0;moving=0;directions.fill(0);from.fill(-1);destination.fill(-1);
 for(let i=0;i<population.count;i++){rng[i]=(seed^Math.imul(i+1,2654435761))>>>0;speeds[i]=.8+random(i);const x=current[i*3],z=current[i*3+2],gx=Math.round((x+network.half)/2),gz=Math.round((z+network.half)/2);let best=Infinity;
 for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){const node=network.nodes.get((gz+dz)*network.n+gx+dx);if(node===undefined||!network.links[node].length)continue;const nx=network.coords[node*3],nz=network.coords[node*3+2],dist=Math.hypot(nx-x,nz-z);if(dist<best&&safeSegment(index,x,z,nx,nz)){best=dist;destination[i]=node;}}
 }}
 function tick(){previous.set(current);moving=0;for(let i=0;i<population.count;i++){let remaining=speeds[i]*STEP;const p=i*3;let didMove=false;
 while(remaining>1e-8&&destination[i]>=0){const node=destination[i],q=node*3,dx=network.coords[q]-current[p],dz=network.coords[q+2]-current[p+2],distance=Math.hypot(dx,dz);
 if(distance>1e-7){const step=Math.min(distance,remaining),ratio=step/distance;current[p]+=dx*ratio;current[p+2]+=dz*ratio;current[p+1]+=(network.coords[q+1]-current[p+1])*ratio;directions[i*2]=dx/distance;directions[i*2+1]=dz/distance;remaining-=step;didMove=true;if(step<distance)break;}
 current[p]=network.coords[q];current[p+1]=network.coords[q+1];current[p+2]=network.coords[q+2];
 const choices=network.links[node];let selected=-1,total=0;for(const next of choices){if(next===from[i]&&choices.length>1)continue;const vx=network.coords[next*3]-network.coords[q],vz=network.coords[next*3+2]-network.coords[q+2],dot=(vx*directions[i*2]+vz*directions[i*2+1])/Math.hypot(vx,vz),weight=Math.exp(dot*3);total+=weight;if(random(i)*total<weight)selected=next;}
 from[i]=node;destination[i]=selected;break;
 }if(didMove)moving++;}ticks++;}
 reset();
 return {current,previous,speeds,directions,reset,tick,get ticks(){return ticks;},get moving(){return moving;},get alpha(){return paused?1:accumulator/STEP;},get paused(){return paused;},set paused(v:boolean){paused=v;accumulator=0;previous.set(current);},get speed(){return speed;},set speed(v:number){speed=[.5,1,2,5,10].includes(v)?v:1;},advance(seconds:number){if(paused)return 0;accumulator+=Math.min(Math.max(seconds,0),.25)*speed;let count=0;while(accumulator+1e-10>=STEP&&count<50){tick();accumulator=Math.max(0,accumulator-STEP);count++;}return count;}};
}
