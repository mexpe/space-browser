import {BufferGeometry,Float32BufferAttribute,Points,ShaderMaterial,AdditiveBlending,Color} from 'three';
import {sampleGalaxy,projectStars,type StarSample} from './galaxy-view.ts';
import {ZERO,LIGHT_YEAR,type Position} from './coordinates.ts';
export class GalaxyRenderer {
 readonly stars:StarSample[];
 readonly points:Points<BufferGeometry,ShaderMaterial>;
 constructor(seed:number,stride=1){
  this.stars=sampleGalaxy(seed,stride);
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(projectStars(this.stars),3));
  const colors=new Float32Array(this.stars.length*3);
  this.stars.forEach((s,i)=>{
   const c=new Color(s.region<64?0xffd5a0:s.system%7===0?0xffe6bf:0xb3caff);
   colors.set([c.r,c.g,c.b],i*3);
  });
  geometry.setAttribute('starColor',new Float32BufferAttribute(colors,3));
  const material=new ShaderMaterial({
   uniforms:{pointSize:{value:2.5}},
   vertexShader:'attribute vec3 starColor; varying vec3 vColor; uniform float pointSize; void main(){vColor=starColor; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); gl_PointSize=pointSize;}',
   fragmentShader:'varying vec3 vColor; void main(){float r=length(gl_PointCoord-vec2(0.5))*2.0; if(r>1.0)discard; gl_FragColor=vec4(vColor,exp(-4.0*r*r)*(1.0-r));}',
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
