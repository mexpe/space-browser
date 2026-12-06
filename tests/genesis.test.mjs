import assert from 'node:assert/strict';
import {Genesis,plan,capacity,hold} from '../src/genesis/engine.ts';
const g=new Genesis();
assert.ok(plan(g.state,s=>s.credits>=8)?.includes('Mine'));
for(let i=0;i<4000;i++){g.step();assert.ok(g.state.fuel>=0&&g.state.credits>=0&&g.state.ore>=0);}
assert.ok(g.state.level>0);
assert.ok(g.state.sites.some(s=>s.id!==0&&s.ore!==null));
assert.ok(g.state.modules.miner>0);
assert.ok(g.state.hull>0);
assert.ok(capacity(g.state)>20);
assert.ok(hold(g.state)>5);
const idle=new Genesis();idle.setDanger(true);idle.step();const calls=idle.planningCalls;idle.step();assert.equal(idle.planningCalls,calls);
const h=new Genesis();h.step();assert.equal(h.state.location,'belt');h.setDanger(true);h.step();assert.equal(h.state.location,'station');assert.ok(h.state.sites[0].risk>0);
assert.equal(plan({...h.state,ore:0,cargo:0},s=>s.credits>100,10),null);
console.log('Genesis tests passed');

const trade=new Genesis();trade.state.cargo=1;trade.setDanger(true);trade.step();assert.equal(trade.state.cargo,0);

const industry=new Genesis();industry.state.hull=1;industry.state.credits=500;
for(let i=0;i<3;i++)industry.step();
assert.equal(industry.state.industry.refinery,1);
industry.state.cargo=4;industry.pending=[];industry.step();assert.ok(industry.state.materials>0||industry.state.industry.factory===1);
const frontier=new Genesis();frontier.state.sites=frontier.state.sites.map(s=>({...s,ore:0}));frontier.state.ore=0;frontier.step();assert.equal(frontier.state.frontier,13);assert.ok(frontier.state.sites.length<=12);

const strategic=new Genesis();Object.assign(strategic.state,{hull:3,credits:161,modules:{tank:4,cargo:4,miner:4,engine:4},industry:{warehouse:1,reactor:1,refinery:1,factory:1,trade:1,shipyard:0},fuel:52});
for(let i=0;i<1000&&!strategic.state.industry.shipyard;i++)strategic.step();
assert.equal(strategic.state.industry.shipyard,1);

const wealthy=new Genesis();Object.assign(wealthy.state,{hull:5,credits:46827,modules:{tank:7,cargo:7,miner:7,engine:7},industry:{warehouse:1,reactor:1,refinery:1,factory:1,trade:1,shipyard:0},fuel:76,ore:0,frontier:120});wealthy.state.sites=wealthy.state.sites.map(s=>({...s,ore:0}));
for(let i=0;i<30&&!wealthy.state.industry.shipyard;i++)wealthy.step();
assert.equal(wealthy.state.industry.shipyard,1);assert.equal(wealthy.state.credits,46827-225-200);assert.equal(wealthy.state.parts,0);

const fleet=new Genesis();Object.assign(fleet.state,{hull:5,credits:5000,industry:{warehouse:1,reactor:1,refinery:1,factory:1,trade:1,shipyard:1},frontier:120});fleet.state.sites=fleet.state.sites.map(s=>({...s,ore:0}));fleet.state.ore=0;
for(let i=0;i<300;i++)fleet.step();assert.ok(fleet.fleet.some(d=>d.role==='scout'));assert.ok(fleet.state.frontier>120);assert.ok(fleet.fleetMissions>0);assert.ok(fleet.expandedNodes>0);

assert.ok(fleet.fleetInvestment>0);assert.ok(fleet.fleetExpenses>0);assert.ok(fleet.fleet.length<=12);assert.ok(fleet.state.sites.length<=12);
assert.equal(new Set(fleet.fleet.filter(d=>d.phase==='travel').map(d=>d.site)).size,fleet.fleet.filter(d=>d.phase==='travel').length);

const station=new Genesis();Object.assign(station.state,{hull:5,credits:30000,industry:{warehouse:1,reactor:1,refinery:1,factory:1,trade:1,shipyard:1}});station.fleetDelivered=1000;station.fleet=[...['miner','miner','scout'].map((role,i)=>({id:i+1,role,due:100,site:null,missions:0,cargo:0,level:1,expenses:0,revenue:0,phase:'idle'}))];station.step();assert.equal(station.state.hull,6);assert.equal(station.stationInvestment,15000);assert.ok(hold(station.state)>=85);assert.equal(plan(station.state,s=>s.location==='belt',50),null);for(let i=0;i<500;i++){station.step();assert.equal(station.state.location,'station');assert.ok(station.state.credits>=0);assert.ok(station.state.cargo<=hold(station.state));}assert.equal(station.state.hull,6);

