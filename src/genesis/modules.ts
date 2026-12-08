import type {State,Site,Action} from './types.ts';
export const replace=(s:State,id:number,patch:Partial<Site>)=>s.sites.map(x=>x.id===id?{...x,...patch}:x);
export const current=(s:State)=>s.sites.find(x=>x.id===s.site)!;
export const capacity=(s:State)=>20+s.modules.tank*8;
export const hold=(s:State)=>5+s.modules.cargo*3+(s.stationModules?.storage??0)*40+(s.hull===6?80:0);
const distance=(s:State,site:Site)=>Math.max(1,site.distance-Math.floor(s.modules.engine/2));
const roundTripFuel=(s:State,site:Site)=>2*distance(s,site)+1;

export function shipCanWork(s:State,site:Site){
 if(s.hull===6||s.danger||site.risk>=0.8)return false;
 if(s.location==='belt'&&s.site===site.id&&s.fuel>distance(s,site))return true;
 const remaining=s.location==='station'?s.fuel:s.fuel-distance(s,current(s));
 return remaining>=0&&(s.credits>=2?capacity(s):remaining)>=roundTripFuel(s,site);
}

export function miningAccess(s:State){
 const known=s.sites.filter(site=>(site.ore??0)>0);
 const safe=known.filter(site=>site.risk<0.8);
 const sum=(sites:Site[])=>sites.reduce((total,site)=>total+(site.ore??0),0);
 return {knownOre:sum(known),safeOre:sum(safe),reachableShipOre:sum(safe.filter(site=>shipCanWork(s,site)))};
}
export const moduleCost=(s:State,k:keyof State['modules'])=>20+15*s.modules[k]+5*s.hull;
export const industrial=['warehouse','reactor','refinery','factory','trade','shipyard'] as const;
type Industrial=typeof industrial[number];
export const prices:Record<Industrial,number>={warehouse:40,reactor:60,refinery:80,factory:120,trade:60,shipyard:200};
const eligible=(s:State,k:Industrial)=>!s.industry[k]&&s.hull>=1&&(k==='warehouse'||k==='reactor'||(k==='refinery'&&!!s.industry.warehouse&&!!s.industry.reactor)||(k==='factory'&&!!s.industry.refinery)||(k==='trade'&&!!s.industry.refinery)||(k==='shipyard'&&s.hull>=3&&!!s.industry.factory));
export const nextIndustry=(s:State)=>industrial.find(k=>eligible(s,k));
export const projectReserve=(s:State)=>{
const active=nextIndustry(s)==='shipyard';
const parts=active?Math.min(5,s.parts):0;
const materials=active?Math.min(s.materials,2*(5-parts)):0;
const ore=active?Math.min(s.cargo,Math.max(0,4*(5-parts)-2*materials)):0;
return {active,parts,materials,ore,credits:active?Math.min(s.credits,204):0};
};
export const keys=['tank','cargo','miner','engine'] as const;
export function actions(s:State):Action[]{return [
...(s.hull<6?s.sites:[]).map(site=>({name:'Travel '+site.id,cost:distance(s,site),apply:(x:State):State|null=>x.hull<6&&x.location==='station'&&!x.danger&&x.fuel>=roundTripFuel(x,site)&&site.risk<0.8?{...x,location:'belt',site:site.id,fuel:x.fuel-distance(x,site),ore:site.ore??0}:null})),
{name:'Return to station',cost:s.location==='belt'?distance(s,current(s)):2,apply:x=>x.location==='belt'&&x.fuel>=distance(x,current(x))?{...x,location:'station',fuel:x.fuel-distance(x,current(x))}:null},
{name:'Survey',cost:2,apply:x=>x.location==='belt'&&!x.danger&&current(x).ore===null&&x.fuel>distance(x,current(x))?{...x,fuel:x.fuel-1,sites:replace(x,x.site,{ore:0})}:null},
{name:'Mine',cost:3,apply:x=>x.location==='belt'&&!x.danger&&x.ore>0&&x.cargo<hold(x)&&x.fuel>distance(x,current(x))?{...x,ore:x.ore-Math.min(x.ore,hold(x)-x.cargo,1+x.modules.miner),cargo:x.cargo+Math.min(x.ore,hold(x)-x.cargo,1+x.modules.miner),fuel:x.fuel-1,sites:replace(x,x.site,{ore:x.ore-Math.min(x.ore,hold(x)-x.cargo,1+x.modules.miner)})}:null},
...industrial.map(k=>({name:'Install '+k,cost:3,apply:(x:State):State|null=>x.location==='station'&&eligible(x,k)&&x.credits>=prices[k]+4&&(k!=='shipyard'||x.parts>=5)?{...x,credits:x.credits-prices[k],parts:x.parts-(k==='shipyard'?5:0),industry:{...x.industry,[k]:1}}:null})),
...(s.industry.refinery?[{name:'Refine',cost:2,apply:(x:State)=>x.location==='station'&&x.industry.refinery&&x.cargo>=2&&x.materials<40&&x.credits>=5?{...x,cargo:x.cargo-2,materials:x.materials+1,credits:x.credits-1}:null} as Action]:[]),
...(s.industry.factory?[{name:'Manufacture',cost:2,apply:(x:State)=>x.location==='station'&&x.industry.factory&&x.materials>=2&&x.parts<20&&x.credits>=5?{...x,materials:x.materials-2,parts:x.parts+1,credits:x.credits-1}:null} as Action]:[]),
{name:'Sell materials',cost:1,apply:x=>{const n=x.materials-projectReserve(x).materials;return x.location==='station'&&n>0?{...x,credits:x.credits+n*(x.industry.trade?14:12),materials:x.materials-n}:null;}},
{name:'Sell parts',cost:1,apply:x=>{const n=x.parts-projectReserve(x).parts;return x.location==='station'&&n>0?{...x,credits:x.credits+n*(x.industry.trade?36:30),parts:x.parts-n}:null;}},
{name:'Sell',cost:1,apply:x=>{const n=x.cargo-projectReserve(x).ore;return x.location==='station'&&n>0?{...x,credits:x.credits+n*4,cargo:x.cargo-n}:null;}},
{
 name:'Sell operating stock',cost:1,apply:x=>{
  const reserve=projectReserve(x);
  if(x.location!=='station'||!reserve.active||x.parts>=5||x.credits>=5)return null;
  if(x.cargo>0){
   const quantity=Math.min(x.cargo,Math.ceil((5-x.credits)/4));
   return {...x,cargo:x.cargo-quantity,credits:x.credits+4*quantity};
  }
  if(x.materials>0)return {...x,materials:x.materials-1,credits:x.credits+(x.industry.trade?14:12)};
  return null;
 },
},
{name:'Buy ore',cost:1,apply:x=>x.location==='station'&&x.cargo<hold(x)&&x.credits>=10?{...x,cargo:x.cargo+1,credits:x.credits-6}:null},
{name:'Buy materials',cost:1,apply:x=>x.location==='station'&&x.materials<40&&x.credits>=22?{...x,materials:x.materials+1,credits:x.credits-18}:null},
{name:'Buy parts',cost:1,apply:x=>x.location==='station'&&x.parts<20&&x.credits>=49?{...x,parts:x.parts+1,credits:x.credits-45}:null},
{name:'Refuel',cost:1,apply:x=>x.location==='station'&&x.fuel<capacity(x)&&x.credits>=2?{...x,fuel:capacity(x),credits:x.credits-2}:null},
...keys.map(k=>({name:'Upgrade '+k,cost:2,apply:(x:State):State|null=>x.location==='station'&&x.hull<6&&x.modules[k]<x.hull+2&&x.credits>=moduleCost(x,k)+4?{...x,credits:x.credits-moduleCost(x,k),modules:{...x.modules,[k]:x.modules[k]+1},level:x.level+1}:null})),
{name:'Expand hull',cost:3,apply:x=>x.location==='station'&&x.hull<5&&keys.reduce((a,k)=>a+x.modules[k],0)>=4*(x.hull+1)&&x.credits>=80*(x.hull+1)+4?{...x,hull:x.hull+1,credits:x.credits-80*(x.hull+1)}:null}
];}

export function installedCapabilities(s:State):string[]{return ['identity','memory','decision','storage','commerce',...(s.hull<6?['propulsion','extraction','survey']:['fixed-infrastructure']),...industrial.filter(k=>s.industry[k]>0),...(s.industry.shipyard?['fleet-management']:[])];}
