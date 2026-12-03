import {surfaceDetail} from './surface-detail.ts';
import {regionalFocus} from './regional-surface.ts';
import {surfaceLod,surfaceSegments} from './surface-lod.ts';
import type {BufferGeometry as SurfaceGeometry} from 'three';
import {moonProperties} from './moon-properties.ts';
import {giantMaterial,ringMaterial} from './giant-surface.ts';
import {worldSurface} from './world-surface.ts';
import {rockySurface} from './rocky-surface.ts';
import {Group,Mesh,SphereGeometry,MeshBasicMaterial,LineLoop,LineBasicMaterial,BufferGeometry,Vector3,RingGeometry,Points,PointsMaterial,Float32BufferAttribute} from 'three';
import {stellarMultiplicity} from './stellar-multiplicity.ts';
import {planetarySystem} from './planetary-systems.ts';
import {asteroidBelts,generateAsteroid} from './asteroid-belts.ts';
import {orbitalPosition,type Orbit} from './orbits.ts';
export function createSystemView(id:string){
 const group=new Group(),m=stellarMultiplicity(id),s=planetarySystem(id),belts=asteroidBelts(id);
 const scale=20,extent=Math.max(1,m.outerAU,m.innerAU,...s.planets.map(p=>p.semiMajorAU*1.3),...belts.map(b=>b.outerAU))*scale;
 const targets:{label:string;mesh:Mesh}[]=[];
 const updates:((t:number)=>void)[]=[];
 const beltUpdates:((t:number)=>void)[]=[];
 let lastBeltUpdate=-Infinity;
 const surfaces:{mesh:Mesh;radius:number;level:number;depth?:number;focus?:Vector3;build:(w:number,h:number,focus?:Vector3,depth?:number)=>SurfaceGeometry}[]=[];
 const center=new Vector3();
 let lastDetail=-Infinity;
 function registerSurface(mesh:Mesh,radius:number,build:(w:number,h:number,focus?:Vector3,depth?:number)=>SurfaceGeometry){
  mesh.geometry.dispose();mesh.geometry=build(surfaceSegments[0][0],surfaceSegments[0][1]);surfaces.push({mesh,radius,level:0,build});
 }
 function updateDetail(observer:Vector3,viewportHeight:number,fov:number,quality:string,now:number){
  if(now-lastDetail<150)return;lastDetail=now;
  let candidate:typeof surfaces[number]|undefined,next=0,nextDepth=0,best=-Infinity,focus:Vector3|undefined;
  for(const s of surfaces){
   s.mesh.getWorldPosition(center);
   const distance=observer.distanceTo(center);
   const pixels=s.radius*viewportHeight/(Math.max(s.radius*.1,distance)*Math.tan(fov*Math.PI/360));
   const level=surfaceLod(pixels,s.level,quality);
   const ratio=distance/s.radius;
   const depth=level===3&&ratio<1.8?Math.min(quality==='ultra'?7:6,Math.max(4,Math.ceil(Math.log2(1/Math.max(.015,ratio-1)))+2)):0;
   const desired=level>=2?(depth?s.mesh.worldToLocal(observer.clone()).normalize():regionalFocus(s.mesh.worldToLocal(observer.clone()))):undefined;
   const changed=desired?(!s.focus||desired.dot(s.focus)<Math.cos(depth?Math.pow(2,-depth)*.65:.173)):!!s.focus;
   if(level===s.level&&!changed&&depth===(s.depth??0))continue;
   const priority=level<s.level?1e9+s.level:pixels;
   if(priority>best){candidate=s;next=level;nextDepth=depth;best=priority;focus=desired;}
  }
  if(candidate){const geometry=candidate.build(surfaceSegments[next][0],surfaceSegments[next][1],focus,nextDepth);candidate.mesh.geometry.dispose();candidate.mesh.geometry=geometry;candidate.level=next;candidate.depth=nextDepth;candidate.focus=focus;}
 }
 function body(parent:Group,r:number,color:number,label:string){
  const mesh=new Mesh(new SphereGeometry(r,20,12),new MeshBasicMaterial({color}));
  parent.add(mesh);targets.push({label,mesh});return mesh;
 }
 function position(o:Orbit,t:number){const p=orbitalPosition(o,t);return new Vector3(p.x,p.y,p.z).multiplyScalar(scale);}
 function track(parent:Group,o:Orbit){
  const pts=Array.from({length:128},(_,i)=>position(o,o.periodSeconds*i/128));
  parent.add(new LineLoop(new BufferGeometry().setFromPoints(pts),new LineBasicMaterial({color:0x394659})));
 }
 const hosts=m.stars.map((star,i)=>{
  const g=new Group();group.add(g);
  body(g,Math.max(.35,Math.min(2,star.physics.radiusSolar*.55)),star.physics.temperature>7500?0xaacbff:star.physics.temperature<3700?0xff9955:0xffdd99,'Star '+(i+1));
  return g;
 });
 updates.push(t=>{
  const inner=m.innerPeriodSeconds?2*Math.PI*(t%m.innerPeriodSeconds)/m.innerPeriodSeconds:0;
  const outer=m.outerPeriodSeconds?2*Math.PI*(t%m.outerPeriodSeconds)/m.outerPeriodSeconds:0;
  const innerMass=m.stars[0].physics.massSolar+(m.stars[1]?.physics.massSolar??0);
  const offset=m.count===3?-m.outerAU*m.stars[2].physics.massSolar/m.totalMass:0;
  hosts.forEach((g,i)=>{
   const a=i===0?(m.count>1?-m.innerAU*m.stars[1].physics.massSolar/innerMass:0):m.innerAU*m.stars[0].physics.massSolar/innerMass;
   if(i===2){const r=m.outerAU*innerMass/m.totalMass;g.position.set(r*Math.cos(outer)*scale,0,r*Math.sin(outer)*scale);}
   else g.position.set((offset*Math.cos(outer)+a*Math.cos(inner))*scale,0,(offset*Math.sin(outer)+a*Math.sin(inner))*scale);
  });
 });
 const host=hosts[0];
 s.planets.forEach((p,i)=>{
  const g=new Group();host.add(g);track(host,p.orbit);
  const radius=Math.min(.32,Math.max(.06,p.radiusEarth*.035));
  const planet=body(g,radius,p.kind==='gas-giant'?0xd5b18a:p.kind==='ice-giant'?0x7caee0:0xb69b83,'Planet '+(i+1)+' · '+p.properties.surface);
  if(p.properties.surface==='rocky'||p.properties.surface==='desert'){
   registerSurface(planet,radius,(w,h,focus,depth)=>rockySurface(radius,p.properties.surfaceSeed,p.properties.surface==='desert',w,h,focus,depth));
   planet.material.dispose();planet.material=surfaceDetail(p.properties.surfaceSeed,p.properties.surface==='desert');
  }
  else if(p.kind==='rocky'||p.kind==='super-earth'){
   registerSurface(planet,radius,(w,h,focus,depth)=>worldSurface(radius,p.properties,w,h,focus,depth));
   planet.material.dispose();planet.material=surfaceDetail(p.properties.surfaceSeed,false);
  }
  else {
   const material=giantMaterial(p.properties.surfaceSeed,p.kind==='ice-giant');
   planet.material.dispose();
   const giant=new Mesh(new SphereGeometry(radius,64,40),material);
   planet.geometry.dispose();planet.removeFromParent();g.add(giant);
   targets[targets.length-1].mesh=giant;
   giant.rotation.z=p.properties.axialTiltDegrees*Math.PI/180;
   updates.push(t=>{const period=p.properties.rotationHours*3600;material.uniforms.phase.value=(t%period)/period*2*Math.PI;});
  }
  updates.push(t=>g.position.copy(position(p.orbit,t)));
  if(p.satellites.rings){
   const ring=p.satellites.rings,ratio=radius/(p.radiusEarth*6371000);
   const mesh=new Mesh(new RingGeometry(ring.innerMetres*ratio,ring.outerMetres*ratio,64),ringMaterial(ring.innerMetres*ratio,ring.outerMetres*ratio,ring.opticalDepth,p.properties.surfaceSeed));
   mesh.rotation.x=Math.PI/2;g.add(mesh);
  }
  p.satellites.moons.forEach((moon,j)=>{
   const q=moonProperties(moon,p.equilibriumK,p.kind==='gas-giant'||p.kind==='ice-giant');
   const moonRadius=Math.max(.012,radius*.15);
   const mesh=body(g,moonRadius,0xffffff,'Planet '+(i+1)+' · Moon '+(j+1)+' · '+q.surface);
   registerSurface(mesh,moonRadius,(w,h,focus,depth)=>q.surface==='rocky'?rockySurface(moonRadius,q.surfaceSeed,false,w,h,focus,depth):worldSurface(moonRadius,q,w,h,focus,depth));
   mesh.material.dispose();mesh.material=surfaceDetail(q.surfaceSeed,false);
   const magnification=Math.max(1,radius*3/(moon.orbit.semiMajorAU*scale));
   updates.push(t=>{mesh.position.copy(position(moon.orbit,t)).multiplyScalar(magnification);mesh.rotation.y=Math.atan2(-mesh.position.z,mesh.position.x);});
  });
 });
 belts.forEach(b=>{
  const sample=Array.from({length:Math.min(512,b.count)},(_,i)=>generateAsteroid(b,Math.floor(i*b.count/Math.min(512,b.count)),m.stars[0].physics.massSolar));
  const coords=new Float32Array(sample.length*3),geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(coords,3));
  const points=new Points(geometry,new PointsMaterial({color:0x938879,size:2,sizeAttenuation:false}));points.frustumCulled=false;host.add(points);
  beltUpdates.push(t=>{const a=geometry.getAttribute('position');sample.forEach((s,i)=>{const p=orbitalPosition(s.orbit,t);a.setXYZ(i,p.x*scale,p.y*scale,p.z*scale);});a.needsUpdate=true;});
 });
 function update(t:number,now=0,beltInterval=0){updates.forEach(fn=>fn(t));if(now-lastBeltUpdate>=beltInterval){beltUpdates.forEach(fn=>fn(t));lastBeltUpdate=now;}}
 function refresh(t:number,now:number){lastBeltUpdate=-Infinity;update(t,now);}
 update(0);
 return {group,targets,extent,update,refresh,updateDetail,surfaceInfo(mesh:Mesh){const s=surfaces.find(x=>x.mesh===mesh);return s?{level:s.level,vertices:mesh.geometry.getAttribute('position').count,regional:!!s.focus}:null;},dispose(){group.traverse(o=>{if(o instanceof Mesh||o instanceof LineLoop||o instanceof Points){o.geometry.dispose();o.material.dispose();}});group.removeFromParent();}};
}
