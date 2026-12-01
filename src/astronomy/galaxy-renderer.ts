import {BufferGeometry,Float32BufferAttribute,Points,ShaderMaterial,AdditiveBlending,Color} from 'three';
import {sampleGalaxy,projectStars,type StarSample} from './galaxy-view.ts';
import {ZERO,LIGHT_YEAR,type Position} from './coordinates.ts';
import {stellarProperties} from './stellar-properties.ts';
import {galacticAppearance} from './galactic-appearance.ts';
import {dustDensity} from './interstellar-dust.ts';
export class GalaxyRenderer {
 readonly stars:StarSample[];
 readonly points:Points<BufferGeometry,ShaderMaterial>;
 constructor(seed:number,stride=1){
  this.stars=sampleGalaxy(seed,stride);
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(projectStars(this.stars),3));
  const colors=new Float32Array(this.stars.length*3);
  const brightness=new Float32Array(this.stars.length);
  const opacity=new Float32Array(this.stars.length),sizes=new Float32Array(this.stars.length);
  const galaxyId='universe/'+seed+'/galaxy/0';
  const densities=new Float32Array(this.stars.length);
  const positions=geometry.getAttribute('position');
  this.stars.forEach((s,i)=>{
   const p=stellarProperties(s.id);
   const c=new Color().setRGB(...p.rgb);
   // Enhance chromatic contrast for unresolved stars at galactic scale.
   const warm=new Color(0xff8040), cool=new Color(0x639dff);
   const tint=p.temperature<5000?warm:p.temperature>7500?cool:new Color(0xfff0d8);
   c.lerp(tint,.65);
   brightness[i]=Math.max(.8,Math.min(2.4,Math.log2(1+p.luminosity)*.65));
   const profile=galacticAppearance(Math.hypot(positions.getX(i),positions.getY(i),positions.getZ(i)));
   c.lerp(new Color(0xffc078),profile.warmth);
   const dust=dustDensity(galaxyId,positions.getX(i),positions.getY(i),positions.getZ(i));
   densities[i]=dust;
   opacity[i]=profile.opacity;sizes[i]=profile.size;
   colors.set([c.r,c.g,c.b],i*3);
  });
  geometry.setAttribute('starColor',new Float32BufferAttribute(colors,3));
  geometry.setAttribute('brightness',new Float32BufferAttribute(brightness,1));
  geometry.setAttribute('starOpacity',new Float32BufferAttribute(opacity,1));
  geometry.setAttribute('starSize',new Float32BufferAttribute(sizes,1));
  geometry.setAttribute('dustDensity',new Float32BufferAttribute(densities,1));
  const material=new ShaderMaterial({
   uniforms:{pointSize:{value:4.0},dustStrength:{value:1},dustDebug:{value:0}},
   vertexShader:'attribute float dustDensity; uniform float dustStrength; uniform float dustDebug; attribute vec3 starColor; attribute float brightness; attribute float starOpacity; attribute float starSize; varying float vOpacity; varying vec3 vColor; varying float vBrightness; uniform float pointSize; void main(){vColor=starColor; vBrightness=brightness; float transmission=exp(-3.8*dustDensity*dustStrength); vOpacity=starOpacity*transmission; vColor=mix(vColor,vec3(.56,.26,.13),.35*(1.0-transmission)); if(dustDebug>0.5){vColor=mix(vec3(.03,.12,.35),vec3(1.,.35,.04),sqrt(dustDensity)); vOpacity=.12+.88*sqrt(dustDensity);} gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_PointSize=pointSize*sqrt(brightness)*starSize;}',
   fragmentShader:'varying float vOpacity; varying vec3 vColor; varying float vBrightness; void main(){float r=length(gl_PointCoord-vec2(0.5))*2.0; if(r>1.0)discard; gl_FragColor=vec4(vColor,vOpacity*min(.8,(.45+.2*vBrightness)*exp(-2.8*r*r)*(1.0-r)));}',
   transparent:true,depthWrite:false,blending:AdditiveBlending
  });
  this.points=new Points(geometry,material);
 }
 setDust(enabled:boolean,strength:number,debug:boolean){
  this.points.material.uniforms.dustStrength.value=enabled?Math.max(0,Math.min(3,strength)):0;
  this.points.material.uniforms.dustDebug.value=debug?1:0;
 }
 rebase(observer:Position=ZERO,metresPerUnit=Number(LIGHT_YEAR)){
  this.points.geometry.setAttribute('position',new Float32BufferAttribute(projectStars(this.stars,observer,metresPerUnit),3));
  this.points.geometry.computeBoundingSphere();
 }
 dispose(){this.points.removeFromParent();this.points.geometry.dispose();this.points.material.dispose();}
}
