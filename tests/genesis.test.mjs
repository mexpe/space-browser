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

// Both modes start with the primordial founder and the same scenario resources.
const depositYield = (_site, ore) => Math.floor(ore / 3);
const learningControl = new Population({ depositYield, learningEnabled: false });
const learningTrial = new Population({ depositYield });
assert.deepEqual(learningControl.agents[0].engine.state, learningTrial.agents[0].engine.state);
assert.equal(learningControl.agents[0].engine.state.ore, 33);
for (let i = 0; i < 200; i++) {
  learningControl.step();
  learningTrial.step();
}
const controlledEngine = learningControl.agents[0].engine;
assert.equal(controlledEngine.learning.reviews, 0);
assert.deepEqual(controlledEngine.learning.profiles, {});
assert.equal(controlledEngine.skills.reused, 0);
assert.ok(controlledEngine.planningCalls > 0);
assert.ok(learningTrial.agents[0].engine.learning.reviews > 0);
assert.ok(learningControl.snapshot().individuals[0].lastAction?.name);

const disabledPopulation = new Population({ learningEnabled: false });
const disabledFounder = disabledPopulation.agents[0].engine;
Object.assign(disabledFounder.state, { hull: 6, credits: 50000, stationModules: { storage: 0, industry: 0, trade: 0, shipyard: 0 } });
disabledFounder.state.industry.shipyard = 1;
for (let i = 0; i < 350; i++) disabledPopulation.step();
const child = disabledPopulation.agents[1].engine;
assert.ok(child.tick >= 100);
assert.equal(child.learning.reviews, 0);
assert.equal(child.skills.learned, 0);

const stranded = new Genesis(false);
Object.assign(stranded.state, { location: 'belt', fuel: 2, credits: 0, ore: 0 });
stranded.state.sites = stranded.state.sites.map(site => ({ ...site, ore: 0 }));
stranded.step();
assert.equal(stranded.state.location, 'station');
assert.equal(stranded.lastAction?.name, 'Return to station');

const liquidity = new Genesis(false);
Object.assign(liquidity.state, {
  hull: 3, credits: 4, cargo: 5, ore: 0,
  industry: { warehouse: 1, reactor: 1, refinery: 1, factory: 1, trade: 1, shipyard: 0 },
});
liquidity.state.sites = liquidity.state.sites.map(site => ({ ...site, ore: 0 }));
liquidity.step();
assert.equal(liquidity.lastAction?.name, 'Sell operating stock');
assert.equal(liquidity.state.credits, 8);
assert.equal(liquidity.state.cargo, 4);

const accessTrial = new Population();
const accessState = accessTrial.agents[0].engine.state;
accessState.credits = 0;
accessState.fuel = 4;
accessState.sites[1] = { ...accessState.sites[1], ore: 40, risk: 0.8 };
assert.deepEqual(accessTrial.snapshot().individuals[0].miningAccess, {
  knownOre: 140, safeOre: 100, reachableShipOre: 0,
});
accessState.credits = 2;
assert.equal(accessTrial.snapshot().individuals[0].miningAccess.reachableShipOre, 100);

const mortal = new Population({ depositYield: () => 0 });
mortal.agents[0].integrity = 2;
for (let i = 0; i < 100; i++) mortal.step();
assert.equal(mortal.snapshot().extinct, true);
assert.equal(mortal.snapshot().count, 0);
assert.equal(mortal.snapshot().individuals[0].died, 100);
mortal.step();
assert.equal(mortal.agents[0].engine.tick, 100);
assert.equal(mortal.births, 0);

const maintained = new Population({ depositYield: () => 0 });
const serviceable = maintained.agents[0];
serviceable.integrity = 80;
Object.assign(serviceable.engine.state, {
  hull: 6, credits: 40, stationModules: { storage: 0, industry: 0, trade: 0, shipyard: 0 },
});
for (let i = 0; i < 100; i++) maintained.step();
assert.equal(serviceable.integrity, 98);
assert.equal(serviceable.maintenanceSpent, 12);
assert.equal(serviceable.engine.state.credits, 28);

