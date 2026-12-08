import {installedCapabilities} from './modules.ts';
import {capacity,hold,moduleCost,projectReserve} from './engine';
import {Population} from './population.ts';
import {GenesisSpace,defaultSystemId} from './space.ts';
import {GenesisUniverse} from './universe.ts';
const query=new URLSearchParams(location.search);
let space:GenesisSpace|undefined;
let spaceError=false;
if(query.has('space')||query.has('system')){
 try{space=new GenesisSpace(query.get('system')||defaultSystemId);}
 catch{spaceError=true;}
}
let universe=space?new GenesisUniverse(space):null;
let population=universe?.initial??new Population();
let g=population.agents[0].engine,running=false;
const canAdvance=()=>universe?.running??population.count>0;
const advance=()=>universe?universe.step():population.step();
type SpaceView=ReturnType<typeof import('./space-view.ts')['createSpaceView']>;
let spaceView:SpaceView|undefined;
let viewGeneration=0;
const historyLimit=128;
const el=(id:string)=>document.getElementById(id)!;
const danger=el('danger') as HTMLInputElement,speed=el('speed') as HTMLSelectElement;
const spatialSystem=el('spatialSystem') as HTMLSelectElement;
const individualSelect=el('individualSelect') as HTMLSelectElement;
const history:{tick:number;credits:number}[]=[];
const fmt=(n:number)=>n.toLocaleString('it-IT');
const put=(id:string,v:unknown)=>{el(id).textContent=String(v);};
function render(){if(!canAdvance()){running=false;el('run').textContent='Avvia';}
 (el('run') as HTMLButtonElement).disabled=!canAdvance();
 (el('step') as HTMLButtonElement).disabled=!canAdvance();
 const {sites,...state}=g.state;const snapshot=population.snapshot(historyLimit);renderDashboard();renderPopulation(snapshot);spaceView?.update(snapshot);
 if(snapshot.construction){
  put('spatialConstruction',fmt(snapshot.construction.outposts.filter(outpost=>outpost.status==='active').length)+' avamposti attivi · '+
   fmt(snapshot.construction.outposts.filter(outpost=>outpost.status==='building').length)+' cantieri · '+fmt(snapshot.construction.abandoned)+' abbandonati');
 }
 const colonies=universe?.snapshot();
 if(colonies&&spatialSystem.options.length!==colonies.systems.length){
  spatialSystem.replaceChildren(...colonies.systems.map(system=>new Option(system.id,system.id)));
  spatialSystem.value=population.space?.systemId??'';
 }
 if(colonies)put('spatialColonies',fmt(colonies.systems.length)+' sistemi fondati · '+fmt(colonies.expeditions.length)+' spedizioni in viaggio · '+
  fmt(colonies.count)+' agenti vivi'+(colonies.systems.length>1?' · '+colonies.systems.slice(1).map(system=>system.id+' ('+fmt(system.count)+')').join(' / '):''));el('state').textContent=JSON.stringify({tick:g.tick,population:snapshot,colonies,...state,capabilities:installedCapabilities(g.state),fuelCapacity:capacity(g.state),cargoCapacity:hold(g.state),class:'S'+g.state.hull,upgradeCosts:Object.fromEntries((['tank','cargo','miner','engine'] as const).map(k=>[k,moduleCost(g.state,k)])),projectReserve:projectReserve(g.state),expandedNodes:g.expandedNodes,planningMs:Math.round(g.planningMs),stationSince:g.stationSince,stationInvestment:g.stationInvestment,stationDecision:g.stationDecision,stationProduction:g.stationProduction,stationSales:g.stationSales,stationSpecialization:g.state.hull===6?Object.entries(g.state.stationModules??{}).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).map(([k])=>k):[],fleetInvestment:g.fleetInvestment,fleetExpenses:g.fleetExpenses,fleetRevenue:g.fleetRevenue,fleetDecision:g.fleetDecision,fleet:g.fleet,fleetDelivered:g.fleetDelivered,fleetMissions:g.fleetMissions,strategy:g.strategy,searchExhausted:g.searchExhausted,goal:g.goal,reason:g.reason,planningCalls:g.planningCalls,decisionEvaluations:g.decisionEvaluations,decisionSkipped:g.decisionSkipped,decisionInterval:g.decisionInterval,nextDecision:g.nextDecision,wakeReason:g.wakeReason,learning:g.learning,skills:{interrupted:g.skills.interrupted,unavailable:g.skills.unavailable,library:g.skills.library,generalized:g.skills.generalized,validationChecks:g.skills.validationChecks,learned:g.skills.learned,reused:g.skills.reused,completed:g.skills.completed,rejected:g.skills.rejected,abandoned:g.skills.abandoned,events:g.skills.events}},null,2);el('scores').textContent=g.scores.map(s=>s.name+': '+s.score).join('\n');el('plan').textContent=g.pending.join(' → ')||'—';el('log').textContent=g.log.join('\n');el('memory').textContent=sites.map(s=>'Zona '+s.id+' · distanza '+s.distance+' · '+(s.ore===null?'Sconosciuta':s.ore+' minerali')+' · rischio '+Math.round(s.risk*100)+'%').join('\n');}
