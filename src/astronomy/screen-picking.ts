// Pick the closest visible projected centre in CSS pixels, independent of DPR.
export function pickScreenPoint(points:Iterable<{index:number;x:number;y:number;z:number}>,x:number,y:number,radius:number):number{
 let best=-1,score=radius*radius,depth=Infinity;
 for(const p of points){
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.z)||p.z< -1||p.z>1)continue;
  const d=(p.x-x)**2+(p.y-y)**2;
  if(d<score||(d===score&&p.z<depth)){best=p.index;score=d;depth=p.z;}
 }
 return best;
}