const cancelledProject = new Population({ depositYield: () => 0 });
const vulnerableStation = cancelledProject.agents[0];
vulnerableStation.integrity = 2;
Object.assign(vulnerableStation.engine.state, {
  hull: 6, danger: false, credits: 50000, industry: { shipyard: 1 },
  stationModules: { storage: 0, industry: 0, trade: 0, shipyard: 0 },
});
cancelledProject.step();
assert.equal(cancelledProject.snapshot().projects.length, 1);
vulnerableStation.engine.setDanger(true);
for (let i = 1; i < 202; i++) cancelledProject.step();
assert.equal(cancelledProject.snapshot().projects.length, 0);
assert.equal(cancelledProject.snapshot().births, 0);
assert.equal(cancelledProject.snapshot().extinct, true);

// A scout can discard a deposit in the same tick a miner exhausts it.
const sharedOre = new Population({ lifecycleEnabled: false });
const miningStation = sharedOre.agents[0].engine;
Object.assign(miningStation.state, {
  hull: 6, credits: 100, industry: { shipyard: 1 },
  stationModules: { storage: 0, industry: 0, trade: 0, shipyard: 0 },
  ore: 0, sites: [
    { id: 0, distance: 2, ore: 0, risk: 0 },
    { id: 1, distance: 3, ore: 5, risk: 0 },
  ],
});
miningStation.fleet = [
  { id: 1, role: 'miner', phase: 'travel', due: 1, site: 1, missions: 0, cargo: 0, level: 1, expenses: 0, revenue: 0 },
  { id: 2, role: 'scout', phase: 'idle', due: 1, site: null, missions: 0, cargo: 0, level: 1, expenses: 0, revenue: 0 },
];
sharedOre.step();
assert.equal(miningStation.state.sites.some(site => site.id === 1), false);
assert.equal(sharedOre.deposits.get(1), 0);

const ancestral = new Population({ founderTraits: { durability: 2, exploration: -1 }, lifecycleEnabled: false, mutationEnabled: false });
const ancestor = ancestral.agents[0].engine;
Object.assign(ancestor.state, {
  hull: 6, credits: 50000, industry: { shipyard: 1 },
  stationModules: { storage: 0, industry: 0, trade: 0, shipyard: 0 },
});
for (let i = 0; i < 10; i++) ancestor.learning.observe('Explore', true, 0, 1, 0);
ancestor.learning.review(0);
ancestor.skills.library = generic.library.map(skill => ({ ...skill, steps: [...skill.steps] }));
for (let i = 0; i < 201; i++) ancestral.step();
const descendant = ancestral.agents[1].engine;
assert.deepEqual(descendant.traits, ancestor.traits);
assert.notEqual(descendant.traits, ancestor.traits);
assert.equal(descendant.state.credits, 4);
assert.equal(descendant.state.hull, 0);
assert.equal(descendant.state.industry.shipyard, 0);
assert.equal(descendant.learning.episodes.length, 0);
assert.deepEqual(descendant.learning.profiles, {});
assert.ok(descendant.learning.inheritedPreferences.Explore > 0);
const goalAtBirth = [{ name: 'Explore', score: 10 }];
descendant.learning.adjust(goalAtBirth, 0, false);
assert.ok(goalAtBirth[0].score > 10);
const goalLater = [{ name: 'Explore', score: 10 }];
descendant.learning.adjust(goalLater, 2000, false);
assert.equal(goalLater[0].score, 10);
assert.equal(descendant.skills.inherited, 1);
assert.equal(descendant.skills.library[0].uses, 0);
assert.notEqual(descendant.skills.library[0].steps, ancestor.skills.library[0].steps);
assert.equal(descendant.skills.find('Acquire ore', { ...other, danger: true }, () => true, () => true, 1), null);
assert.deepEqual(descendant.skills.find('Acquire ore', other, x => x.cargo > other.cargo, () => true, 2), ['Travel 1', 'Mine']);

import { mutateTraits, neutralTraits } from '../src/genesis/traits.ts';
import { serviceStructure } from '../src/genesis/lifecycle.ts';

const traitSamples = (seed, startingTraits = neutralTraits) =>
  Array.from({ length: 60 }, (_, index) => mutateTraits(startingTraits, seed, index + 2));