import {createPrimordialState} from '../src/genesis/organism.ts';
import {actions,installedCapabilities} from '../src/genesis/modules.ts';
const a=createPrimordialState(),b=createPrimordialState();assert.deepEqual(a,b);a.modules.tank++;a.sites[0].ore=0;assert.equal(b.modules.tank,0);assert.equal(b.sites[0].ore,100);assert.ok(!actions(b).some(x=>x.name==='Refine'));b.industry.refinery=1;assert.ok(actions(b).some(x=>x.name==='Refine'));assert.ok(installedCapabilities(b).includes('refinery'));assert.ok(!actions(station.state).some(x=>x.name.startsWith('Travel ')));

const adaptive=new Genesis();Object.assign(adaptive.state,{hull:6,stationModules:{storage:0,industry:0,trade:0,shipyard:0},credits:1000,cargo:10});for(let i=0;i<60;i++)adaptive.step();assert.equal(adaptive.decisionInterval,12);assert.ok(adaptive.decisionSkipped>0);assert.ok(adaptive.decisionEvaluations<60);adaptive.setDanger(true);assert.equal(adaptive.nextDecision,0);

import {Learning} from '../src/genesis/learning.ts';
const learner=new Learning();for(let i=0;i<100;i++)learner.observe('Mine',true,0,1,i);learner.review(100);assert.ok(learner.profiles.Mine.bias>0);const choices=[{name:'Mine',score:50},{name:'Trade',score:50},{name:'Unavailable',score:0}];learner.adjust(choices,100,false);assert.equal(choices[0].name,'Mine');assert.equal(choices[2].score,0);learner.review(3000);assert.equal(learner.profiles.Mine.bias,0);for(let i=0;i<100;i++)learner.observe('Activity '+i,false,0,-1,i);assert.ok(Object.keys(learner.profiles).length<=32);assert.ok(learner.episodes.length<=64);

import {Skills} from '../src/genesis/skills.ts';
const skillBook=new Skills();const skillStart=createPrimordialState();skillStart.cargo=2;skillStart.credits=10;skillStart.industry.refinery=1;assert.equal(actions(skillStart).find(a=>a.name==='Refine').apply({...skillStart,credits:4}),null);for(let i=0;i<5;i++){skillBook.begin('Trade',['Refine','Sell materials'],skillStart,i*3);const mid=actions(skillStart).find(a=>a.name==='Refine').apply(skillStart);assert.ok(mid);skillBook.record(mid,i*3,false);const end=actions(mid).find(a=>a.name==='Sell materials').apply(mid);assert.ok(end);skillBook.record(end,i*3+1,true);}assert.equal(skillBook.library.length,1);assert.deepEqual(skillBook.find('Trade',skillStart,x=>x.credits>skillStart.credits,()=>true,20),['Refine','Sell materials']);assert.equal(skillBook.find('Trade',{...skillStart,danger:true},()=>true,()=>true,21),null);

const generic=new Skills();const origin=createPrimordialState();for(let i=0;i<5;i++){const start={...origin,sites:origin.sites.map(v=>({...v,ore:v.id===0?100:0}))};generic.begin('Acquire ore',['Travel 0','Mine'],start,i*2);const arrived=actions(start).find(a=>a.name==='Travel 0').apply(start);assert.ok(arrived);generic.record(arrived,i*2,false);const mined=actions(arrived).find(a=>a.name==='Mine').apply(arrived);assert.ok(mined);generic.record(mined,i*2+1,true);}assert.equal(generic.generalized,1);const other={...origin,sites:origin.sites.map(v=>({...v,ore:v.id===1?100:0,distance:2,risk:0}))};assert.deepEqual(generic.find('Acquire ore',other,x=>x.cargo>other.cargo,()=>true,20),['Travel 1','Mine']);assert.equal(generic.find('Acquire ore',{...other,sites:other.sites.map(v=>({...v,ore:0}))},()=>true,()=>true,21),null);

assert.ok(generic.find('Acquire ore',other,x=>x.cargo>other.cargo,()=>true,22));generic.interrupt(23);assert.equal(generic.interrupted,1);assert.equal(generic.library[0].failures,0);

import {Population} from '../src/genesis/population.ts';
const population=new Population();const founder=population.agents[0].engine;Object.assign(founder.state,{hull:6,credits:50000,stationModules:{storage:0,industry:0,trade:0,shipyard:0}});founder.state.industry.shipyard=1;population.limit=2;for(let i=0;i<202;i++)population.step();assert.equal(population.agents.length,2);assert.equal(population.agents[1].parent,1);assert.equal(population.agents[1].engine.state.hull,0);assert.notEqual(population.agents[1].engine.learning,founder.learning);assert.equal(population.investment,5409);
