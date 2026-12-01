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
controls.enableDamping=true;controls.minDistance=2;controls.maxDistance=800000;
let morphology:GalaxyMorphology='spiral';
let galaxy=new GalaxyRenderer(1477);
scene.add(galaxy.glow,galaxy.points);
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
const status=document.querySelector<HTMLDivElement>('#status')!;
const details=document.querySelector<HTMLDivElement>('#stellar-details')!;
const focus=document.querySelector<HTMLButtonElement>('#focus')!;
const marker=new Mesh(new SphereGeometry(1,12,8),new MeshBasicMaterial({color:0xffcc66,wireframe:true}));
marker.visible=false;scene.add(marker);
let selected=-1;
function select(i:number){
 const s=galaxy.stars[i];if(!s)return;
 selected=i;
 const {system,star,physics}=generateSystem(catalog,s.region,s.system,morphology);
 marker.position.fromBufferAttribute(galaxy.points.geometry.getAttribute('position'),i);
 marker.visible=true;focus.disabled=false;
 status.textContent='Region '+s.region+' · System '+s.system;
 const multiple=stellarMultiplicity(system.id);
 const planetary=planetarySystem(system.id);
 const belts=asteroidBelts(system.id);
 details.hidden=false;
 details.textContent=['Stars: '+multiple.count+' ('+['','Single','Binary','Triple'][multiple.count]+')','Class: '+physics.spectralClass+' V','Temperature: '+physics.temperature.toFixed(0)+' K','Mass: '+physics.massSolar.toFixed(2)+' M☉','Radius: '+(Number(star.radiusMetres)/1000).toFixed(0)+' km','Luminosity: '+physics.luminositySolar.toFixed(3)+' L☉','Lifetime: '+physics.lifetimeGyr.toFixed(2)+' Gyr','Habitable zone: '+physics.habitableInnerAU.toFixed(2)+'–'+physics.habitableOuterAU.toFixed(2)+' AU'].concat(multiple.count>1?['Inner separation: '+multiple.innerAU.toFixed(2)+' AU','Inner period: '+(multiple.innerPeriodSeconds/86400).toFixed(1)+' days',...multiple.stars.slice(1).map((s,i)=>'Companion '+(i+1)+': '+s.physics.spectralClass+' V · '+s.physics.massSolar.toFixed(2)+' M☉')]:[],multiple.count===3?['Outer separation: '+multiple.outerAU.toFixed(2)+' AU']:[]).concat(['Planets: '+planetary.planets.length,...planetary.planets.map((p,i)=>(i+1)+'. '+p.kind+' · '+p.semiMajorAU.toFixed(2)+' AU · '+p.massEarth.toFixed(1)+' M⊕ · '+p.equilibriumK.toFixed(0)+' K · e='+p.orbit.eccentricity.toFixed(2)+' · P='+(p.orbit.periodSeconds/86400).toFixed(1)+' d · Moons: '+p.satellites.moons.length+' · Rings: '+(p.satellites.rings?'Yes':'No'))]).concat(['Asteroid belts: '+belts.length,...belts.map((b,i)=>'Belt '+(i+1)+': '+b.kind+' · '+b.innerAU.toFixed(2)+'–'+b.outerAU.toFixed(2)+' AU · '+b.count+' bodies')]).join('\n');
}
function reset(){controls.target.set(0,0,0);camera.position.set(0,100000,85000).normalize().multiplyScalar(overviewDistance(innerWidth/innerHeight));controls.update();}
reset();
status.textContent=galaxy.stars.length.toLocaleString()+' catalogued systems · Seed 1477';
document.querySelector('#reset')!.addEventListener('click',reset);
document.querySelector('#random')!.addEventListener('click',()=>select(Math.floor(Math.random()*galaxy.stars.length)));
focus.addEventListener('click',()=>{
 if(selected<0)return;
 const direction=camera.position.clone().sub(controls.target).normalize();
 controls.target.copy(marker.position);camera.position.copy(marker.position).addScaledVector(direction,300);controls.update();
});
const morphologySelect=document.querySelector<HTMLSelectElement>('#morphology')!;
morphologySelect.addEventListener('change',()=>{
 morphology=morphologySelect.value as GalaxyMorphology;
 const next=new GalaxyRenderer(1477,1,morphology);
 galaxy.dispose();galaxy=next;scene.add(galaxy.glow,galaxy.points);
 catalog=new Catalog(1477);details.hidden=true;selected=-1;marker.visible=false;focus.disabled=true;
 updateAppearance();updateDust();updateGlow();reset();
 status.textContent=galaxy.stars.length.toLocaleString()+' catalogued systems · '+morphology+' · Seed 1477';
});
const ray=new Raycaster(),pointer=new Vector2(),start=new Vector2();
let moved=false,active=new Set<number>();
renderer.domElement.addEventListener('pointerdown',e=>{active.add(e.pointerId);if(active.size===1){start.set(e.clientX,e.clientY);moved=false;}else moved=true;});
renderer.domElement.addEventListener('pointermove',e=>{if(active.has(e.pointerId)&&start.distanceTo(new Vector2(e.clientX,e.clientY))>6)moved=true;});
renderer.domElement.addEventListener('pointercancel',e=>{active.delete(e.pointerId);moved=true;});
renderer.domElement.addEventListener('pointerup',e=>{
 active.delete(e.pointerId);if(moved||active.size)return;
 const rect=renderer.domElement.getBoundingClientRect();
 pointer.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
 ray.setFromCamera(pointer,camera);
 ray.params.Points!.threshold=Math.max(2,camera.position.distanceTo(controls.target)*.004);
 const hit=ray.intersectObject(galaxy.points)[0];if(hit?.index!==undefined)select(hit.index);
});
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}
window.addEventListener('resize',resize);resize();reset();
renderer.setAnimationLoop(()=>{controls.update();galaxy.setGlow(glowEnabled.checked,Number(glowStrength.value)/100,camera.position.distanceTo(controls.target),renderer.getPixelRatio());marker.scale.setScalar(Math.max(2,camera.position.distanceTo(marker.position)*.012));renderer.render(scene,camera);});
