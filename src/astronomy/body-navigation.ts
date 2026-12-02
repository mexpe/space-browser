export function bodyNavigation(radius:number,extent:number){
 if(!Number.isFinite(radius)||radius<=0||!Number.isFinite(extent)||extent<=0)throw new RangeError('Invalid body scale');
 return {minimum:radius*1.08,release:Math.max(radius*80,extent*.6),initial:Math.max(radius*8,Math.min(extent*.15, radius*80))};
}
