import {installedCapabilities} from './modules.ts';
import {Genesis,capacity,hold,moduleCost,projectReserve} from './engine';
let g=new Genesis(),running=false;
const el=(id:string)=>document.getElementById(id)!;
const danger=el('danger') as HTMLInputElement,speed=el('speed') as HTMLSelectElement;
const history:{tick:number;credits:number}[]=[];
const fmt=(n:number)=>n.toLocaleString('it-IT');
const put=(id:string,v:unknown)=>{el(id).textContent=String(v);};
function render(){const {sites,...state}=g.state;renderDashboard();el('state').textContent=JSON.stringify({tick:g.tick,...state,capabilities:installedCapabilities(g.state),fuelCapacity:capacity(g.state),cargoCapacity:hold(g.state),class:'S'+g.state.hull,upgradeCosts:Object.fromEntries((['tank','cargo','miner','engine'] as const).map(k=>[k,moduleCost(g.state,k)])),projectReserve:projectReserve(g.state),expandedNodes:g.expandedNodes,planningMs:Math.round(g.planningMs),stationSince:g.stationSince,stationInvestment:g.stationInvestment,stationDecision:g.stationDecision,stationProduction:g.stationProduction,stationSales:g.stationSales,stationSpecialization:g.state.hull===6?Object.entries(g.state.stationModules??{}).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).map(([k])=>k):[],fleetInvestment:g.fleetInvestment,fleetExpenses:g.fleetExpenses,fleetRevenue:g.fleetRevenue,fleetDecision:g.fleetDecision,fleet:g.fleet,fleetDelivered:g.fleetDelivered,fleetMissions:g.fleetMissions,strategy:g.strategy,searchExhausted:g.searchExhausted,goal:g.goal,reason:g.reason,planningCalls:g.planningCalls,decisionEvaluations:g.decisionEvaluations,decisionSkipped:g.decisionSkipped,decisionInterval:g.decisionInterval,nextDecision:g.nextDecision,wakeReason:g.wakeReason,learning:g.learning,skills:{library:g.skills.library,generalized:g.skills.generalized,validationChecks:g.skills.validationChecks,learned:g.skills.learned,reused:g.skills.reused,completed:g.skills.completed,rejected:g.skills.rejected,abandoned:g.skills.abandoned,events:g.skills.events}},null,2);el('scores').textContent=g.scores.map(s=>s.name+': '+s.score).join('\n');el('plan').textContent=g.pending.join(' → ')||'—';el('log').textContent=g.log.join('\n');el('memory').textContent=sites.map(s=>'Zona '+s.id+' · distanza '+s.distance+' · '+(s.ore===null?'Sconosciuta':s.ore+' minerali')+' · rischio '+Math.round(s.risk*100)+'%').join('\n');}
el('run').onclick=()=>{running=!running;el('run').textContent=running?'Pausa':'Avvia';put('status',running?'Simulazione attiva':'In pausa');};
el('step').onclick=()=>{g.step();render();};
el('reset').onclick=()=>{running=false;el('run').textContent='Avvia';g=new Genesis();history.length=0;danger.checked=false;render();};
danger.onchange=()=>{g.setDanger(danger.checked);render();};
setInterval(()=>{if(running){for(let i=0;i<Number(speed.value);i++)g.step();render();}},1000);

