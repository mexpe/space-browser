import {Genesis} from './engine';
let g=new Genesis(),running=false;
const el=(id:string)=>document.getElementById(id)!;
const danger=el('danger') as HTMLInputElement;
const speed=el('speed') as HTMLSelectElement;
function render(){el('state').textContent=JSON.stringify({tick:g.tick,...g.state,goal:g.goal},null,2);el('scores').textContent=g.scores.map(s=>s.name+': '+s.score).join('\n');el('plan').textContent=g.pending.join(' → ')||'—';el('log').textContent=g.log.join('\n');}
el('run').onclick=()=>{running=!running;el('run').textContent=running?'Pausa':'Avvia';};
el('step').onclick=()=>{g.step();render();};
el('reset').onclick=()=>{g=new Genesis();danger.checked=false;render();};
danger.onchange=()=>{g.setDanger(danger.checked);render();};
setInterval(()=>{if(running){for(let i=0;i<Number(speed.value);i++)g.step();render();}},1000);render();
