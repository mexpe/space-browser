import {panOffset} from './orbit.ts';
export const MIN_ZOOM=.0005, MAX_ZOOM=160;
export const clampZoom=(value:number)=>Math.max(MIN_ZOOM,Math.min(MAX_ZOOM,value));
export const sliderToZoom=(value:number)=>MIN_ZOOM*(MAX_ZOOM/MIN_ZOOM)**Math.max(0,Math.min(1,value));
export const zoomToSlider=(zoom:number)=>Math.log(clampZoom(zoom)/MIN_ZOOM)/Math.log(MAX_ZOOM/MIN_ZOOM);
// Pixel offset from viewport centre, positive Y down; intersection with world ground.
export function cursorOffset(x:number,y:number,height:number,zoom:number,yaw:number,tilt:number){return panOffset(x,y,yaw,tilt,650/height/zoom);}
export function metricScale(height:number,zoom:number){const metresPerPixel=650/height/zoom,ideal=120*metresPerPixel,power=10**Math.floor(Math.log10(ideal));const metres=[1,2,5,10].filter(n=>n*power<=ideal).pop()!*power;return {metres,pixels:metres/metresPerPixel};}
// Orthographic cameras support negative near planes; retain ground coverage at wide tilted views.
export function zoomClipPlanes(zoom:number){const margin=325/zoom*Math.tan(Math.PI/3);return {near:Math.min(1,900-margin-200),far:Math.max(2500,900+margin+200)};}