assert.deepEqual(traitSamples(17), traitSamples(17));
assert.notDeepEqual(traitSamples(17), traitSamples(18));
assert.ok(traitSamples(17).some(trait => trait.durability > 0 || trait.exploration > 0));
assert.ok(traitSamples(17).some(trait => trait.durability < 0 || trait.exploration < 0));
assert.ok(traitSamples(17).every(trait => Math.abs(trait.durability) + Math.abs(trait.exploration) <= 1));
assert.ok(traitSamples(17, { durability: 3, exploration: -3 }).every(trait =>
  Math.abs(trait.durability) <= 3 && Math.abs(trait.exploration) <= 3));
assert.deepEqual(serviceStructure(80, { ...createPrimordialState(), credits: 40 }, { durability: 2, exploration: 0 }), {
  integrity: 98.5, cost: 16,
});

const longMemory = new Learning();
for (let i = 0; i < 30; i++) longMemory.observe('Explore', true, 0, 1, i);
for (let i = 0; i < 33; i++) longMemory.observe('Activity ' + i, true, 0, 0, 3000 + i);
assert.equal(longMemory.profiles.Explore, undefined);
const rememberedGoal = [{ name: 'Explore', score: 10 }];
longMemory.adjust(rememberedGoal, 4000, false);
assert.equal(rememberedGoal[0].score, 14);
assert.equal(longMemory.longTermSnapshot().find(entry => entry.activity === 'Explore').samples, 30);
for (let i = 0; i < 64; i++) longMemory.observe('Other ' + i, true, 0, 0, 5000 + i);
assert.equal(longMemory.longTermSnapshot().length, 64);
assert.equal(longMemory.longTermSnapshot().some(entry => entry.activity === 'Explore'), false);
assert.equal(new Learning().longTermSnapshot().length, 0);

const composition = new Skills();
const part = (id, goal, steps) => ({
  id, goal, steps, observations: 5, uses: 2, failures: 0,
  meanCredits: 1, meanValue: 1, meanTicks: steps.length, last: 0,
});
composition.library = [
  part(1, 'Refine ore', ['Refine', 'Refine']),
  part(2, 'Trade products', ['Manufacture', 'Sell parts']),
];
const composeStart = createPrimordialState();
Object.assign(composeStart, { cargo: 4, credits: 10 });
Object.assign(composeStart.industry, { refinery: 1, factory: 1 });
const tradeSuccess = end => end.credits > composeStart.credits;
const beforeComposition = structuredClone(composeStart);
assert.equal(composition.find('Trade products', composeStart, tradeSuccess, () => true, 0, step => step !== 'Refine'), null);
assert.deepEqual(composition.find('Trade products', composeStart, tradeSuccess, () => true, 1),
  ['Refine', 'Refine', 'Manufacture', 'Sell parts']);
assert.deepEqual(composeStart, beforeComposition);
assert.equal(composition.composed, 1);
assert.ok(composition.compositionChecks > 0);

const independentReplay = skillBook.find('Trade', skillStart, x => x.credits > skillStart.credits, () => true, 30);
assert.ok(independentReplay);
independentReplay.shift();
assert.deepEqual(skillBook.library[0].steps, ['Refine', 'Sell materials']);

import { assess, Strategy } from '../src/genesis/strategy.ts';

const frontierState = createPrimordialState();
Object.assign(frontierState, { ore: 0, credits: 0 });
frontierState.sites[0] = { ...frontierState.sites[0], ore: 0 };
const coordinator = new Strategy();
assert.equal(coordinator.review(frontierState, 1, 0, () => 0), true);
assert.equal(coordinator.plan.mission, 'survey');
assert.equal(coordinator.bonus('Explore'), 12);
assert.equal(coordinator.bonus('Safety'), 0);
assert.equal(coordinator.review({ ...frontierState, danger: true }, 12, 0, () => 0), true);
assert.equal(coordinator.bonus('Explore'), 0);
assert.equal(coordinator.review(frontierState, 212, 0, () => 0), true);
assert.equal(coordinator.plan.started, 1);
assert.equal(coordinator.plan.reviewAt, 381);
assert.equal(coordinator.review(frontierState, 242, 4, () => 0), true);
assert.equal(coordinator.completed, 1);
assert.equal(coordinator.plan.target, 8);
assert.equal(coordinator.review(frontierState, 422, 4, () => 0), true);
assert.equal(coordinator.deferred, 1);
assert.equal(coordinator.plan, null);