function renderDashboard(){
 const s=g.state;
 put('status',running?'Simulazione attiva':'In pausa');put('tick','Ciclo '+fmt(g.tick));put('class','S'+s.hull);
 put('specialization',s.hull===6?'Stazione · '+(Object.entries(s.stationModules??{}).filter(([,v])=>v>0).map(([k])=>k).join(' / ')||'non specializzata'):'Navicella · generazione 0');
 put('credits',fmt(s.credits)+' Cr');put('fleetCount',g.fleet.length);put('materials',fmt(s.materials));put('parts',fmt(s.parts));
 for(const [id,value,max] of [['cargo',s.cargo,hold(s)],['fuel',s.fuel,capacity(s)]] as const){const bar=el(id+'Bar') as HTMLProgressElement;bar.max=max;bar.value=value;put(id+'Text',value+' / '+max);}
 put('goal',g.goal||'In attesa');put('strategy',g.strategy);put('reason',g.reason);
 put('caps',installedCapabilities(s).join(' · '));put('moduleList',[...Object.entries(s.modules).map(([k,v])=>k+': '+v),...Object.entries(s.industry).map(([k,v])=>k+': '+(v?'Installato':'—')),...Object.entries(s.stationModules??{}).map(([k,v])=>'Stazione / '+k+': '+v)].join('\n'));
 put('fleetStats','Consegne: '+fmt(g.fleetDelivered)+'\nOperazioni: '+fmt(g.fleetMissions)+'\nInvestimenti: '+fmt(g.fleetInvestment)+' Cr\nSpese: '+fmt(g.fleetExpenses)+' Cr\nRicavi diretti: '+fmt(g.fleetRevenue)+' Cr\n'+g.fleetDecision);
 const rows=g.fleet.map(d=>{const tr=document.createElement('tr');for(const v of [d.id,d.role,d.level,d.phase,d.cargo]){const td=document.createElement('td');td.textContent=String(v);tr.append(td);}return tr;});el('fleetRows').replaceChildren(...rows);
 put('learningSummary','Revisioni: '+g.learning.reviews+' · Esperimenti: '+g.learning.experiments+'\n'+g.learning.decision);put('learningProfiles',Object.entries(g.learning.profiles).map(([k,p])=>k+' · '+p.successes+'/'+p.attempts+' azioni riuscite · saldo '+p.credits+' Cr · preferenza '+(p.bias>=0?'+':'')+p.bias).join('\n')||'Nessuna esperienza');put('learningEpisodes',g.learning.episodes.map(e=>e.tick+' · '+e.activity+' · '+(e.success?'Riuscita':'Fallita')+' · esito '+e.reward+' · '+e.credits+' Cr').join('\n')); 
 put('skillSummary','Generalizzate: '+g.skills.generalized+' · Verifiche: '+g.skills.validationChecks+' · Apprese: '+g.skills.learned+' · Riutilizzi: '+g.skills.reused+' · Completati: '+g.skills.completed+' · Rifiutati: '+g.skills.rejected+' · Abbandonate: '+g.skills.abandoned);put('skillList',g.skills.library.map(k=>'SKILL-'+k.id+' · '+k.goal+'\n'+k.steps.join(' → ')+'\nOsservazioni: '+k.observations+' · Valore medio: '+k.meanValue.toFixed(1)+' · Saldo medio: '+k.meanCredits.toFixed(1)+' Cr · Durata: '+k.meanTicks.toFixed(1)+' tick · Utilizzi: '+k.uses+' · Interruzioni: '+k.failures).join('\n\n')||'Nessuna abilità consolidata');put('skillEvents',g.skills.events.join('\n')); 
 put('perf','Revisioni decisionali: '+fmt(g.decisionEvaluations)+'\nCicli senza revisione: '+fmt(g.decisionSkipped)+'\nIntervallo: '+g.decisionInterval+' tick\nUltimo risveglio: '+g.wakeReason+'\nPianificazioni: '+fmt(g.planningCalls)+'\nNodi: '+fmt(g.expandedNodes)+'\nGOAP: '+g.planningMs.toFixed(1)+' ms\nBudget esaurito: '+(g.searchExhausted?'Sì':'No'));
 if(history.at(-1)?.tick!==g.tick){history.push({tick:g.tick,credits:s.credits});if(history.length>180)history.shift();}
 const min=Math.min(...history.map(p=>p.credits)),max=Math.max(...history.map(p=>p.credits));const first=history[0].tick,span=Math.max(1,g.tick-first);
 el('chartLine').setAttribute('points',history.map(p=>((p.tick-first)/span*320)+','+(95-(p.credits-min)/Math.max(1,max-min)*90)).join(' '));put('chartRange','Cicli '+fmt(first)+'–'+fmt(g.tick)+' · '+fmt(min)+'–'+fmt(max)+' Cr');
}
document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));document.querySelectorAll<HTMLElement>('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==b.dataset.tab);});
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('state').textContent??'');put('copyStatus',' Copiato');}catch{const range=document.createRange();range.selectNodeContents(el('state'));const selection=window.getSelection();selection?.removeAllRanges();selection?.addRange(range);put('copyStatus',' Selezionato: copia manualmente.');}};

render();
