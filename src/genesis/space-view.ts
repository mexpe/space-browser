import {BufferGeometry,Color,Float32BufferAttribute,PerspectiveCamera,Points,PointsMaterial,Scene,Vector3,WebGLRenderer} from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import type {Population} from './population.ts';
import type {GenesisSpace} from './space.ts';

type Snapshot=ReturnType<Population['snapshot']>;
const bodyColors={planet:0x79c6f2,asteroid:0xb6a491,anchorage:0xffe6a3};

export function positionForAgent(space:GenesisSpace,agent:Snapshot['individuals'][number]){
 const transit=agent.transit;
 if(!transit)return space.site(agent.location==='station'?agent.home:agent.site).position;
 const start=space.site(transit.from).position,end=space.site(transit.to).position;
 const t=Math.max(0,Math.min(1,(agent.tick-transit.departed)/(transit.arrives-transit.departed)));
 return {x:start.x+(end.x-start.x)*t,y:start.y+(end.y-start.y)*t,z:start.z+(end.z-start.z)*t};
}

export function createSpaceView(host:HTMLElement,space:GenesisSpace){
 const renderer=new WebGLRenderer({antialias:true});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));
 renderer.domElement.setAttribute('aria-label','Mappa tridimensionale del sistema Genesis');
 host.append(renderer.domElement);
 const scene=new Scene();
 scene.background=new Color(0x090f1a);
 const geometry=new BufferGeometry();
 const coordinates:number[]=[0,0,0];
 const colors:number[]=[1,0.82,0.36];
 let extent=0.15;
 for(let index=0;index<Math.min(space.count,256);index++){
  const body=space.site(index);
  const p=body.position;
  coordinates.push(p.x,p.y,p.z);
  colors.push(...new Color(bodyColors[body.kind]).toArray());
  extent=Math.max(extent,Math.hypot(p.x,p.y,p.z));
 }
 geometry.setAttribute('position',new Float32BufferAttribute(coordinates,3));
 geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
 scene.add(new Points(geometry,new PointsMaterial({size:4,sizeAttenuation:false,vertexColors:true})));
 const markers=new BufferGeometry();
 const agents=new Points(markers,new PointsMaterial({size:9,sizeAttenuation:false,vertexColors:true}));
 agents.frustumCulled=false;
 scene.add(agents);
 const camera=new PerspectiveCamera(55,1,extent/500,extent*30);
 camera.position.copy(new Vector3(1,1,1).normalize().multiplyScalar(extent*2.7));
 const controls=new OrbitControls(camera,renderer.domElement);
 controls.minDistance=extent/25;
 controls.maxDistance=extent*12;
 controls.update();
 const draw=()=>renderer.render(scene,camera);
 controls.addEventListener('change',draw);
 const resize=()=>{
  const width=Math.max(1,host.clientWidth),height=Math.max(1,host.clientHeight);
  camera.aspect=width/height;
  camera.updateProjectionMatrix();
  renderer.setSize(width,height,false);
  draw();
 };
 const observer=new ResizeObserver(resize);
 observer.observe(host);
 resize();
 const outpostColors={building:new Color(0xa6a7ff),active:new Color(0xfac865),abandoned:new Color(0x7d7f84)};
 const stationColor=new Color(0xffbe71),shipColor=new Color(0x78efc3);
 let positions=new Float32BufferAttribute([],3);
 let markerColors=new Float32BufferAttribute([],3);
 const update=(snapshot:Snapshot)=>{
  const living=snapshot.individuals.filter(agent=>agent.died===null);
  const outposts=snapshot.construction?.outposts??[];
  const count=living.length+outposts.length;
  if(count!==positions.count||!markers.hasAttribute('position')){
   markers.dispose();
   positions=new Float32BufferAttribute(new Float32Array(count*3),3);
   markerColors=new Float32BufferAttribute(new Float32Array(count*3),3);
   markers.setAttribute('position',positions);
   markers.setAttribute('color',markerColors);
  }
  living.forEach((agent,index)=>{
   const p=positionForAgent(space,agent);
   const color=agent.hull===6?stationColor:shipColor;
   positions.setXYZ(index,p.x,p.y,p.z);
   markerColors.setXYZ(index,color.r,color.g,color.b);
  });
  outposts.forEach((outpost,index)=>{
   const p=space.site(outpost.site).position;
   const color=outpostColors[outpost.status];
   positions.setXYZ(living.length+index,p.x,p.y,p.z);
   markerColors.setXYZ(living.length+index,color.r,color.g,color.b);
  });
  positions.needsUpdate=true;
  markerColors.needsUpdate=true;
  draw();
 };
 return {
  update,
  dispose(){
   observer.disconnect();
   controls.dispose();
   for(const object of scene.children){
    if(object instanceof Points){
     object.geometry.dispose();
     object.material.dispose();
    }
   }
   renderer.dispose();
   renderer.domElement.remove();
  }
 };
}
