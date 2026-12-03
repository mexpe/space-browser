import {MeshBasicMaterial} from 'three';
export function surfaceDetail(seed:number,desert:boolean){
 const material=new MeshBasicMaterial({color:0xffffff,vertexColors:true});
 material.onBeforeCompile=shader=>{
  shader.uniforms.terrainSeed={value:(seed>>>0)/4294967296*100};
  shader.uniforms.desertDetail={value:desert?1:0};
  shader.vertexShader='varying vec3 terrainDirection; varying vec3 terrainNormal;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n terrainDirection=normalize(position); terrainNormal=normal;');
  shader.fragmentShader=`varying vec3 terrainDirection; varying vec3 terrainNormal;
 uniform float terrainSeed,desertDetail;
 float terrainHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7))+terrainSeed)*43758.5453);}
 float terrainNoise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(terrainHash(i),terrainHash(i+vec3(1,0,0)),f.x),mix(terrainHash(i+vec3(0,1,0)),terrainHash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(terrainHash(i+vec3(0,0,1)),terrainHash(i+vec3(1,0,1)),f.x),mix(terrainHash(i+vec3(0,1,1)),terrainHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
 `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 d=normalize(terrainDirection);
 float footprint=max(length(dFdx(d)),length(dFdy(d)));
 float detail=0.;
 for(int i=0;i<9;i++){
 float freq=18.*pow(2.5,float(i));
 float fade=1.-smoothstep(.2,.8,footprint*freq);
 if(fade<.001)break;
 detail+=(terrainNoise(d*freq)-.5)*fade*(.35/pow(1.45,float(i)));
 }
 float dunePhase=dot(d,vec3(91.,173.,57.))+terrainNoise(d*14.)*8.;
 float dunes=sin(dunePhase)*(.12*desertDetail)*(1.-smoothstep(.2,.8,footprint*200.));
 vec3 n=normalize(terrainNormal);
 vec3 light=normalize(vec3(.6,.8,.4));
 float relief=clamp(dot(n-d,light)*2.8,-.35,.35);
 diffuseColor.rgb*=clamp(1.+detail+dunes+relief,.45,1.6);
 `);
 };
 material.customProgramCacheKey=()=> 'surface-detail-v3';
 return material;
}