const lowFuel = { ...frontierState, fuel: 1 };
assert.equal(assess(lowFuel).canSurvey, false);
assert.equal(assess({ ...lowFuel, credits: 2 }).canSurvey, true);

const policyState = createPrimordialState();
policyState.hull = 1;
policyState.credits = 36;
policyState.cargo = 2;
policyState.industry.refinery = 1;
const investor = new Genesis(true);
const producer = new Genesis(true);
for(let sample=0;sample<30;sample++){
  investor.learning.observe('Earn credits', true, 0, 1, sample);
  producer.learning.observe('Earn credits', false, 0, -1, sample);
  producer.learning.observe('Refine ore', true, 0, 1, sample);
}
investor.state = structuredClone(policyState);
producer.state = structuredClone(policyState);
investor.step();
producer.step();
assert.equal(investor.strategicPlanning.plan.mission, 'industry');
assert.equal(producer.strategicPlanning.plan.mission, 'production');
assert.equal(investor.strategicPlanning.selections.industry, 1);
assert.equal(producer.strategicPlanning.selections.production, 1);

import { Society } from '../src/genesis/society.ts';

function socialAgent(id, home){
 return { id, home, parent:null, born:0, generation:0, integrity:100, maintenanceSpent:0, died:null, engine:new Genesis() };
}
const society=new Society();
const seller=socialAgent(1,0);
const buyer=socialAgent(2,12);
const remote=socialAgent(3,120);
const participants=[seller,buyer,remote];
Object.assign(seller.engine.state,{cargo:8,credits:20,modules:{tank:0,cargo:1,miner:0,engine:0}});
seller.engine.state.sites[1]={...seller.engine.state.sites[1],ore:30};
Object.assign(buyer.engine.state,{cargo:0,credits:40});
buyer.engine.state.industry.refinery=1;
const sociallyKnown=new Map([[1,27]]);
society.step(1,participants,sociallyKnown);
assert.deepEqual(society.visibleTo(1).map(contact=>contact.id),[2]);
assert.deepEqual(society.visibleTo(3),[]);
assert.equal(buyer.engine.state.sites[1].ore,null);
assert.equal(buyer.engine.state.cargo,0);
society.step(2,participants,sociallyKnown);
assert.equal(buyer.engine.state.sites[1].ore,27);
assert.equal(remote.engine.state.sites[1].ore,null);
assert.equal(buyer.engine.state.cargo,4);
assert.equal(seller.engine.state.cargo,4);
assert.equal(buyer.engine.state.credits,24);
assert.equal(seller.engine.state.credits,36);
assert.equal(society.snapshot().informationReceived,1);
assert.equal(society.snapshot().offersAccepted,1);

buyer.engine.state.cargo=0;
society.step(31,participants,sociallyKnown);
assert.equal(society.snapshot().pending,1);
buyer.engine.setDanger(true);
society.step(32,participants,sociallyKnown);
assert.equal(society.snapshot().offersAccepted,1);
assert.equal(society.snapshot().pending,0);
assert.equal(seller.engine.state.cargo,4);

const competition = new Society();
const supplier = socialAgent(1, 0);
const preferred = socialAgent(2, 12);
const rival = socialAgent(3, 5);
const market = [supplier, preferred, rival];
Object.assign(supplier.engine.state, { cargo: 8, credits: 20, modules: { tank: 0, cargo: 1, miner: 0, engine: 0 } });
for (const customer of [preferred, rival]) {
  customer.engine.state.credits = 60;
  customer.engine.state.industry.refinery = 1;
}
rival.engine.state.cargo = 1;
competition.step(1, market, new Map());
competition.step(2, market, new Map());
assert.equal(preferred.engine.state.cargo, 4);
assert.equal(preferred.engine.state.credits, 44);
assert.equal(rival.engine.state.cargo, 1);
assert.equal(competition.snapshot().contestedOffers, 1);

