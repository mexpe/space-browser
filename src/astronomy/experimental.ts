import {pickScreenPoint} from './screen-picking.ts';
import {spatialCosmicCatalog} from './cosmic-positions.ts';
import {bodyNavigation} from './body-navigation.ts';
import {projectedDiameter} from './multiscale-lod.ts';
import {FloatingOrigin} from './floating-origin.ts';
import {displacement} from './multiscale-camera.ts';
import {add,renderVector,LIGHT_YEAR,AU} from './coordinates.ts';
import {createCosmicRenderer} from './cosmic-renderer.ts';
import {createSystemView} from './system-view.ts';
import {asteroidBelts} from './asteroid-belts.ts';
import {planetarySystem} from './planetary-systems.ts';
import {stellarMultiplicity} from './stellar-multiplicity.ts';
import {Scene,PerspectiveCamera,WebGLRenderer,Raycaster,Vector2,Vector3,Mesh,SphereGeometry,MeshBasicMaterial} from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GalaxyRenderer} from './galaxy-renderer.ts';
import {Catalog} from './catalog.ts';
import {generateSystem,type GalaxyMorphology} from './galaxy.ts';
import {overviewDistance} from './galactic-appearance.ts';
const scene=new Scene(),camera=new PerspectiveCamera(55,1,.1,1000000);
const renderer=new WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
document.body.prepend(renderer.domElement);
const controls=new OrbitControls(camera,renderer.domElement);
controls.enableDamping=true;controls.zoomToCursor=false;controls.minDistance=.000001;controls.maxDistance=150000000;
let morphology:GalaxyMorphology='spiral';
let galaxy=new GalaxyRenderer(1477);
scene.add(galaxy.glow,galaxy.points);
const destinations=spatialCosmicCatalog(1477);
const cosmic=createCosmicRenderer(1477,destinations);scene.add(cosmic.points);
const glowEnabled=document.querySelector<HTMLInputElement>('#glow-enabled')!;
const glowStrength=document.querySelector<HTMLInputElement>('#glow-strength')!;
const glowValue=document.querySelector<HTMLOutputElement>('#glow-value')!;
function updateGlow(){glowValue.value=glowStrength.value+'%';glowStrength.disabled=!glowEnabled.checked;}
for(const input of [glowEnabled,glowStrength])input.addEventListener('input',updateGlow);
updateGlow();
const graphics=document.querySelector<HTMLElement>('#graphics')!;
const toggle=document.querySelector<HTMLButtonElement>('#graphics-toggle')!;
const dustEnabled=document.querySelector<HTMLInputElement>('#dust-enabled')!;
const dustStrength=document.querySelector<HTMLInputElement>('#dust-strength')!;
const dustDebug=document.querySelector<HTMLInputElement>('#dust-debug')!;
const dustValue=document.querySelector<HTMLOutputElement>('#dust-value')!;
function updateDust(){
 dustValue.value=dustStrength.value+'%';
 dustStrength.disabled=!dustEnabled.checked;
 galaxy.setDust(dustEnabled.checked,Number(dustStrength.value)/100,dustDebug.checked);
}
toggle.addEventListener('click',()=>{graphics.hidden=!graphics.hidden;toggle.setAttribute('aria-expanded',String(!graphics.hidden));});
for(const input of [dustEnabled,dustStrength,dustDebug])input.addEventListener('input',updateDust);
updateDust();
const appearanceIds=['star-size','saturation','exposure','core-boost','edge-fade'];
const appearanceInputs=appearanceIds.map(id=>document.querySelector<HTMLInputElement>('#'+id)!);
function updateAppearance(){
 const values=appearanceInputs.map((input,i)=>{
 document.querySelector<HTMLOutputElement>('#'+appearanceIds[i]+'-value')!.value=input.value;
 return Number(input.value);
 });
 galaxy.setAppearance(values[0],values[1]/100,values[2]/100,values[3]/100,values[4]/100);
}
for(const input of appearanceInputs)input.addEventListener('input',updateAppearance);
document.querySelector('#settings-reset')!.addEventListener('click',()=>{
 for(const input of appearanceInputs)input.value=input.defaultValue;
 for(const input of [dustEnabled,dustDebug,glowEnabled])input.checked=input.defaultChecked;
 for(const input of [dustStrength,glowStrength])input.value=input.defaultValue;
 updateAppearance();updateDust();updateGlow();
});
updateAppearance();
let catalog=new Catalog(1477);
const destinationVectors=destinations.map(g=>new Vector3(...renderVector(g.origin,Number(LIGHT_YEAR))));
let destination=destinations[0];
const galaxyOrigin=new Vector3();
const status=document.querySelector<HTMLDivElement>('#status')!;
const details=document.querySelector<HTMLDivElement>('#stellar-details')!;
const panelToggle=document.querySelector<HTMLButtonElement>('#panel-toggle')!;
const panelContent=document.querySelector<HTMLElement>('#panel-content')!;
panelToggle.onclick=()=>{panelContent.hidden=!panelContent.hidden;panelToggle.textContent=panelContent.hidden?'+ Navigation':'− Navigation';panelToggle.setAttribute('aria-expanded',String(!panelContent.hidden));};
const detailsToggle=document.querySelector<HTMLButtonElement>('#details-toggle')!;
detailsToggle.onclick=()=>{const collapsed=details.dataset.collapsed!=='true';details.dataset.collapsed=String(collapsed);detailsToggle.textContent=collapsed?'+ Information':'− Information';detailsToggle.setAttribute('aria-expanded',String(!collapsed));};
const syncDetailsToggle=()=>{detailsToggle.hidden=details.hidden;};
new MutationObserver(syncDetailsToggle).observe(details,{attributes:true,attributeFilter:['hidden']});
syncDetailsToggle();
const focus=document.querySelector<HTMLButtonElement>('#focus')!;
const marker=new Mesh(new SphereGeometry(1,12,8),new MeshBasicMaterial({color:0xffcc66,wireframe:true}));
marker.visible=false;scene.add(marker);
marker.material.visible=false;
const selectionHUD=document.createElement('div');selectionHUD.style.cssText='position:fixed;pointer-events:none;z-index:2;width:36px;height:36px;transform:translate(-50%,-50%);color:#e5e9ef;display:none';
for(const [x,y] of [['left','top'],['right','top'],['left','bottom'],['right','bottom']]){const corner=document.createElement('span');corner.style.cssText='position:absolute;width:8px;height:8px;'+x+':0;'+y+':0;border-'+x+':1px solid currentColor;border-'+y+':1px solid currentColor';selectionHUD.append(corner);}
const selectionLabel=document.createElement('span');selectionLabel.style.cssText='position:absolute;top:40px;left:50%;transform:translateX(-50%);white-space:nowrap;font:11px sans-serif;text-shadow:0 1px 3px black';selectionHUD.append(selectionLabel);document.body.append(selectionHUD);
const projectedSelection=new Vector3();
let selected=-1;
let universe=false,cosmicTarget=0;
function setUniverse(enabled:boolean){universe=enabled;cosmic.setActive(enabled?-1:destination.index);enter.disabled=enabled||selected<0;galaxy.points.visible=!enabled;marker.visible=!enabled&&selected>=0;camera.near=.000001;camera.far=200000000;camera.updateProjectionMatrix();}
const cosmicObserver=new Vector3();
const localFrame=new FloatingOrigin();
const renderCamera=camera.clone();
const renderOffset=new Vector3();
const renderSavedPositions=[new Vector3(),new Vector3(),new Vector3()];
const LOCAL_METRES_PER_UNIT=Number(AU)/20;
function renderLocalFrame(){
 if(!local){renderer.render(scene,camera);return;}
 const observer=displacement([camera.position.x,camera.position.y,camera.position.z],LOCAL_METRES_PER_UNIT);
 localFrame.update(observer,LOCAL_METRES_PER_UNIT,1);
 renderOffset.set(...renderVector(localFrame.origin,LOCAL_METRES_PER_UNIT));
 renderCamera.copy(camera,false);renderCamera.position.sub(renderOffset);renderCamera.updateMatrixWorld(true);
 const shifted=[local.group,systemProxy,cosmic.points];
 const saved=renderSavedPositions;
 shifted.forEach((object,i)=>saved[i].copy(object.position));
 for(const object of shifted)object.position.sub(renderOffset);
 try{renderer.render(scene,renderCamera);}finally{
  shifted.forEach((object,i)=>{object.position.copy(saved[i]);object.updateMatrixWorld(true);});
 }
}
const systemOriginLY=new Vector3();
const systemProxy=new Mesh(new SphereGeometry(1,12,8),new MeshBasicMaterial({color:0xfff0d8,transparent:true,depthWrite:false}));systemProxy.visible=false;scene.add(systemProxy);
const AU_TO_LY=149597870700/9460730472580800;
let local:ReturnType<typeof createSystemView>|null=null;
let epoch=0,simulationTime=0;
const speed=document.querySelector<HTMLInputElement>('#system-speed')!;
const speedValue=document.querySelector<HTMLOutputElement>('#system-speed-value')!;
speed.oninput=()=>{speedValue.value=speed.value;};
document.querySelector('#settings-reset')!.addEventListener('click',()=>{speed.value=speed.defaultValue;speedValue.value=speed.value;});
const enter=document.createElement('button');enter.textContent='Enter system';enter.disabled=true;focus.after(enter);
const target=document.createElement('select');target.hidden=true;enter.after(target);
let tracked=-1;const last=new Vector3();
const SYSTEM_ENTRY_LY=4,SYSTEM_EXIT_LY=6;
const LY_TO_SYSTEM=20/AU_TO_LY;
function systemProjection(enabled:boolean){camera.near=enabled?.0001:.000001;camera.far=enabled?12000000:200000000;camera.updateProjectionMatrix();}
let systemApproach=false;
let pendingSystemPivot=false;
function activatePendingPivot(){if(pendingSystemPivot&&!local&&!universe&&selected>=0){pendingSystemPivot=false;lockSystemPivot();}}
function lockSystemPivot(){pendingSystemPivot=false;systemApproach=true;controls.enablePan=false;controls.target.copy(marker.position);controls.update();}
function leave(preserve=false){if(!local)return;const wasFree=controls.enablePan;const observer=camera.position.clone().multiplyScalar(1/LY_TO_SYSTEM).add(systemOriginLY);const pivot=controls.target.clone().multiplyScalar(1/LY_TO_SYSTEM).add(systemOriginLY);local.dispose();local=null;galaxy.points.scale.setScalar(1);galaxy.points.position.set(0,0,0);galaxy.points.material.uniforms.localSky.value=0;galaxy.points.visible=true;galaxy.glow.visible=true;marker.visible=selected>=0;enter.textContent='Enter system';target.hidden=true;controls.minDistance=.000001;controls.maxDistance=150000000;systemProjection(false);reset();if(selected>=0)select(selected);if(preserve){controls.target.copy(pivot);camera.position.copy(observer);systemProjection(false);if(wasFree){releaseSystemPivot();controls.update();}else lockSystemPivot();}}
function enterSystem(automatic=false){if(universe||local)return;pendingSystemPivot=false;const observer=camera.position.clone().sub(marker.position).multiplyScalar(LY_TO_SYSTEM);const pivot=controls.target.clone().sub(marker.position).multiplyScalar(LY_TO_SYSTEM);const s=galaxy.stars[selected];if(!s)return;// Use the same rendered anchor on entry and exit to avoid a positional jump.
 systemOriginLY.copy(marker.position);local=createSystemView(generateSystem(catalog,s.region,s.system,morphology,destination).system.id);scene.add(local.group);galaxy.points.visible=true;galaxy.glow.visible=false;marker.visible=false;details.hidden=true;enter.textContent='Back to galaxy';target.replaceChildren(new Option('System overview','-1'),...local.targets.map((x,i)=>new Option(x.label,String(i))));target.hidden=false;tracked=-1;epoch=performance.now();simulationTime=0;controls.minDistance=.02;controls.maxDistance=SYSTEM_EXIT_LY*LY_TO_SYSTEM*1.1;systemProjection(true);controls.target.set(0,0,0);camera.position.set(0,local.extent*1.6,local.extent*1.6);if(automatic){camera.position.copy(observer);controls.target.copy(pivot);}controls.enablePan=false;controls.update();systemApproach=false;}
