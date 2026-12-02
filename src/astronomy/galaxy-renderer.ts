import type {GalaxyMorphology,generateGalaxy} from './galaxy.ts';
import {BufferGeometry,Float32BufferAttribute,Points,ShaderMaterial,AdditiveBlending,Color,Vector3} from 'three';
import {sampleGalaxy,projectStars,type StarSample} from './galaxy-view.ts';
import {ZERO,LIGHT_YEAR,type Position} from './coordinates.ts';
import {stellarProperties} from './stellar-properties.ts';
import {galacticAppearance} from './galactic-appearance.ts';
import {dustDensity} from './interstellar-dust.ts';
export class GalaxyRenderer {
 readonly stars:StarSample[];
 readonly glow:Points<BufferGeometry,ShaderMaterial>;
 readonly points:Points<BufferGeometry,ShaderMaterial>;
 constructor(seed:number,stride=1,morphology:GalaxyMorphology='spiral',destination?:Parameters<typeof generateGalaxy>[2]){
  this.stars=sampleGalaxy(seed,stride,morphology,destination);
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(projectStars(this.stars),3));
  const colors=new Float32Array(this.stars.length*3);
  const brightness=new Float32Array(this.stars.length);
  const opacity=new Float32Array(this.stars.length),sizes=new Float32Array(this.stars.length);
  const galaxyId=destination&&destination.index!==0?'universe/'+seed+'/galaxy/'+destination.index:'universe/'+seed+'/galaxy/'+(morphology==='spiral'?'0':morphology);
  const densities=new Float32Array(this.stars.length);
  const coreWeights=new Float32Array(this.stars.length),edgeWeights=new Float32Array(this.stars.length);
  const positions=geometry.getAttribute('position');
  this.stars.forEach((s,i)=>{
   const p=stellarProperties(s.id);
   const c=new Color().setRGB(...p.rgb);
   // Enhance chromatic contrast for unresolved stars at galactic scale.
   const warm=new Color(0xff8040), cool=new Color(0x639dff);
   const tint=p.temperature<5000?warm:p.temperature>7500?cool:new Color(0xfff0d8);
   c.lerp(tint,.65);
   brightness[i]=Math.max(.8,Math.min(2.4,Math.log2(1+p.luminosity)*.65));
   const radius=Math.hypot(positions.getX(i),positions.getY(i),positions.getZ(i));
   const profile=galacticAppearance(radius);
   coreWeights[i]=Math.exp(-Math.pow(radius/5500,2));
   edgeWeights[i]=Math.pow(Math.max(0,Math.min(1,(radius-39000)/9000)),2);
   c.lerp(new Color(0xffc078),profile.warmth);
   const dust=(morphology==='spiral'?1:0)*dustDensity(galaxyId,positions.getX(i),positions.getY(i),positions.getZ(i));
   densities[i]=dust;
   opacity[i]=profile.opacity;sizes[i]=profile.size;
   colors.set([c.r,c.g,c.b],i*3);
  });
  geometry.setAttribute('starColor',new Float32BufferAttribute(colors,3));
  geometry.setAttribute('brightness',new Float32BufferAttribute(brightness,1));
  geometry.setAttribute('starOpacity',new Float32BufferAttribute(opacity,1));
  geometry.setAttribute('starSize',new Float32BufferAttribute(sizes,1));
  geometry.setAttribute('dustDensity',new Float32BufferAttribute(densities,1));
  geometry.setAttribute('coreWeight',new Float32BufferAttribute(coreWeights,1));
  geometry.setAttribute('edgeWeight',new Float32BufferAttribute(edgeWeights,1));
  const material=new ShaderMaterial({
   uniforms:{lodOpacity:{value:1},localSky:{value:0},skyObserver:{value:new Vector3()},skyOrigin:{value:new Vector3()},pointSize:{value:4.0},saturation:{value:1},exposure:{value:1},coreBoost:{value:1},edgeFade:{value:1},dustStrength:{value:1},dustDebug:{value:0}},
   vertexShader:'attribute float coreWeight; attribute float edgeWeight; uniform float saturation; uniform float exposure; uniform float coreBoost; uniform float edgeFade; attribute float dustDensity; uniform float dustStrength; uniform float dustDebug; attribute vec3 starColor; attribute float brightness; attribute float starOpacity; attribute float starSize; varying float vOpacity; varying vec3 vColor; varying float vBrightness; uniform float pointSize; uniform float localSky; uniform vec3 skyObserver; uniform vec3 skyOrigin; void main(){vColor=starColor; vBrightness=brightness; float transmission=exp(-3.8*dustDensity*dustStrength); vOpacity=(1.0-.94*coreWeight)*(1.0-.88*edgeWeight*edgeFade)*transmission*exposure*mix(1.0,coreBoost,coreWeight); vColor=mix(vec3(dot(vColor,vec3(.2126,.7152,.0722))),vColor,saturation); vColor=mix(vColor,vec3(.56,.26,.13),.35*(1.0-transmission)); if(dustDebug>0.5){vColor=mix(vec3(.03,.12,.35),vec3(1.,.35,.04),sqrt(dustDensity)); vOpacity=.12+.88*sqrt(dustDensity);} if(localSky>0.5){vec3 delta=position-skyObserver; if(length(position-skyOrigin)<0.00001){vOpacity=0.0;} gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*normalize(delta)*10000000.0,1.0);}else{gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);} gl_PointSize=pointSize*sqrt(brightness)*starSize;}',
   fragmentShader:'uniform float lodOpacity; varying float vOpacity; varying vec3 vColor; varying float vBrightness; void main(){float r=length(gl_PointCoord-vec2(0.5))*2.0; if(r>1.0)discard; gl_FragColor=vec4(vColor,lodOpacity*vOpacity*min(.8,(.45+.2*vBrightness)*exp(-2.8*r*r)*(1.0-r)));}',
   transparent:true,depthWrite:false,blending:AdditiveBlending
  });
  this.points=new Points(geometry,material);
  const glowMaterial=new ShaderMaterial({
   uniforms:{lodOpacity:material.uniforms.lodOpacity,strength:{value:.65},saturation:material.uniforms.saturation,exposure:material.uniforms.exposure,coreBoost:material.uniforms.coreBoost,edgeFade:material.uniforms.edgeFade,dustStrength:material.uniforms.dustStrength,scale:{value:1},pixelRatio:{value:1}},
   vertexShader:'attribute float coreWeight; attribute float edgeWeight; uniform float saturation; uniform float exposure; uniform float coreBoost; uniform float edgeFade; attribute vec3 starColor; attribute float brightness; attribute float starOpacity; attribute float dustDensity; uniform float dustStrength; uniform float scale; uniform float pixelRatio; varying vec3 vColor; varying float vLight; void main(){vColor=starColor; vColor=mix(vec3(dot(vColor,vec3(.2126,.7152,.0722))),vColor,saturation); vLight=(1.0-.94*coreWeight)*(1.0-.88*edgeWeight*edgeFade)*exposure*mix(1.0,coreBoost,coreWeight)*sqrt(brightness)*exp(-3.8*dustDensity*dustStrength); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_PointSize=18.0*pixelRatio*scale;}',
   fragmentShader:'uniform float lodOpacity; uniform float strength; varying vec3 vColor; varying float vLight; void main(){float r=length(gl_PointCoord-vec2(.5))*2.0; if(r>=1.0)discard; float a=exp(-5.0*r*r)*pow(1.0-r,2.0); gl_FragColor=vec4(vColor,a*vLight*strength*.055*lodOpacity);}',
   transparent:true,depthWrite:false,blending:AdditiveBlending
  });
  this.glow=new Points(geometry,glowMaterial);
  this.glow.renderOrder=-1;this.points.renderOrder=1;
 }
 setLodOpacity(value:number){this.points.material.uniforms.lodOpacity.value=value;}
 setDust(enabled:boolean,strength:number,debug:boolean){
  this.points.material.uniforms.dustStrength.value=enabled?Math.max(0,Math.min(3,strength)):0;
  this.points.material.uniforms.dustDebug.value=debug?1:0;
 }
 setAppearance(size:number,saturation:number,exposure:number,core:number,edge:number){
  const u=this.points.material.uniforms;
  u.pointSize.value=size;u.saturation.value=saturation;u.exposure.value=exposure;u.coreBoost.value=core;u.edgeFade.value=edge;
 }
 setGlow(enabled:boolean,strength:number,distance:number,pixelRatio:number){
  const fade=Math.max(0,Math.min(1,(distance-3000)/22000));
  this.glow.visible=enabled&&fade>0&&this.points.material.uniforms.dustDebug.value===0;
  this.glow.material.uniforms.strength.value=Math.max(0,Math.min(2,strength))*fade;
  this.glow.material.uniforms.scale.value=.6+.4*fade;
  this.glow.material.uniforms.pixelRatio.value=pixelRatio;
 }
 rebase(observer:Position=ZERO,metresPerUnit=Number(LIGHT_YEAR)){
  this.points.geometry.setAttribute('position',new Float32BufferAttribute(projectStars(this.stars,observer,metresPerUnit),3));
  this.points.geometry.computeBoundingSphere();
 }
 dispose(){this.glow.removeFromParent();this.glow.material.dispose();this.points.removeFromParent();this.points.geometry.dispose();this.points.material.dispose();}
}
