import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {createSector} from './space';
export function createSpaceRenderer(sector:ReturnType<typeof createSector>){const group=new T.Group(),stationMaterial=new T.MeshStandardMaterial({color:'#757575',roughness:1}),rockMaterial=new T.MeshStandardMaterial({color:'#555555',roughness:1,flatShading:true});const shapes:T.BufferGeometry[]=[];
 for(const b of sector.stations){let g:T.BufferGeometry;switch(b.kind){case 0:g=new T.BoxGeometry(b.radius*1.3,b.radius*.6,b.radius);break;case 1:g=new T.TorusGeometry(b.radius*.65,b.radius*.2,6,12);break;case 2:g=new T.OctahedronGeometry(b.radius);break;case 3:g=new T.CylinderGeometry(b.radius*.4,b.radius*.7,b.radius*1.3,6);break;default:g=new T.TetrahedronGeometry(b.radius);}
 g=g.toNonIndexed();g.deleteAttribute('uv');g.translate(b.x,b.y,b.z);shapes.push(g);}
 if(shapes.length){const stations=new T.Mesh(mergeGeometries(shapes),stationMaterial);stations.castShadow=true;stations.receiveShadow=true;group.add(stations);shapes.forEach(g=>g.dispose());}
 const base=new T.IcosahedronGeometry(1,1),rocks=new T.InstancedMesh(base,rockMaterial,sector.asteroids.length),dummy=new T.Object3D();const attr=base.getAttribute('position');for(let i=0;i<attr.count;i++){const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),scale=.78+.12*Math.sin(x*13+y*7+z*19);attr.setXYZ(i,x*scale,y*scale,z*scale);}base.computeVertexNormals();
 sector.asteroids.forEach((b,i)=>{dummy.position.set(b.x,b.y,b.z);dummy.rotation.set(i*.3,i*.7,i*.2);dummy.scale.setScalar(b.radius);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);});rocks.castShadow=true;rocks.receiveShadow=true;group.add(rocks);
 return {group,apply(facades:string,roofs:string,brightness:number){rockMaterial.color.set(facades).multiplyScalar(brightness);stationMaterial.color.set(roofs).multiplyScalar(brightness);},dispose(){group.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();if(o instanceof T.InstancedMesh)o.dispose();});stationMaterial.dispose();rockMaterial.dispose();}};
}