enter.onclick=()=>{if(local)leave();else enterSystem();};
function trackedLimits(){
 if(!local||tracked<0)return null;
 const geometry=local.targets[tracked].mesh.geometry;
 if(!geometry.boundingSphere)geometry.computeBoundingSphere();
 return bodyNavigation(geometry.boundingSphere!.radius,local.extent);
}
target.onchange=()=>{
 if(!local)return;
 const direction=camera.position.clone().sub(controls.target).normalize();
 const distance=camera.position.distanceTo(controls.target);
 tracked=Number(target.value);
 if(tracked<0){controls.minDistance=.02;controls.target.set(0,0,0);camera.position.set(0,local.extent*1.6,local.extent*1.6);}
 else{
  const limits=trackedLimits()!;
  local.targets[tracked].mesh.getWorldPosition(last);
  controls.target.copy(last);controls.minDistance=limits.minimum;
  camera.position.copy(last).addScaledVector(direction,Math.max(limits.minimum,Math.min(distance,limits.initial)));
 }
 controls.update();
};
function select(i:number){
 if(universe)return;
 const s=galaxy.stars[i];if(!s)return;
 if(local)leave();
 selected=i;enter.disabled=false;
 const {system,star,physics}=generateSystem(catalog,s.region,s.system,morphology,destination);
 marker.position.fromBufferAttribute(galaxy.points.geometry.getAttribute('position'),i);
 marker.visible=true;focus.disabled=false;systemApproach=false;pendingSystemPivot=true;controls.enablePan=false;
 status.textContent='Region '+s.region+' · System '+s.system;
 const multiple=stellarMultiplicity(system.id);
 const planetary=planetarySystem(system.id);
 const belts=asteroidBelts(system.id);
 details.hidden=false;
 details.textContent=['Stars: '+multiple.count+' ('+['','Single','Binary','Triple'][multiple.count]+')','Class: '+physics.spectralClass+' V','Temperature: '+physics.temperature.toFixed(0)+' K','Mass: '+physics.massSolar.toFixed(2)+' M☉','Radius: '+(Number(star.radiusMetres)/1000).toFixed(0)+' km','Luminosity: '+physics.luminositySolar.toFixed(3)+' L☉','Lifetime: '+physics.lifetimeGyr.toFixed(2)+' Gyr','Habitable zone: '+physics.habitableInnerAU.toFixed(2)+'–'+physics.habitableOuterAU.toFixed(2)+' AU'].concat(multiple.count>1?['Inner separation: '+multiple.innerAU.toFixed(2)+' AU','Inner period: '+(multiple.innerPeriodSeconds/86400).toFixed(1)+' days',...multiple.stars.slice(1).map((s,i)=>'Companion '+(i+1)+': '+s.physics.spectralClass+' V · '+s.physics.massSolar.toFixed(2)+' M☉')]:[],multiple.count===3?['Outer separation: '+multiple.outerAU.toFixed(2)+' AU']:[]).concat(['Planets: '+planetary.planets.length,...planetary.planets.map((p,i)=>(i+1)+'. '+p.kind+' · '+p.semiMajorAU.toFixed(2)+' AU · '+p.massEarth.toFixed(1)+' M⊕ · '+p.equilibriumK.toFixed(0)+' K · e='+p.orbit.eccentricity.toFixed(2)+' · P='+(p.orbit.periodSeconds/86400).toFixed(1)+' d · Moons: '+p.satellites.moons.length+' · Rings: '+(p.satellites.rings?'Yes':'No'))]).concat(['Asteroid belts: '+belts.length,...belts.map((b,i)=>'Belt '+(i+1)+': '+b.kind+' · '+b.innerAU.toFixed(2)+'–'+b.outerAU.toFixed(2)+' AU · '+b.count+' bodies')]).join('\n');
}
function reset(){pendingSystemPivot=false;systemApproach=false;controls.enablePan=true;setUniverse(false);cosmicTarget=destination.index;controls.target.set(0,0,0);camera.position.set(0,100000,85000).normalize().multiplyScalar(overviewDistance(innerWidth/innerHeight)*destination.radiusLY/50000);controls.update();}
reset();
status.textContent=galaxy.stars.length.toLocaleString()+' catalogued systems · Seed 1477';
document.querySelector('#reset')!.addEventListener('click',()=>{if(local)leave();else reset();});
document.querySelector('#random')!.addEventListener('click',()=>select(Math.floor(Math.random()*galaxy.stars.length)));
focus.addEventListener('click',()=>{
 if(local||universe||selected<0)return;
 const direction=camera.position.clone().sub(controls.target).normalize();
 camera.position.copy(marker.position).addScaledVector(direction,300);lockSystemPivot();
});
const morphologySelect=document.querySelector<HTMLSelectElement>('#morphology')!;
function travel(index:number,shape?:GalaxyMorphology,preserve=false){
 const observer=camera.position.clone().add(galaxyOrigin);
 const pivot=controls.target.clone().add(galaxyOrigin);
 if(index===destination.index&&(!shape||shape===morphology)){if(local)leave();else reset();return;}
 if(!destinations[index])return;
 leave();enter.disabled=true;
 destination=destinations[index];morphology=shape??destination.morphology;
 morphologySelect.value=morphology;morphologySelect.disabled=index!==0;
 galaxyOrigin.copy(destinationVectors[index]);cosmic.setActive(index);
 galaxy.dispose();galaxy=new GalaxyRenderer(1477,1,morphology,destination);scene.add(galaxy.glow,galaxy.points);
 catalog=new Catalog(1477);details.hidden=true;selected=-1;marker.visible=false;focus.disabled=true;
 updateAppearance();updateDust();updateGlow();
 if(preserve){
  pendingSystemPivot=false;systemApproach=false;
  camera.position.copy(observer.sub(galaxyOrigin));controls.target.copy(pivot.sub(galaxyOrigin));
  setUniverse(false);controls.enabled=true;controls.enablePan=false;controls.update();
 }else reset();
 status.textContent='Galaxy '+index+' · '+morphology+' · '+galaxy.stars.length.toLocaleString()+' systems';
}
morphologySelect.addEventListener('change',()=>travel(0,morphologySelect.value as GalaxyMorphology));
const destinationSelect=document.createElement('select');destinationSelect.setAttribute('aria-label','Destination galaxy');
for(const g of destinations)destinationSelect.add(new Option('Galaxy '+g.index+' · '+g.morphology,String(g.index)));
const travelButton=document.createElement('button');travelButton.textContent='Travel to galaxy';
const homeButton=document.createElement('button');homeButton.textContent='Home galaxy';
 target.after(destinationSelect,travelButton,homeButton);
