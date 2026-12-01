export type Profile='Eco'|'Balanced'|'Ultra';
export function parseProfile(raw:string|null,touch:boolean):Profile{return raw==='Eco'||raw==='Balanced'||raw==='Ultra'?raw:touch?'Balanced':'Ultra';}
export function profileSettings(profile:Profile,dpr:number){return {dpr:Math.min(dpr,profile==='Eco'?1:profile==='Balanced'?1.5:Infinity),fps:profile==='Eco'?30:60,shadows:profile!=='Eco',shadowFactor:profile==='Balanced'?.5:1};}
export function loadProfile(touch:boolean){try{return parseProfile(localStorage.getItem('space-browser.quality.v1'),touch);}catch{return parseProfile(null,touch);}}
export function saveProfile(profile:Profile){try{localStorage.setItem('space-browser.quality.v1',profile);}catch{/* session-only */}}
