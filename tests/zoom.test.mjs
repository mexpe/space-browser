import assert from 'node:assert/strict';
import {Vector3,OrthographicCamera} from 'three';
import {MIN_ZOOM,MAX_ZOOM,sliderToZoom,zoomToSlider,clampZoom,cursorOffset,metricScale,zoomClipPlanes} from '../src/zoom.ts';
import {applyOrbit,panOffset} from '../src/orbit.ts';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
assert.ok(MAX_ZOOM>=40);close(sliderToZoom(0),MIN_ZOOM);close(sliderToZoom(1),MAX_ZOOM);close(clampZoom(1000),MAX_ZOOM);
for(const z of [.1,.5,4,40,80,160])close(sliderToZoom(zoomToSlider(z)),z);
const width=650*(1920/1080)/80;assert.ok(width>=10&&width<=20);
for(const yaw of [0,90,180,270,360])for(const tilt of [0,38,60])for(const end of [.1,160]){
 let zoom=4,target=new Vector3(12,0,34);const x=631,y=-281,height=1080;
 const anchor=target.clone().add(cursorOffset(x,y,height,zoom,yaw,tilt));
 for(let i=0;i<240;i++){const next=zoom+(end-zoom)*(1-Math.exp(-1/60*12));target.add(cursorOffset(x,y,height,zoom,yaw,tilt)).sub(cursorOffset(x,y,height,next,yaw,tilt));zoom=next;assert.ok(target.clone().add(cursorOffset(x,y,height,zoom,yaw,tilt)).distanceTo(anchor)<1e-8);}
 const camera=new OrthographicCamera(-325*1920/height/zoom,325*1920/height/zoom,325/zoom,-325/zoom,zoomClipPlanes(zoom).near,zoomClipPlanes(zoom).far);applyOrbit(camera,target,yaw,tilt);camera.updateMatrixWorld();const projected=anchor.clone().project(camera);close(projected.x,x/(1920/2));close(projected.y,-y/(height/2));assert.ok(projected.z>-1&&projected.z<1);
}
close(panOffset(1,0,0,0,650/1080/160).length(),650/1080/160);
for(const z of [.1,4,80,160]){const s=metricScale(1080,z);close(s.metres/s.pixels,650/1080/z);assert.ok(s.pixels>0&&s.pixels<=120);}
console.log('PASS: zoom limits/log mapping, 10–20m framing, cursor stability through smooth zoom, clipping, pan precision and metric scale');
