import {BufferGeometry,Float32BufferAttribute,Points,ShaderMaterial,AdditiveBlending,Color} from 'three';
import {sampleGalaxy,projectStars,type StarSample} from './galaxy-view.ts';
import {ZERO,LIGHT_YEAR,type Position} from './coordinates.ts';
import {stellarProperties} from './stellar-properties.ts';
export class GalaxyRenderer {
 readonly stars:StarSample[];
 readonly points:Points<BufferGeometry,ShaderMaterial>;
 constructor(seed:number,stride=1){
  this.stars=sampleGalaxy(seed,stride);
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(projectStars(this.stars),3));
  const colors=new Float32Array(this.stars.length*3);
  const brightness=new Float32Array(this.stars.length);
  this.stars.forEach((s,i)=>{
   const p=stellarProperties(s.id);
   const c=new Color().setRGB(...p.rgb);
   brightness[i]=Math.max(.25,Math.min(3,Math.log2(1+p.luminosity)*.65));
   colors.set([c.r,c.g,c.b],i*3);
  });
  geometry.setAttribute('starColor',new Float32BufferAttribute(colors,3));
  geometry.setAttribute('brightness',new Float32BufferAttribute(brightness,1));
  const material=new ShaderMaterial({
   uniforms:{pointSize:{value:2.5}},
   vertexShader:'attribute vec3 starColor; attribute float brightness; varying vec3 vColor; varying float vBrightness; uniform float pointSize; void main(){vColor=starColor; vBrightness=brightness; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_PointSize=pointSize*sqrt(brightness);}',
   fragmentShader:'varying vec3 vColor; varying float vBrightness; void main(){float r=length(gl_PointCoord-vec2(0.5))*2.0; if(r>1.0)discard; gl_FragColor=vec4(vColor,min(1.0,vBrightness*exp(-5.0*r*r)*(1.0-r)));}',
   transparent:true,depthWrite:false,blending:AdditiveBlending
  });
  this.points=new Points(geometry,material);
 }
 rebase(observer:Position=ZERO,metresPerUnit=Number(LIGHT_YEAR)){
  this.points.geometry.setAttribute('position',new Float32BufferAttribute(projectStars(this.stars,observer,metresPerUnit),3));
  this.points.geometry.computeBoundingSphere();
 }
 dispose(){this.points.removeFromParent();this.points.geometry.dispose();this.points.material.dispose();}
}
