export function galacticAppearance(radius:number){
 const core=Math.exp(-Math.pow(radius/5500,2));
 const edge=Math.max(0,Math.min(1,(radius-39000)/9000));
 return {warmth:.82*core,opacity:(1-.94*core)*(1-.88*edge*edge),size:1-.35*core};
}
export function overviewDistance(aspect:number,fovDegrees=55,radius=50000){
 const vertical=fovDegrees*Math.PI/360;
 const limiting=Math.min(vertical,Math.atan(Math.tan(vertical)*Math.max(.05,aspect)));
 return radius/Math.sin(limiting)*1.12;
}
