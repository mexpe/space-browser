import * as T from 'three';
import {generateDust,dustCount,type NebulaProfile} from './nebulae.ts';
import {CHUNK_SIZE} from './universe.ts';
import type {Point} from './organic-geography.ts';

export class NebulaRenderer {
  readonly group=new T.Group();
  readonly material=new T.ShaderMaterial({
    transparent:true, depthWrite:false, depthTest:true, blending:T.AdditiveBlending,
    uniforms:{strength:{value:.3},mono:{value:0},viewport:{value:new T.Vector2()}},
    vertexShader:`
      attribute vec4 dust;
      attribute vec3 tint;
      uniform vec2 viewport;
      varying vec2 uvDust;
      varying vec3 colorDust;
      varying float coverage;
      void main(){
        vec4 clip=projectionMatrix*modelViewMatrix*vec4(dust.xyz,1.);
        vec2 radius=vec2(projectionMatrix[0][0],projectionMatrix[1][1])*dust.w;
        float pixels=radius.y*viewport.y*.5;
        float cap=min(1.,72./max(1.,pixels));
        clip.xy+=position.xy*radius*cap*clip.w;
        uvDust=position.xy; colorDust=tint;
        coverage=smoothstep(.15,2.,pixels);
        gl_Position=clip;
      }`,
    fragmentShader:`
      uniform float strength;
      uniform float mono;
      varying vec2 uvDust;
      varying vec3 colorDust;
      varying float coverage;
      void main(){
        float edge=max(0.,1.-dot(uvDust,uvDust));
        if(edge<.02) discard;
        vec3 color=mix(colorDust,vec3(dot(colorDust,vec3(.2126,.7152,.0722))),mono);
        gl_FragColor=vec4(color,edge*edge*strength*.055*coverage);
        #include <colorspace_fragment>
      }`
  });
  readonly batches=new Map<string,{mesh:T.Mesh<T.InstancedBufferGeometry>;coord:Point;count:number}>();
  private seed:number|undefined;

  sync(chunks:ReadonlyMap<string,{data:{coord:Point}}>, seed:number, origin:T.Vector3, profile:NebulaProfile, density:number, opacity:number, mono:boolean, enabled:boolean,width:number,height:number){
    this.group.visible=enabled&&density>0&&opacity>0;
    if(!this.group.visible){if(this.batches.size)this.clear();return;}
    if(seed!==this.seed){this.clear();this.seed=seed;}
    this.material.uniforms.viewport.value.set(width,height);
    this.material.uniforms.strength.value=opacity;
    this.material.uniforms.mono.value=Number(mono);
    for(const key of this.batches.keys())if(!chunks.has(key))this.remove(key);
    // Construct at most one new batch per rendered frame.
    for(const [key,chunk] of chunks){
      if(this.batches.has(key))continue;
      this.attach(key,chunk.data.coord,seed);
      break;
    }
    for(const {mesh,coord,count} of this.batches.values()){
      mesh.position.set(coord[0]*CHUNK_SIZE-origin.x,coord[1]*CHUNK_SIZE-origin.y,coord[2]*CHUNK_SIZE-origin.z);
      mesh.geometry.instanceCount=dustCount(profile,density,count);
    }
  }

  private attach(key:string,coord:Point,seed:number){
    const particles=generateDust(seed,coord);
    const geometry=new T.InstancedBufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3));
    geometry.setIndex([0,1,2,2,1,3]);
    const positions=new Float32Array(particles.length*4),colors=new Float32Array(particles.length*3);
    const color=new T.Color();
    particles.forEach((dust,i)=>{
      for(let axis=0;axis<3;axis++)positions[i*4+axis]=dust.position[axis]-coord[axis]*CHUNK_SIZE;
      positions[i*4+3]=dust.radius;
      color.set(dust.color).toArray(colors,i*3);
    });
    geometry.setAttribute('dust',new T.InstancedBufferAttribute(positions,4));
    geometry.setAttribute('tint',new T.InstancedBufferAttribute(colors,3));
    geometry.instanceCount=0;
    const mesh=new T.Mesh(geometry,this.material);
    mesh.frustumCulled=false;
    mesh.userData.rotationPivot=false;
    mesh.raycast=()=>{};
    this.group.add(mesh);
    this.batches.set(key,{mesh,coord,count:particles.length});
  }

  private remove(key:string){
    const batch=this.batches.get(key)!;
    this.group.remove(batch.mesh);
    batch.mesh.geometry.dispose();
    this.batches.delete(key);
  }

  clear(){for(const key of this.batches.keys())this.remove(key);}
  dispose(){this.clear();this.material.dispose();}
}