supplier.engine.state.cargo = 8;
preferred.engine.state.cargo = 0;
rival.engine.state.cargo = 0;
competition.step(31, market, new Map());
competition.step(32, market, new Map());
assert.equal(preferred.engine.state.cargo, 4, 'Equal bids favor the previous trading partner');
assert.equal(preferred.engine.state.credits, 24, 'A second qualifying bid raises the price to five');
assert.equal(rival.engine.state.credits, 60);
assert.equal(competition.snapshot().cooperationEvents, 1);
competition.step(301, market, new Map());
assert.equal(competition.specializationFor(supplier.id), 'supplier');
assert.equal(competition.specializationFor(preferred.id), 'processor');
assert.equal(competition.specializationFor(rival.id), null);
competition.step(601, market, new Map());
assert.equal(competition.specializationFor(supplier.id), null, 'Specialization is reversible without reinforcing activity');

const unspecialized = new Genesis(false);
const specialized = new Genesis(false);
specialized.socialSpecialization = 'supplier';
unspecialized.step();
specialized.step();
const earningScore = engine => engine.scores.find(goal => goal.name === 'Earn credits').score;
assert.equal(earningScore(specialized), earningScore(unspecialized)+8);
assert.equal(specialized.scores.find(goal=>goal.name==='Acquire ore').score,0);
assert.equal(competition.snapshot().peakSpecialists, 2);

import { Organizations } from '../src/genesis/organizations.ts';
const connectivity = new Organizations();
connectivity.review([{first:1,second:2},{first:2,second:3}]);
const originalGroup = connectivity.forMember(1);
assert.ok(originalGroup);
assert.equal(connectivity.forMember(3), originalGroup);
connectivity.review([{first:2,second:3},{first:3,second:4}]);
assert.equal(connectivity.forMember(4), originalGroup);
assert.equal(connectivity.forMember(1), null);
connectivity.review([{first:2,second:3}]);
assert.equal(connectivity.snapshot().dissolved, 1);

const processedMarket = new Society();
const materialVendor = socialAgent(1, 0);
const factoryBuyer = socialAgent(2, 12);
materialVendor.engine.state.materials=9;
factoryBuyer.engine.state.credits=100;
factoryBuyer.engine.state.industry.factory=1;
processedMarket.step(1,[materialVendor,factoryBuyer],new Map());
processedMarket.step(2,[materialVendor,factoryBuyer],new Map());
assert.equal(factoryBuyer.engine.state.materials,4);
assert.equal(materialVendor.engine.state.materials,5);
assert.equal(factoryBuyer.engine.state.credits,52);
assert.equal(materialVendor.engine.state.credits,52);
assert.equal(processedMarket.snapshot().materialsTraded,4);

const componentMarket = new Society();
const componentVendor = socialAgent(1, 0);
const shipyardBuyer = socialAgent(2, 12);
componentVendor.engine.state.parts=6;
shipyardBuyer.engine.state.hull=3;
shipyardBuyer.engine.state.credits=100;
Object.assign(shipyardBuyer.engine.state.industry,{warehouse:1,reactor:1,refinery:1,factory:1,trade:1});
componentMarket.step(1,[componentVendor,shipyardBuyer],new Map());
componentMarket.step(2,[componentVendor,shipyardBuyer],new Map());
assert.equal(shipyardBuyer.engine.state.parts,2);
assert.equal(componentVendor.engine.state.parts,4);
assert.equal(shipyardBuyer.engine.state.credits,40);
assert.equal(componentVendor.engine.state.credits,64);
assert.equal(componentMarket.snapshot().partsTraded,2);

