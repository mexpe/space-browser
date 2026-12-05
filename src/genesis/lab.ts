import {installedCapabilities} from './modules.ts';
import {Genesis,capacity,hold,moduleCost,projectReserve} from './engine';
let g=new Genesis(),running=false;
const el=(id:string)=>document.getElementById(id)!;
const danger=el('danger') as HTMLInputElement,speed=el('speed') as HTMLSelectElement;
function render(){const {sites,...state}=g.state;el('state').textContent=JSON.stringify({tick:g.tick,...state,capabilities:installedCapabilities(g.state),fuelCapacity:capacity(g.state),cargoCapacity:hold(g.state),class:'S'+g.state.hull,upgradeCosts:Object.fromEntries((['tank','cargo','miner','engine'] as const).map(k=>[k,moduleCost(g.state,k)])),projectReserve:projectReserve(g.state),expandedNodes:g.expandedNodes,planningMs:Math.round(g.planningMs),stationSince:g.stationSince,stationInvestment:g.stationInvestment,stationDecision:g.stationDecision,stationProduction:g.stationProduction,stationSales:g.stationSales,stationSpecialization:g.state.hull===6?Object.entries(g.state.stationModules??{}).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).map(([k])=>k):[],fleetInvestment:g.fleetInvestment,fleetExpenses:g.fleetExpenses,fleetRevenue:g.fleetRevenue,fleetDecision:g.fleetDecision,fleet:g.fleet,fleetDelivered:g.fleetDelivered,fleetMissions:g.fleetMissions,strategy:g.strategy,searchExhausted:g.searchExhausted,goal:g.goal,reason:g.reason,planningCalls:g.planningCalls},null,2);el('scores').textContent=g.scores.map(s=>s.name+': '+s.score).join('\n');el('plan').textContent=g.pending.join(' → ')||'—';el('log').textContent=g.log.join('\n');el('memory').textContent=sites.map(s=>'Zona '+s.id+' · distanza '+s.distance+' · '+(s.ore===null?'Sconosciuta':s.ore+' minerali')+' · rischio '+Math.round(s.risk*100)+'%').join('\n');}
el('run').onclick=()=>{running=!running;el('run').textContent=running?'Pausa':'Avvia';};
el('step').onclick=()=>{g.step();render();};
el('reset').onclick=()=>{running=false;el('run').textContent='Avvia';g=new Genesis();danger.checked=false;render();};
danger.onchange=()=>{g.setDanger(danger.checked);render();};
setInterval(()=>{if(running){for(let i=0;i<Number(speed.value);i++)g.step();render();}},1000);render();