el('run').onclick=()=>{running=!running;el('run').textContent=running?'Pausa':'Avvia';put('status',running?'Simulazione attiva':'In pausa');};
el('step').onclick=()=>{advance();render();};
el('reset').onclick=()=>{running=false;el('run').textContent='Avvia';universe=space?new GenesisUniverse(space):null;choosePopulation(universe?.initial??new Population());};
danger.onchange=()=>{g.setDanger(danger.checked);render();};
setInterval(()=>{if(running){for(let i=0;i<Number(speed.value)&&canAdvance();i++)advance();render();}},1000);

function renderPopulation(snapshot:ReturnType<Population['snapshot']>){
 const selectedId=Number(individualSelect.value);
 if(individualSelect.options.length!==snapshot.individuals.length||
    snapshot.individuals.some((agent,index)=>individualSelect.options[index]?.value!==String(agent.id))){
  individualSelect.replaceChildren(...snapshot.individuals.map(individual=>
   new Option('GEN-'+String(individual.id).padStart(4,'0'),String(individual.id))
  ));
 }
 const individual=snapshot.individuals.find(agent=>agent.id===selectedId)??snapshot.individuals[0];
 individualSelect.value=String(individual.id);
 const parent=individual.parent===null?'Fondatore':'Genitore GEN-'+String(individual.parent).padStart(4,'0');
 put('individualLineage',parent+' · generazione '+individual.generation+' · nascita al ciclo '+fmt(individual.born));
 const lifeStatus=individual.died===null?individual.integrity+'%':'Perso al ciclo '+fmt(individual.died);
 put('individualIntegrity',lifeStatus+' · manutenzione '+fmt(individual.maintenanceSpent)+' Cr');
 const inherited=Object.entries(individual.inheritedPreferences).map(([goal,bias])=>goal+' '+(bias>0?'+':'')+bias);
 put('individualTraits','Robustezza '+individual.traits.durability+' · Esplorazione '+individual.traits.exploration+
  ' · Competenze trasmesse '+individual.inheritedSkills+(inherited.length?' · Preferenze iniziali: '+inherited.join(', '):''));
 const contacts=individual.contacts.map(contact=>'GEN-'+String(contact.id).padStart(4,'0')+
  ' · S'+contact.hull+' · distanza '+fmt(contact.distance));
 put('individualContacts',contacts.join(' / ')||'Nessun contatto nell’ultima scansione');
 const specializationLabels={supplier:'Fornitura di minerale',processor:'Approvvigionamento industriale',survey:'Ricognizione'};
 put('individualSpecialization',individual.specialization?specializationLabels[individual.specialization]:'Nessuna attività prevalente');
 const organization=snapshot.society?.organizations?.groups.find(group=>group.id===individual.organization);
 put('individualOrganization',(organization?'Gruppo '+fmt(organization.id)+' · '+fmt(organization.members.length)+' membri':'Nessun gruppo')+
  ' · '+fmt(individual.culturalSkills)+' competenze ricevute');
 const exchange=snapshot.society;
 put('populationExchange',exchange?fmt(exchange.messagesSent)+' messaggi · '+fmt(exchange.informationReceived)+
  ' informazioni ricevute · '+fmt(exchange.offersAccepted)+' scambi · '+fmt(exchange.oreTraded)+' minerali · '+
  fmt(exchange.materialsTraded)+' materiali · '+fmt(exchange.partsTraded)+' componenti · '+
  fmt(exchange.contestedOffers)+' offerte contese · '+fmt(exchange.cooperationEvents)+' interazioni ripetute o reciproche':'—');
 const plan=individual.strategy;
 const assessment=individual.strategicAssessment;
 put('individualStrategy',[
  plan?plan.milestone+' · '+fmt(plan.progress)+' / '+fmt(plan.target)+' · revisione entro '+fmt(plan.reviewAt):'Nessun traguardo',
  individual.strategyReason,
  fmt(individual.strategyCompleted)+' completati · '+fmt(individual.strategyDeferred)+' rinviati'
 ].filter(Boolean).join(' · '));
 put('individualAssessment',assessment?[
  assessment.canSurvey?'Ricognizione raggiungibile':'Ricognizione fuori portata',
  assessment.canRefine?'Raffinazione':'',
  assessment.canManufacture?'Produzione componenti':'',
  fmt(assessment.freeCargo)+' stiva libera',
  fmt(assessment.liquidCredits)+' Cr disponibili'
 ].filter(Boolean).join(' · '):'In attesa');
 const memory=individual.longTermMemory;
 const recent=memory.at(-1);
 put('individualCognition',fmt(memory.length)+' attività ricordate · '+fmt(individual.composedSkills)+
  ' piani composti su '+fmt(individual.compositionChecks)+' combinazioni verificate'+
  (recent?' · Ultima attività: '+recent.activity+' ('+fmt(recent.samples)+' esiti)':''));
 put('individualGoal',individual.goal||'In attesa');
 put('individualLastAction',individual.lastAction
  ? individual.lastAction.name+' · ciclo individuale '+fmt(individual.lastAction.tick)
  : '—');
 put('individualNextAction',individual.nextAction??'—');
 const access=individual.miningAccess;
 put('individualMiningAccess',[access.knownOre,access.safeOre,access.reachableShipOre].map(fmt).join(' / '));
 put('individualReason',individual.reason||'—');
 put('historyScope',snapshot.archivedNotShown?fmt(snapshot.archivedNotShown)+' individui precedenti conservati nell’archivio della simulazione':'');
 put('populationSummary',JSON.stringify(snapshot,null,2));
}
individualSelect.onchange=()=>renderPopulation(population.snapshot(historyLimit));