travelButton.onclick=()=>travel(Number(destinationSelect.value));
homeButton.onclick=()=>{destinationSelect.value='0';travel(0);};
function showDestination(index:number){const g=destinations[index];destinationSelect.value=String(index);details.hidden=false;details.textContent='Galaxy '+index+' · '+g.morphology+'\nDiameter: '+(2*g.radiusLY).toLocaleString()+' ly\nDistance: '+destinationVectors[index].distanceTo(cosmicObserver).toFixed(0)+' ly\nEnvironment: '+g.environment;}

const ray=new Raycaster(),pointer=new Vector2(),start=new Vector2();
let moved=false,active=new Set<number>();
let tapSlop=6;
let lastTapTime=-Infinity,lastTapX=0,lastTapY=0;
function releaseSystemPivot(){
 pendingSystemPivot=false;systemApproach=false;controls.enablePan=true;
 if(local){tracked=-1;target.value='-1';controls.minDistance=.02;return;}
 if(universe){cosmicTarget=-1;selected=-1;marker.visible=false;focus.disabled=true;enter.disabled=true;details.hidden=true;
 const direction=camera.getWorldDirection(new Vector3());
 const distance=Math.max(1,camera.position.distanceTo(controls.target));
 controls.target.copy(camera.position).addScaledVector(direction,distance);
 controls.update();status.textContent='Universe · Free navigation';return;}
 selected=-1;marker.visible=false;focus.disabled=true;enter.disabled=true;details.hidden=true;controls.enablePan=true;status.textContent='Galaxy · Free navigation';
}
// Free flight: rotate in place, translate along the view ray.
const flightDirection=new Vector3(),flightRight=new Vector3(),flightUp=new Vector3();
const flightPointers=new Map<number,Vector2>();
let flightScale=0,flightYaw=0,flightPitch=0,flightZoom=0,flightPanX=0,flightPanY=0;
function freeNavigation(){return controls.enablePan&&!pendingSystemPivot&&!systemApproach&&(!local||tracked<0)&&(!universe||cosmicTarget<0);}
function syncFlightMode(){
 const free=freeNavigation();
 if(free&&controls.enabled){controls.update();flightScale=Math.max(controls.minDistance,camera.position.distanceTo(controls.target));controls.enabled=false;}
 else if(!free&&!controls.enabled){controls.enabled=true;flightPointers.clear();flightYaw=flightPitch=flightZoom=flightPanX=flightPanY=0;flightScale=0;}
 return free;
}
function updateNavigationControls(){
 if(!syncFlightMode()){controls.update();return;}
 const yaw=flightYaw*.25,pitch=flightPitch*.25,zoom=flightZoom*.25,px=flightPanX*.25,py=flightPanY*.25;
 flightYaw-=yaw;flightPitch-=pitch;flightZoom-=zoom;flightPanX-=px;flightPanY-=py;
 camera.rotateOnWorldAxis(camera.up,yaw);camera.rotateX(pitch);
 camera.getWorldDirection(flightDirection);
 flightRight.set(1,0,0).applyQuaternion(camera.quaternion);flightUp.set(0,1,0).applyQuaternion(camera.quaternion);
 camera.position.addScaledVector(flightDirection,flightScale*zoom).addScaledVector(flightRight,flightScale*px).addScaledVector(flightUp,flightScale*py);
 controls.target.copy(camera.position).addScaledVector(flightDirection,flightScale);
}
renderer.domElement.addEventListener('wheel',e=>{
 if(!syncFlightMode())return;e.preventDefault();
 flightZoom+=Math.max(-.35,Math.min(.35,-e.deltaY*(e.deltaMode===1?.04:e.deltaMode===2?.5:.0015)));
},{capture:true,passive:false});
renderer.domElement.addEventListener('pointerdown',e=>{
 if(!syncFlightMode())return;
 flightPointers.set(e.pointerId,new Vector2(e.clientX,e.clientY));renderer.domElement.setPointerCapture(e.pointerId);
},{capture:true});
renderer.domElement.addEventListener('pointermove',e=>{
 if(!freeNavigation())return;const p=flightPointers.get(e.pointerId);if(!p)return;
 const dx=e.clientX-p.x,dy=e.clientY-p.y,h=Math.max(1,renderer.domElement.clientHeight);
 if(flightPointers.size===1){if(e.pointerType==='mouse'&&(e.buttons&2)){flightPanX-=dx/h;flightPanY+=dy/h;}else{flightYaw-=2*Math.PI*dx/h;flightPitch-=2*Math.PI*dy/h;}}
 else if(flightPointers.size===2){const other=[...flightPointers.entries()].find(([id])=>id!==e.pointerId)![1];const before=p.distanceTo(other);const after=Math.hypot(e.clientX-other.x,e.clientY-other.y);if(before>0&&after>0)flightZoom+=Math.max(-.35,Math.min(.35,Math.log(after/before)));flightPanX-=dx/(2*h);flightPanY+=dy/(2*h);}
 p.set(e.clientX,e.clientY);
},{capture:true});
function endFlightPointer(e:PointerEvent){flightPointers.delete(e.pointerId);}
renderer.domElement.addEventListener('pointerup',endFlightPointer,{capture:true});
renderer.domElement.addEventListener('pointercancel',endFlightPointer,{capture:true});
renderer.domElement.addEventListener('lostpointercapture',endFlightPointer);
const pickVector=new Vector3();
function* projectedStars(rect:DOMRect){
 const positions=galaxy.points.geometry.getAttribute('position');
 for(let i=0;i<positions.count;i++){
  pickVector.fromBufferAttribute(positions,i).project(camera);
  yield {index:i,x:(pickVector.x+1)*rect.width/2,y:(1-pickVector.y)*rect.height/2,z:pickVector.z};
 }
}
renderer.domElement.addEventListener('wheel',activatePendingPivot,{capture:true,passive:true});
renderer.domElement.addEventListener('pointerdown',e=>{if(active.size>0)activatePendingPivot();},{capture:true});
renderer.domElement.addEventListener('pointermove',e=>{if(active.has(e.pointerId)&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>tapSlop)activatePendingPivot();},{capture:true});
renderer.domElement.addEventListener('pointerdown',e=>{active.add(e.pointerId);if(active.size===1){tapSlop=e.pointerType==='touch'?10:5;start.set(e.clientX,e.clientY);moved=false;}else moved=true;});
renderer.domElement.addEventListener('pointermove',e=>{if(active.has(e.pointerId)&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>tapSlop)moved=true;});
renderer.domElement.addEventListener('pointercancel',e=>{active.delete(e.pointerId);moved=true;});
renderer.domElement.addEventListener('pointerup',e=>{
 if(!active.delete(e.pointerId)||moved||active.size||e.button!==0||Math.hypot(e.clientX-start.x,e.clientY-start.y)>tapSlop)return;
 const now=performance.now();
 if(now-lastTapTime<320&&Math.hypot(e.clientX-lastTapX,e.clientY-lastTapY)<24){lastTapTime=-Infinity;releaseSystemPivot();return;}
 lastTapTime=now;lastTapX=e.clientX;lastTapY=e.clientY;
 const rect=renderer.domElement.getBoundingClientRect();
 pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
 camera.updateMatrixWorld(true);ray.setFromCamera(pointer,camera);
 if(local){if(!local.group.visible)return;const hit=ray.intersectObjects(local.targets.map(t=>t.mesh))[0];if(hit){target.value=String(local.targets.findIndex(t=>t.mesh===hit.object));target.onchange?.(new Event('change'));}return;}
 // At overview distances select the galaxy as a whole before individual stars.
 const observer=camera.position.clone().add(galaxyOrigin);
 const wholeGalaxy=universe||camera.position.length()>destination.radiusLY*2;
 if(!wholeGalaxy){
  const picked=pickScreenPoint(projectedStars(rect),e.clientX-rect.left,e.clientY-rect.top,e.pointerType==='touch'?7:4);
  if(picked>=0){if(picked!==selected||(!pendingSystemPivot&&!systemApproach))select(picked);return;}
 }
 const direction=new Vector3();let best=-1,score=-Infinity;
 for(const g of destinations){
  if(g.index===destination.index&&!wholeGalaxy)continue;
  if(g.index!==destination.index&&!cosmic.points.visible)continue;
  direction.copy(destinationVectors[g.index]).sub(observer);
  const distance=direction.length();if(distance<=0)continue;
  const dot=direction.normalize().dot(ray.ray.direction);
  const tolerance=Math.max(.012,Math.atan2(g.radiusLY,distance));
  if(dot>=Math.cos(tolerance)&&dot>score){score=dot;best=g.index;}
 }
 if(best>=0){
  showDestination(best);pendingSystemPivot=false;systemApproach=false;selected=-1;marker.visible=false;focus.disabled=true;enter.disabled=true;details.hidden=true;
  cosmicTarget=best;controls.enablePan=false;controls.enabled=true;
  controls.target.copy(destinationVectors[best]).sub(galaxyOrigin);controls.update();
  status.textContent='Galaxy '+best+' locked';
 }

});
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}
const quality=document.querySelector<HTMLSelectElement>('#quality')!;
const cosmicEnabled=document.querySelector<HTMLInputElement>('#cosmic-enabled')!;
const cosmicBrightness=document.querySelector<HTMLInputElement>('#cosmic-brightness')!;
const cosmicSize=document.querySelector<HTMLInputElement>('#cosmic-size')!;
function updateCosmic(){
 for(const input of [cosmicBrightness,cosmicSize]){document.querySelector<HTMLOutputElement>('#'+input.id+'-value')!.value=input.value+'%';input.disabled=!cosmicEnabled.checked;}
 cosmic.setAppearance(cosmicEnabled.checked,Number(cosmicBrightness.value)/100,Number(cosmicSize.value)/100,quality.value!=='eco');
}
function updateQuality(){renderer.setPixelRatio(Math.min(devicePixelRatio,quality.value==='eco'?1:quality.value==='ultra'?3:2));resize();updateCosmic();}
quality.onchange=updateQuality;
for(const input of [cosmicEnabled,cosmicBrightness,cosmicSize])input.addEventListener('input',updateCosmic);
document.querySelector('#settings-reset')!.addEventListener('click',()=>{quality.value='balanced';cosmicEnabled.checked=cosmicEnabled.defaultChecked;cosmicBrightness.value=cosmicBrightness.defaultValue;cosmicSize.value=cosmicSize.defaultValue;updateQuality();});
window.addEventListener('resize',resize);updateQuality();reset();
const zoomDistance=document.querySelector<HTMLOutputElement>('#zoom-distance')!;
const zoomFill=document.querySelector<HTMLElement>('#zoom-fill')!;
const zoomLevel=document.querySelector<HTMLElement>('#zoom-level')!;
function updateZoomIndicator(){
 const metres=camera.position.distanceTo(controls.target)*(local?LOCAL_METRES_PER_UNIT:Number(LIGHT_YEAR));
 const ly=Number(LIGHT_YEAR),au=Number(AU);
 const [value,unit]:[number,string]=metres>=ly?[metres/ly,'ly']:metres>=au*.01?[metres/au,'AU']:metres>=1000?[metres/1000,'km']:[metres,'m'];
 const label='Zoom: '+value.toLocaleString('en-US',{maximumSignificantDigits:5})+' '+unit;
 if(zoomDistance.value!==label)zoomDistance.value=label;
 const progress=Math.max(0,Math.min(1,(24-Math.log10(Math.max(1,metres)))/24));
 zoomFill.style.width=(progress*100)+'%';
 const level=universe?'Universe':local?(tracked>=0?'Body':'System'):'Galaxy';
 if(zoomLevel.textContent!==level)zoomLevel.textContent=level;
}
renderer.setAnimationLoop(()=>{if(local){const now=performance.now();simulationTime+=Math.min(now-epoch,250)*86.4*Number(speed.value);epoch=now;const visibleNow=camera.position.length()<12000||tracked>=0;if(visibleNow){if(!local.group.visible)local.refresh(simulationTime,now);else local.update(simulationTime,now,quality.value==='eco'?100:quality.value==='ultra'?0:33);}if(tracked>=0){const next=local.targets[tracked].mesh.getWorldPosition(new Vector3());camera.position.add(next.clone().sub(last));controls.target.copy(next);last.copy(next);}}if(!local&&!universe&&systemApproach&&selected>=0)controls.target.copy(marker.position);else if(local&&tracked<0&&!controls.enablePan)controls.target.set(0,0,0);updateNavigationControls();
 if(local&&tracked>=0&&camera.position.distanceTo(controls.target)>trackedLimits()!.release){tracked=-1;target.value='-1';controls.minDistance=.02;controls.target.set(0,0,0);}
 if(local&&tracked<0&&camera.position.length()>SYSTEM_EXIT_LY*LY_TO_SYSTEM){leave(true);}
 if(!local&&!universe&&selected>=0&&systemApproach&&camera.position.distanceTo(marker.position)<=SYSTEM_ENTRY_LY){enterSystem(true);}
 if(!local){
  const activeDistance=camera.position.length();
  if(!universe&&((cosmicTarget>=0&&cosmicTarget!==destination.index&&!controls.enablePan)||projectedDiameter(destination.radiusLY,activeDistance,innerHeight)<8)){const locked=!controls.enablePan;setUniverse(true);pendingSystemPivot=false;systemApproach=false;controls.enablePan=!locked;if(!locked)cosmicTarget=-1;status.textContent=locked?'Universe · Galaxy locked':'Universe · Free navigation';}
  if(universe&&cosmicTarget>=0){const distance=camera.position.clone().add(galaxyOrigin).distanceTo(destinationVectors[cosmicTarget]);if(projectedDiameter(destinations[cosmicTarget].radiusLY,distance,innerHeight)>=12){if(cosmicTarget===destination.index)setUniverse(false);else {const index=cosmicTarget;travel(index,undefined,true);cosmicTarget=index;controls.enablePan=false;controls.target.set(0,0,0);controls.update();}}}
 }
 // Blend in CSS pixel space; retain the detailed galaxy below the fade
 // range until the lower hysteresis threshold is crossed.
 const apparent=local?Infinity:projectedDiameter(destination.radiusLY,camera.position.length(),innerHeight);
 const t=local?1:universe?0:Math.max(0,Math.min(1,(apparent-12)/52));
 const galaxyBlend=t*t*(3-2*t);
 galaxy.setLodOpacity(galaxyBlend);
 cosmic.setActive(destination.index);cosmic.setActiveBlend(galaxyBlend);
 galaxy.setGlow(glowEnabled.checked&&quality.value!=='eco',Number(glowStrength.value)/100,camera.position.distanceTo(controls.target),renderer.getPixelRatio());marker.scale.setScalar(Math.max(2,camera.position.distanceTo(marker.position)*.012));cosmicObserver.copy(camera.position);if(local){const star=galaxy.stars[selected];const observer=add(add(destination.origin,star.position),displacement([camera.position.x,camera.position.y,camera.position.z],LOCAL_METRES_PER_UNIT));cosmicObserver.set(...renderVector(observer,Number(LIGHT_YEAR)));}else cosmicObserver.add(galaxyOrigin);cosmic.update(camera.position,renderer.domElement.height,cosmicObserver);systemProxy.visible=false;if(local){const d=camera.position.length();const blend=Math.max(0,Math.min(1,(d-3000)/9000));systemProxy.visible=blend>0;const geometry=galaxy.points.geometry;
 const starPixels=galaxy.points.material.uniforms.pointSize.value*Math.sqrt(geometry.getAttribute('brightness').getX(selected))*geometry.getAttribute('starSize').getX(selected);
 const pixelRadius=starPixels*.5;
 const proxyRadius=d*Math.tan(camera.fov*Math.PI/360)*2*pixelRadius/Math.max(1,renderer.domElement.height);
 systemProxy.scale.setScalar(Math.max(.000001,proxyRadius));systemProxy.material.opacity=blend;local.group.visible=blend<1;}if(local){galaxy.points.material.uniforms.localSky.value=1;galaxy.points.material.uniforms.skyObserver.value.copy(cosmicObserver).sub(galaxyOrigin);galaxy.points.material.uniforms.skyOrigin.value.copy(systemOriginLY);galaxy.points.frustumCulled=false;}else{galaxy.points.material.uniforms.localSky.value=0;galaxy.points.frustumCulled=true;}if(local||universe)galaxy.glow.visible=false;
 camera.updateMatrixWorld();selectionHUD.style.display='none';if(!local&&!universe&&selected>=0){projectedSelection.copy(marker.position).project(camera);const distance=camera.position.distanceTo(marker.position);if(projectedSelection.z>=-1&&projectedSelection.z<=1&&Math.abs(projectedSelection.x)<1&&Math.abs(projectedSelection.y)<1){selectionHUD.style.display='block';selectionHUD.style.left=((projectedSelection.x+1)*innerWidth/2)+'px';selectionHUD.style.top=((1-projectedSelection.y)*innerHeight/2)+'px';selectionHUD.style.opacity=String(Math.max(0,Math.min(1,(distance-4)/20)));selectionLabel.textContent='System '+galaxy.stars[selected].system;}}
 updateZoomIndicator();renderLocalFrame();});