const teachingNetwork = new Society();
const teacher = socialAgent(1, 0);
const students = [socialAgent(2, 12), socialAgent(3, 24)];
const classMembers=[teacher,...students];
teacher.engine.skills.library=generic.library.map(skill=>({...skill,steps:[...skill.steps]}));
teacher.engine.state.modules.cargo=1;
for(const student of students)student.engine.state.industry.refinery=1;
for(let round=0;round<6;round++){
  teacher.engine.state.cargo=8;
  for(const [index,student] of students.entries()){
    student.engine.state.credits=100;
    student.engine.state.cargo=0;
    student.engine.state.danger=index!==round%2;
  }
  teachingNetwork.step(round*30+1,classMembers,new Map());
  teachingNetwork.step(round*30+2,classMembers,new Map());
}
assert.equal(teachingNetwork.snapshot().organizations.groups.length,0);
for(const student of students)student.engine.state.danger=false;
teachingNetwork.step(181,classMembers,new Map());
assert.deepEqual(teachingNetwork.snapshot().organizations.groups[0].members,[1,2,3]);
teachingNetwork.step(182,classMembers,new Map());
teachingNetwork.step(211,classMembers,new Map());
teachingNetwork.step(212,classMembers,new Map());
assert.equal(teachingNetwork.snapshot().lessonsReceived,2);
for(const student of students){
  assert.equal(student.engine.skills.cultural,1);
  assert.equal(student.engine.skills.library[0].uses,0);
  assert.notEqual(student.engine.skills.library[0].steps,teacher.engine.skills.library[0].steps);
}

import { defaultSystemId, GenesisSpace, transferAU } from '../src/genesis/space.ts';
import { planetarySystem } from '../src/astronomy/planetary-systems.ts';

const world = new GenesisSpace();
const duplicateWorld = new GenesisSpace(defaultSystemId);
assert.equal(world.site(0).id, planetarySystem(defaultSystemId).planets[0].id);
assert.deepEqual(world.site(12), duplicateWorld.site(12));
assert.equal(world.site(12).kind, 'asteroid');
assert.notEqual(world.site(12).id, world.site(13).id);
assert.throws(() => world.site(world.count), RangeError);
assert.equal(world.candidate(0, 2).distance, Math.max(1, Math.ceil(world.distanceAU(0, 2) / transferAU)));
assert.equal(world.distanceAU(2, 0), world.distanceAU(0, 2));

const spatialPopulation = new Population({ space: world, lifecycleEnabled: false, societyEnabled: false });
const traveler = spatialPopulation.agents[0].engine;
assert.equal(traveler.state.ore, world.site(0).ore);
const tripDistance = traveler.state.sites[2].distance;
assert.ok(tripDistance > 1);
traveler.pending = ['Travel 2','Survey'];
spatialPopulation.step();
assert.deepEqual(traveler.transit, { from: 0, to: 2, departed: 1, arrives: 1+tripDistance });
assert.equal(traveler.state.fuel, 20-tripDistance);
for(let time=1;time<tripDistance;time++){
  spatialPopulation.step();
  assert.equal(traveler.lastAction.tick,1);
}
spatialPopulation.step();
assert.equal(traveler.transit, null);
assert.equal(spatialPopulation.snapshot().systemId, defaultSystemId);

const emptyWorld = new GenesisSpace('universe/1477/galaxy/0/region/0/system/0');
const emptyPopulation = new Population({ space: emptyWorld });
assert.equal(emptyWorld.count,1);
assert.equal(emptyPopulation.agents[0].engine.state.ore,0);
for(let time=0;time<100;time++)emptyPopulation.step();
assert.equal(emptyPopulation.agents[0].engine.state.sites.length,1);
assert.equal(emptyPopulation.snapshot().births,0);

import { SpaceConstruction } from '../src/genesis/construction.ts';
import { GenesisUniverse } from '../src/genesis/universe.ts';

const construction = new SpaceConstruction();
const architect = socialAgent(1,0);
Object.assign(architect.engine.state,{
  hull:6,credits:900,cargo:8,materials:6,industry:{shipyard:1},
  sites:[world.candidate(0,0,50),world.candidate(0,1,25),world.candidate(0,2,20)],
});
architect.engine.fleet=[{role:'miner'}];
construction.review(world,1,architect);
const contract=construction.snapshot().outposts[0];
assert.ok(contract);
assert.equal(contract.status,'building');
assert.equal(architect.engine.state.credits,780);
assert.equal(architect.engine.state.cargo,4);
assert.equal(architect.engine.state.materials,4);
assert.equal(construction.supports(1,contract.site),false);
construction.review(world,contract.readyAt,architect);
assert.equal(construction.supports(1,contract.site),true);
assert.equal(construction.supports(2,contract.site),false);
architect.died=contract.readyAt+1;
construction.review(world,architect.died,architect);
assert.equal(construction.snapshot().outposts[0].status,'abandoned');
assert.equal(construction.snapshot().abandoned,1);
assert.equal(construction.supports(1,contract.site),false);

