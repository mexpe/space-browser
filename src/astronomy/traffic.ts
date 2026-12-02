import {BufferGeometry,Float32BufferAttribute,Points,PointsMaterial,Vector3,LineSegments,LineBasicMaterial,Group} from 'three';
import {objectSeed} from './catalog.ts';
const random=(id:string)=>objectSeed(id)/4294967296;
export const shipLengths=[5,25,100,300,1000,5000,50000] as const;
export function createTraffic(){
 const group=new Group(),geometry=new BufferGeometry(),trailGeometry=new BufferGeometry();
 const points=new Points(geometry,new PointsMaterial({size:2.5,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:.85,depthWrite:false}));
 const trails=new LineSegments(trailGeometry,new LineBasicMaterial({color:0x55aaff,transparent:true,opacity:.35,depthWrite:false}));
 group.add(points,trails);points.frustumCulled=false;trails.frustumCulled=false;
 let count=0,positions=new Float32Array(0),lines=new Float32Array(0),starts=new Float32Array(0),ends=new Float32Array(0),phases=new Float32Array(0),rates=new Float32Array(0);
 function configure(id:string,stars:BufferGeometry,n:number){
  count=n;positions=new Float32Array(n*3);lines=new Float32Array(n*6);starts=new Float32Array(n*3);ends=new Float32Array(n*3);phases=new Float32Array(n);rates=new Float32Array(n);
  const colors=new Float32Array(n*3),p=stars.getAttribute('position'),a=new Vector3(),b=new Vector3();
  for(let i=0;i<n;i++){
   const key=id+'/'+i,kind=Math.min(5,Math.floor(random(key+'/class')*6));
   a.fromBufferAttribute(p,Math.floor(random(key+'/a')*p.count));b.fromBufferAttribute(p,Math.floor(random(key+'/b')*p.count));
   a.toArray(starts,i*3);b.toArray(ends,i*3);phases[i]=random(key+'/phase');rates[i]=.002+.008*random(key+'/rate');
   colors.set([.25+kind*.13,.85-kind*.07,1-kind*.09],i*3);
  }
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));geometry.setAttribute('color',new Float32BufferAttribute(colors,3));trailGeometry.setAttribute('position',new Float32BufferAttribute(lines,3));
 }
 function update(seconds:number){
  const p=geometry.getAttribute('position'),l=trailGeometry.getAttribute('position');
  for(let i=0;i<count;i++){
   const phase=(phases[i]+seconds*rates[i])%2,t=phase<=1?phase:2-phase,previous=Math.max(0,Math.min(1,t-(phase<=1?1:-1)*.001));
   for(let j=0;j<3;j++){const k=i*3+j,a=starts[k],d=ends[k]-a;positions[k]=a+d*t;lines[i*6+j]=positions[k];lines[i*6+3+j]=a+d*previous;}
   p.setXYZ(i,positions[i*3],positions[i*3+1],positions[i*3+2]);l.setXYZ(i*2,lines[i*6],lines[i*6+1],lines[i*6+2]);l.setXYZ(i*2+1,lines[i*6+3],lines[i*6+4],lines[i*6+5]);
  }
  if(p)p.needsUpdate=true;if(l)l.needsUpdate=true;
 }
 function pose(index:number,seconds:number,position:Vector3,direction:Vector3){
 if(index<0||index>=count)return false;
 const phase=(phases[index]+seconds*rates[index])%2,t=phase<=1?phase:2-phase,k=index*3;
 direction.set(ends[k]-starts[k],ends[k+1]-starts[k+1],ends[k+2]-starts[k+2]);
 position.set(starts[k],starts[k+1],starts[k+2]).addScaledVector(direction,t);
 if(direction.lengthSq()===0)direction.set(0,0,-1);
 direction.normalize().multiplyScalar(phase<=1?1:-1);return true;
 }
 return {group,configure,update,pose,points};
}
