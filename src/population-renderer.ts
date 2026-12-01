import * as T from 'three';
import type {Population} from './population';
export function createPopulationRenderer(){
 const geometry=new T.BufferGeometry();
 const material=new T.PointsMaterial({color:'#A5E4BC',size:2,sizeAttenuation:false,depthTest:true,depthWrite:true});
 material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif (distance(gl_PointCoord, vec2(0.5)) > 0.5) discard;');};
 const points=new T.Points(geometry,material);points.frustumCulled=false;
 return {points,material,interpolate(previous:Float32Array,current:Float32Array,alpha:number){const attr=geometry.getAttribute('position');for(let i=0;i<current.length;i++)attr.array[i]=previous[i]+(current[i]-previous[i])*alpha;attr.needsUpdate=true;},update(data:Population){geometry.setAttribute('position',new T.BufferAttribute(data.positions.slice(),3).setUsage(T.DynamicDrawUsage));geometry.setDrawRange(0,data.count);geometry.computeBoundingSphere();}};
}