const colonyExperiment = new GenesisUniverse(world,{lifecycleEnabled:false,societyEnabled:false});
const shipyard=colonyExperiment.initial.agents[0].engine;
Object.assign(shipyard.state,{
  hull:6,credits:50000,materials:20,parts:12,industry:{shipyard:1},
  stationModules:{storage:0,industry:0,trade:0,shipyard:0},
});
for(let i=0;i<8;i++)colonyExperiment.step();
const flight=colonyExperiment.snapshot().expeditions[0];
assert.ok(flight);
assert.equal(flight.origin,world.systemId);
assert.notEqual(flight.id,world.systemId);
assert.ok(flight.distanceLY>0);
assert.ok(flight.arrives>flight.started);
assert.equal(colonyExperiment.snapshot().systems.length,1);
while(colonyExperiment.tick<flight.arrives)colonyExperiment.step();
const colony=colonyExperiment.snapshot().systems.find(system=>system.id===flight.id);
assert.ok(colony);
assert.equal(colony.founded,flight.arrives);
assert.equal(colony.parent,1);
assert.equal(colony.count,1);
assert.equal(colonyExperiment.arrivals,1);
assert.equal(colonyExperiment.snapshot().expeditions.some(expedition=>expedition.id===flight.id),false);

function miningTrip(supported){
  const engine=new Genesis(false);
  engine.state.industry.shipyard=1;
  engine.state.credits=40;
  engine.state.sites=[engine.state.sites[0],{id:1,distance:9,ore:20,risk:0}];
  engine.state.sites[0]={...engine.state.sites[0],ore:0};
  engine.state.ore=0;
  engine.fleet=[{id:1,role:'miner',due:1,site:null,missions:0,cargo:0,level:1,expenses:0,revenue:0,phase:'idle'}];
  engine.outpostSupport=site=>supported&&site===1;
  engine.step();
  return engine.fleet[0];
}
assert.equal(miningTrip(true).due,8);
assert.equal(miningTrip(false).due,12);
assert.equal(miningTrip(true).expenses,4);
assert.equal(miningTrip(false).expenses,5);

assert.equal(mortal.livingAgents().length,0);
assert.deepEqual(mortal.snapshot(0).individuals.map(individual=>individual.id),[1]);
assert.throws(()=>new GenesisSpace('universe/1477/galaxy/0/region/512/system/2'),RangeError);
assert.throws(()=>new GenesisSpace('universe/999999999999999999/galaxy/0/region/0/system/2'),RangeError);
const fullyBarren = new GenesisUniverse(emptyWorld);
for(let tick=0;tick<6000&&fullyBarren.running;tick++)fullyBarren.step();
assert.equal(fullyBarren.snapshot().count,0);
assert.equal(fullyBarren.snapshot().launches,0);
assert.equal(fullyBarren.initial.snapshot().deaths,1);

const stressPopulation=new Population({space:world,initialFounders:64});
assert.equal(stressPopulation.count,64);
assert.equal(stressPopulation.peakCount,64);
assert.equal(new Set(stressPopulation.livingAgents().map(agent=>agent.home)).size,64);
stressPopulation.step();
assert.equal(stressPopulation.count,64);
assert.equal(stressPopulation.snapshot(0).individuals.length,64);

const boundaries = new Society();
const boundaryObserver = socialAgent(1,36);
const leftBoundary = socialAgent(2,0);
const rightBoundary = socialAgent(3,72);
const outOfRange = socialAgent(4,73);
boundaries.step(1,[boundaryObserver,leftBoundary,rightBoundary,outOfRange],new Map());
assert.deepEqual(boundaries.visibleTo(boundaryObserver.id).map(contact=>contact.id),[2,3]);
