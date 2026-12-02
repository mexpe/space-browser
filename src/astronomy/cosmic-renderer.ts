import {BufferGeometry,Float32BufferAttribute,Points,ShaderMaterial,AdditiveBlending,Vector3} from 'three';
import {spatialCosmicCatalog} from './cosmic-positions.ts';
import {renderVector,LIGHT_YEAR} from './coordinates.ts';
import {objectSeed} from './catalog.ts';
export function createCosmicRenderer(seed:number,entries=spatialCosmicCatalog(seed)){
 const positions:number[]=[],sizes:number[]=[],angles:number[]=[],kinds:number[]=[];
 for(const g of entries){
  const v=new Vector3(...renderVector(g.origin,Number(LIGHT_YEAR)));
  positions.push(...v.toArray());
  sizes.push(g.radiusLY);
  angles.push(objectSeed(g.id+'/angle')/4294967296*Math.PI);
  kinds.push(['spiral','barred','elliptical','lenticular','irregular'].indexOf(g.morphology));
 }
 const geometry=new BufferGeometry();
 for(const [name,data,size] of [['position',positions,3],['radiusLY',sizes,1],['angle',angles,1],['kind',kinds,1]] as const)geometry.setAttribute(name,new Float32BufferAttribute(data,size));
 geometry.setAttribute('galaxyIndex',new Float32BufferAttribute(positions.filter((_,i)=>i%3===0).map((_,i)=>i),1));
 const material=new ShaderMaterial({uniforms:{height:{value:1},observer:{value:new Vector3()},activeGalaxy:{value:0},activeBlend:{value:1},brightness:{value:1},sizeScale:{value:1},detail:{value:1}},vertexShader:`
 attribute float radiusLY,angle,kind,galaxyIndex;
 uniform float activeGalaxy,activeBlend;
 uniform vec3 observer;
 uniform float height,sizeScale;
 varying float vAngle,vKind,vLight,vUnresolved;
 void main(){vAngle=angle;vKind=kind;
 vec3 delta=position-observer;
 float d=max(length(delta),1.);
 vLight=clamp(pow(radiusLY/50000.,2.)*pow(5000000./d,2.),.008,.65);
 float angularSize=2.*atan(radiusLY/d);
 vec4 p=modelViewMatrix*vec4(delta/d*900000.,1.);
 gl_Position=projectionMatrix*p;
 
 float apparent=angularSize*height*projectionMatrix[1][1]*.5*sizeScale;
 vUnresolved=1.-smoothstep(1.,4.,apparent);
 gl_PointSize=clamp(apparent,2.,64.);
 vLight=mix(vLight,.38,vUnresolved); if(abs(galaxyIndex-activeGalaxy)<.5){vLight*=1.-activeBlend;}
 }`,fragmentShader:`
 uniform float brightness,detail;
 varying float vAngle,vKind,vLight,vUnresolved;
 void main(){vec2 p=gl_PointCoord*2.-1.;
 if(vUnresolved>.99){float a=exp(-2.*dot(p,p));gl_FragColor=vec4(vec3(.78,.86,1.),a*vLight*brightness);return;}
 p=mat2(cos(vAngle),-sin(vAngle),sin(vAngle),cos(vAngle))*p;
 p.y*=vKind==2.?1.15:vKind==4.?1.4:vKind==3.?2.4:1.8;
 float r=length(p);if(r>1.)discard;
 float core=exp(-12.*r*r);
 float disk=exp(-4.*r*r);
 if(detail>.5&&vKind<1.5){float arm=.55+.45*cos(2.*atan(p.y,p.x)+9.*r);disk*=mix(1.,arm,smoothstep(.12,.5,r));}
 vec3 c=mix(vec3(.48,.62,.9),vec3(1.,.79,.52),core);
 if(vKind==2.)c=mix(c,vec3(1.,.78,.53),.6);
 gl_FragColor=vec4(c,(core*.55+disk*.25)*vLight*brightness*(1.-r));
 }`,transparent:true,depthWrite:false,blending:AdditiveBlending});
 const points=new Points(geometry,material);points.frustumCulled=false;points.renderOrder=-10;
 return {points,setAppearance(enabled:boolean,brightness:number,size:number,detail:boolean){points.visible=enabled;material.uniforms.brightness.value=brightness;material.uniforms.sizeScale.value=size;material.uniforms.detail.value=detail?1:0;},setActive(index:number){material.uniforms.activeGalaxy.value=index;},setActiveBlend(blend:number){material.uniforms.activeBlend.value=blend;},update(cameraPosition:Vector3,height:number,observerLY:Vector3=cameraPosition){points.position.copy(cameraPosition);material.uniforms.observer.value.copy(observerLY);material.uniforms.height.value=height;},dispose(){points.removeFromParent();geometry.dispose();material.dispose();}};
}