function renderDashboard(){
 const s=g.state;
 put('status',!canAdvance()?'Estinzione':running?'Simulazione attiva':'In pausa');put('tick','Ciclo '+fmt(universe?.tick??population.tick));put('class','S'+s.hull);
 put('specialization',s.hull===6?'Stazione · '+(Object.entries(s.stationModules??{}).filter(([,v])=>v>0).map(([k])=>k).join(' / ')||'non specializzata'):'Navicella · generazione '+fmt(population.agents[0].generation));
 put('credits',fmt(s.credits)+' Cr');put('fleetCount',g.fleet.length);put('materials',fmt(s.materials));put('parts',fmt(s.parts));
 for(const [id,value,max] of [['cargo',s.cargo,hold(s)],['fuel',s.fuel,capacity(s)]] as const){const bar=el(id+'Bar') as HTMLProgressElement;bar.max=max;bar.value=value;put(id+'Text',value+' / '+max);}
 put('goal',g.goal||'In attesa');put('strategy',g.strategy);put('reason',g.reason);
 put('caps',installedCapabilities(s).join(' · '));put('moduleList',[...Object.entries(s.modules).map(([k,v])=>k+': '+v),...Object.entries(s.industry).map(([k,v])=>k+': '+(v?'Installato':'—')),...Object.entries(s.stationModules??{}).map(([k,v])=>'Stazione / '+k+': '+v)].join('\n'));
 put('fleetStats','Consegne: '+fmt(g.fleetDelivered)+'\nOperazioni: '+fmt(g.fleetMissions)+'\nInvestimenti: '+fmt(g.fleetInvestment)+' Cr\nSpese: '+fmt(g.fleetExpenses)+' Cr\nRicavi diretti: '+fmt(g.fleetRevenue)+' Cr\n'+g.fleetDecision);
 const rows=g.fleet.map(d=>{const tr=document.createElement('tr');for(const v of [d.id,d.role,d.level,d.phase,d.cargo]){const td=document.createElement('td');td.textContent=String(v);tr.append(td);}return tr;});el('fleetRows').replaceChildren(...rows);
 put('learningSummary','Revisioni: '+g.learning.reviews+' · Esperimenti: '+g.learning.experiments+'\n'+g.learning.decision);put('learningProfiles',Object.entries(g.learning.profiles).map(([k,p])=>k+' · '+p.successes+'/'+p.attempts+' azioni riuscite · saldo '+p.credits+' Cr · preferenza '+(p.bias>=0?'+':'')+p.bias).join('\n')||'Nessuna esperienza');put('learningEpisodes',g.learning.episodes.map(e=>e.tick+' · '+e.activity+' · '+(e.success?'Riuscita':'Fallita')+' · esito '+e.reward+' · '+e.credits+' Cr').join('\n')); 
 put('skillSummary','Generalizzate: '+g.skills.generalized+' · Verifiche: '+g.skills.validationChecks+' · Apprese: '+g.skills.learned+' · Riutilizzi: '+g.skills.reused+' · Completati: '+g.skills.completed+' · Rifiutati: '+g.skills.rejected+' · Interruzioni: '+g.skills.interrupted+' · Indisponibili: '+g.skills.unavailable+' · Abbandonate: '+g.skills.abandoned);put('skillList',g.skills.library.map(k=>'SKILL-'+k.id+' · '+k.goal+'\n'+k.steps.join(' → ')+'\nOsservazioni: '+k.observations+' · Valore medio: '+k.meanValue.toFixed(1)+' · Saldo medio: '+k.meanCredits.toFixed(1)+' Cr · Durata: '+k.meanTicks.toFixed(1)+' tick · Utilizzi: '+k.uses+' · Fallimenti: '+k.failures).join('\n\n')||'Nessuna abilità consolidata');put('skillEvents',g.skills.events.join('\n')); 
 put('perf','Revisioni decisionali: '+fmt(g.decisionEvaluations)+'\nCicli senza revisione: '+fmt(g.decisionSkipped)+'\nIntervallo: '+g.decisionInterval+' tick\nUltimo risveglio: '+g.wakeReason+'\nPianificazioni: '+fmt(g.planningCalls)+'\nNodi: '+fmt(g.expandedNodes)+'\nGOAP: '+g.planningMs.toFixed(1)+' ms\nBudget esaurito: '+(g.searchExhausted?'Sì':'No'));
 if(history.at(-1)?.tick!==g.tick){history.push({tick:g.tick,credits:s.credits});if(history.length>180)history.shift();}
 const min=Math.min(...history.map(p=>p.credits)),max=Math.max(...history.map(p=>p.credits));const first=history[0].tick,span=Math.max(1,g.tick-first);
 el('chartLine').setAttribute('points',history.map(p=>((p.tick-first)/span*320)+','+(95-(p.credits-min)/Math.max(1,max-min)*90)).join(' '));put('chartRange','Cicli '+fmt(first)+'–'+fmt(g.tick)+' · '+fmt(min)+'–'+fmt(max)+' Cr');
}
document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));document.querySelectorAll<HTMLElement>('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==b.dataset.tab);});
el('copy').onclick=async()=>{try{await navigator.clipboard.writeText(el('state').textContent??'');put('copyStatus',' Copiato');}catch{const range=document.createRange();range.selectNodeContents(el('state'));const selection=window.getSelection();selection?.removeAllRanges();selection?.addRange(range);put('copyStatus',' Selezionato: copia manualmente.');}};

function openSpatialView(world:GenesisSpace){
 const generation=++viewGeneration;
 spaceView?.dispose();
 spaceView=undefined;
 el('spatialPanel').hidden=false;
 el('systemMap').hidden=true;
 put('spatialStatus',world.systemId+' · '+fmt(world.count)+' siti catalogati · epoca iniziale');
 import('./space-view.ts').then(({createSpaceView})=>{
  if(generation!==viewGeneration)return;
  el('systemMap').hidden=false;
  spaceView=createSpaceView(el('systemMap'),world);
  spaceView.update(population.snapshot(historyLimit));
 }).catch(()=>{
  if(generation!==viewGeneration)return;
  el('systemMap').hidden=true;
  put('spatialStatus',world.systemId+' · mappa WebGL indisponibile; simulazione attiva');
 });
}
function choosePopulation(next:Population){
 const oldSpace=population.space;
 population=next;
 g=population.agents[0].engine;
 history.length=0;
 individualSelect.value='1';
 danger.checked=g.state.danger;
 if(population.space){
  spatialSystem.value=population.space.systemId;
  if(population.space!==oldSpace)openSpatialView(population.space);
 }
 render();
}
spatialSystem.onchange=()=>{
 const selected=universe?.populationAt(spatialSystem.value);
 if(selected)choosePopulation(selected);
};
if(spaceError){
 el('spatialPanel').hidden=false;
 spatialSystem.disabled=true;
 put('spatialStatus','Sistema astronomico non valido');
}
// Accelerated runs use the same live simulation, yielding between bounded batches.
const rapid=document.createElement('section');
rapid.className='panel';
rapid.innerHTML='<h2>Test rapido · V1.1</h2><div class="controls" id="rapidButtons"></div><progress id="rapidProgress" max="1" value="0"></progress><p id="rapidStatus" role="status">Pronto</p><button id="rapidStop" disabled>Interrompi</button> <button id="rapidCopy" disabled>Copia JSON sintetico</button> <button id="rapidDownload" disabled>Scarica JSON completo</button>';
document.querySelector('.controls')!.after(rapid);
let busy=false,stopRequested=false;
let report:Record<string,unknown>|null=null;
let fullReport:string|null=null;
const clock=()=>universe?.tick??population.tick;
const populations=()=>universe?universe.snapshot().systems.map(s=>({id:s.id,population:universe!.populationAt(s.id)!})):[{id:'laboratory',population}];
function metrics(){
 const systems=populations().map(({id,population:p})=>({id,tick:p.tick,count:p.count,births:p.births,deaths:p.deaths,peakCount:p.peakCount}));
 return {tick:clock(),count:systems.reduce((n,s)=>n+s.count,0),births:systems.reduce((n,s)=>n+s.births,0),deaths:systems.reduce((n,s)=>n+s.deaths,0),systems,universe:universe?.snapshot()??null};
}
const rapidControls=()=>Array.from(document.querySelectorAll<HTMLInputElement|HTMLButtonElement|HTMLSelectElement>('#run,#step,#reset,#danger,#speed,#spatialSystem,#individualSelect,#rapidButtons button,#rapidCopy,#rapidDownload'));
async function rapidRun(requested:number){
 if(busy)return;
 busy=true;stopRequested=false;running=false;put('run','Avvia');
 const start=clock(),started=performance.now(),initial=metrics(),samples=[initial];
 const interval=Math.max(1,Math.ceil(requested/100));
 let next=start+interval;
 const controls=rapidControls(),disabled=controls.map(c=>c.disabled);
 controls.forEach(c=>c.disabled=true);
 (el('rapidStop') as HTMLButtonElement).disabled=false;
 const progress=el('rapidProgress') as HTMLProgressElement;
 progress.max=requested;progress.value=0;
 let failure:string|null=null;
 try{
  while(clock()-start<requested&&canAdvance()&&!stopRequested){
   const deadline=performance.now()+12;
   do{
    advance();
    if(clock()>=next){samples.push(metrics());next+=interval;}
   }while(clock()-start<requested&&canAdvance()&&performance.now()<deadline);
   progress.value=clock()-start;
   put('rapidStatus',fmt(clock()-start)+' / '+fmt(requested)+' cicli');
   await new Promise<void>(resolve=>setTimeout(resolve,0));
  }
 }catch(error){failure=String(error);}
 finally{
  const elapsedMs=performance.now()-started,executed=clock()-start,final=metrics();
  report={schemaVersion:1,version:'1.1',mode:universe?'space':'laboratory',system:space?.systemId??null,requested,executed,startTick:start,endTick:clock(),elapsedMs,cyclesPerSecond:executed/Math.max(.001,elapsedMs/1000),reason:failure?'error':!canAdvance()?'extinction':stopRequested?'stopped':'completed',error:failure,initial,final,samples};
  fullReport=JSON.stringify({...report,populations:populations().map(({id,population:p})=>({id,snapshot:p.snapshot()}))},null,2);
  busy=false;controls.forEach((c,i)=>c.disabled=disabled[i]);
  (el('rapidStop') as HTMLButtonElement).disabled=true;
  (el('rapidCopy') as HTMLButtonElement).disabled=false;
  (el('rapidDownload') as HTMLButtonElement).disabled=false;
  render();
  put('rapidStatus',fmt(executed)+' cicli · '+fmt(final.count)+' vivi · '+fmt(final.births)+' nascite · '+fmt(final.deaths)+' morti · '+(elapsedMs/1000).toFixed(2)+' s · '+String(report.reason));
 }
}
for(const n of [1000,10000,50000,100000,1000000,10000000]){
 const button=document.createElement('button');button.textContent=fmt(n)+' cicli';button.onclick=()=>void rapidRun(n);el('rapidButtons').append(button);
}
el('rapidStop').onclick=()=>{stopRequested=true;};
el('rapidCopy').onclick=async()=>{if(!report)return;const {samples:_,...summary}=report;const json=JSON.stringify(summary,null,2);try{await navigator.clipboard.writeText(json);put('rapidStatus','JSON sintetico copiato');}catch{const area=document.createElement('textarea');area.value=json;rapid.append(area);area.select();}};
el('rapidDownload').onclick=()=>{if(!report)return;const url=URL.createObjectURL(new Blob([fullReport??'{}'],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='genesis-'+String(report.endTick)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
el('reset').addEventListener('click',()=>{report=null;(el('rapidCopy') as HTMLButtonElement).disabled=true;(el('rapidDownload') as HTMLButtonElement).disabled=true;put('rapidStatus','Pronto');(el('rapidProgress') as HTMLProgressElement).value=0;});
if(space)openSpatialView(space);
render();
