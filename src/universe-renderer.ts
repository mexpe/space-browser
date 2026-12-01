import * as T from 'three';
import type {ChunkState,UniverseObject} from './universe.ts';
import {CHUNK_SIZE} from './universe.ts';
import {createPopulationRenderer} from './population-renderer.ts';
// Shared immutable GPU geometries; chunk unloading only releases instance buffers/materials.
const rock=new T.IcosahedronGeometry(1,1),sphere=new T.IcosahedronGeometry(1,2),station=new T.OctahedronGeometry(1);
const pos=rock.getAttribute('position');for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),k=.85+.1*Math.sin(x*13+y*7+z*19);pos.setXYZ(i,x*k,y*k,z*k);}rock.computeVertexNormals();
export function renderChunk(state:ChunkState){const visible=state.data.objects.slice().sort((a,b)=>b.radius-a.radius||a.id.localeCompare(b.id)).slice(0,210);const group=new T.Group(),materials:T.MeshStandardMaterial[]=[],meshes:T.InstancedMesh[]=[];const dummy=new T.Object3D();
 for(const type of ['asteroid','station','star','planet','moon'] as UniverseObject['type'][]){const bodies=visible.filter(o=>o.type===type);if(!bodies.length)continue;const material=new T.MeshStandardMaterial({color:type==='star'?'#757575':'#555555',roughness:1,flatShading:true});materials.push(material);const mesh=new T.InstancedMesh(type==='asteroid'?rock:type==='station'?station:sphere,material,bodies.length);bodies.forEach((b,i)=>{dummy.position.set(b.x,b.y,b.z);dummy.scale.setScalar(b.radius);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);meshes.push(mesh);}
 const ships=createPopulationRenderer();ships.update(state.population);group.add(ships.points);
 return {group,ships,objectCount:visible.length,place(origin:readonly number[]){group.position.set(state.data.coord[0]*CHUNK_SIZE-origin[0],state.data.coord[1]*CHUNK_SIZE-origin[1],state.data.coord[2]*CHUNK_SIZE-origin[2]);},apply(facades:string,roofs:string,brightness:number){materials.forEach(m=>m.color.set(roofs).multiplyScalar(brightness));if(materials[0])materials[0].color.set(facades).multiplyScalar(brightness);},dispose(){meshes.forEach(m=>m.dispose());materials.forEach(m=>m.dispose());ships.points.geometry.dispose();ships.material.dispose();}};
}
