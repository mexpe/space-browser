export type LodLevel=0|1|2|3;
// Diameter in pixels, using the angular extent of a spherical object.
export function projectedDiameter(radius:number,distance:number,viewportHeight:number,fovDegrees=55){
 if(![radius,distance,viewportHeight,fovDegrees].every(Number.isFinite)||radius<0||distance<0||viewportHeight<=0||fovDegrees<=0||fovDegrees>=180)throw new RangeError('Invalid projection');
 if(radius===0)return 0;
 if(distance<=radius)return Infinity;
 const ratio=radius/distance;
 return viewportHeight*ratio/(Math.sqrt(1-ratio*ratio)*Math.tan(fovDegrees*Math.PI/360));
}
// Thresholds are CSS pixels, independent of device pixel ratio.
export const LOD_THRESHOLDS=[2,24,160] as const;
export function chooseLod(pixels:number,previous?:LodLevel):LodLevel{
 if(Number.isNaN(pixels)||pixels<0)throw new RangeError('Invalid apparent size');
 let level:number=previous??0;
 while(level<3&&pixels>=LOD_THRESHOLDS[level]*(previous===undefined?1:1.15))level++;
 while(level>0&&pixels<LOD_THRESHOLDS[level-1]*.85)level--;
 return level as LodLevel;
}
export function lodBlend(pixels:number,boundary:0|1|2){
 if(Number.isNaN(pixels)||pixels<0)throw new RangeError('Invalid apparent size');
 const t=Math.max(0,Math.min(1,(pixels/LOD_THRESHOLDS[boundary]-.85)/.3));
 return t*t*(3-2*t);
}
