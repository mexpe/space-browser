export const defaults={background:'#202020',ground:'#303030',water:'#181818',roads:'#505050',facades:'#555555',roofs:'#757575',shadows:.3,brightness:1,heightScale:20};
export type VisualSettings=typeof defaults;
export const storageKey='space-browser.visual.v1';
export function parseSettings(raw:string|null):VisualSettings {
 const result={...defaults};
 try{const value=JSON.parse(raw??'{}');if(!value || typeof value!=='object')return result;
 for(const key of Object.keys(defaults) as (keyof VisualSettings)[]){const v=value[key];if(typeof defaults[key]==='string'){if(typeof v==='string' && /^#[0-9a-f]{6}$/i.test(v))(result as Record<string,unknown>)[key]=v;}
 else{const [min,max]=key==='shadows'?[0,1]:key==='brightness'?[.3,2]:[0,100];if(typeof v==='number'&&Number.isFinite(v))(result as Record<string,unknown>)[key]=Math.max(min,Math.min(max,v));}}
 }catch{/* Corrupt storage uses defaults. */}return result;
}
export function loadVisualSettings():VisualSettings {try{return parseSettings(localStorage.getItem(storageKey));}catch{return {...defaults};}}
export function saveVisualSettings(settings:VisualSettings):boolean {try{localStorage.setItem(storageKey,JSON.stringify(settings));return true;}catch{return false;}}
