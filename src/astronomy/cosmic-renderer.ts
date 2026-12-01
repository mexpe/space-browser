import {BufferGeometry,Float32BufferAttribute,Points,ShaderMaterial,AdditiveBlending,Vector3} from 'three';
import {spatialCosmicCatalog} from './cosmic-positions.ts';
import {renderVector,LIGHT_YEAR} from './coordinates.ts';
import {objectSeed} from './catalog.ts';
export function createCosmicRenderer(seed:number){
 const positions:number[]=[],sizes:number[]=[],angles:number[]=[],kinds:number[]=[],lights:number[]=[];
 for(const g of spatialCosmicCatalog(seed).slice(1)){
  const v=new Vector3(...renderVector(g.origin,Number(LIGHT_YEAR))),d=v.length();
  positions.push(...v.normalize().multiplyScalar(900000).toArray());
  sizes.push(2*Math.atan(g.radiusLY/d));
  angles.push(objectSeed(g.id+'/angle')/4294967296*Math.PI);
  kinds.push(['spiral','barred','elliptical','lenticular','irregular'].indexOf(g.morphology));
  lights.push(Math.max(.12,Math.min(.85,(g.radiusLY/50000)**2*(5000000/d)**2)));
 }
 const geometry=new BufferGeometry();
 for(const [name,data,size] of [['position',positions,3],['angularSize',sizes,1],['angle',angles,1],['kind',kinds,1],['light',lights,1]] as const)geometry.setAttribute(name,new Float32BufferAttribute(data,size));
 const material=new ShaderMaterial({uniforms:{height:{value:1}},vertexShader:`
 attribute float angularSize,angle,kind,light;
 uniform float height;
 varying float vAngle,vKind,vLight;
 void main(){vAngle=angle;vKind=kind;vLight=light;
 vec4 p=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*p;
 gl_PointSize=clamp(angularSize*height*projectionMatrix[1][1]*.5,1.5,48.);
 }`,fragmentShader:`
 varying float vAngle,vKind,vLight;
 void main(){vec2 p=gl_PointCoord*2.-1.;
 p=mat2(cos(vAngle),-sin(vAngle),sin(vAngle),cos(vAngle))*p;
 p.y*=vKind==2.?1.25:2.1;
 float r=length(p);if(r>1.)discard;
 float core=exp(-12.*r*r);
 float disk=exp(-4.*r*r);
 float arm=.55+.45*cos(2.*atan(p.y,p.x)+9.*r);
 if(vKind<1.5)disk*=mix(1.,arm,smoothstep(.12,.5,r));
 vec3 c=mix(vec3(.48,.62,.9),vec3(1.,.79,.52),core);
 if(vKind==2.)c=mix(c,vec3(1.,.78,.53),.6);
 gl_FragColor=vec4(c,(core*.7+disk*.35)*vLight*(1.-r));
 }`,transparent:true,depthWrite:false,blending:AdditiveBlending});
 const points=new Points(geometry,material);points.frustumCulled=false;points.renderOrder=-10;
 return {points,update(cameraPosition:Vector3,height:number){points.position.copy(cameraPosition);material.uniforms.height.value=height;},dispose(){points.removeFromParent();geometry.dispose();material.dispose();}};
}
