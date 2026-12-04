import assert from 'node:assert/strict';
import {Genesis,plan} from '../src/genesis/engine.ts';
const g=new Genesis();
assert.ok(plan(g.state,s=>s.credits>=8)?.includes('Mine'));
for(let i=0;i<4000;i++){g.step();assert.ok(g.state.fuel>=0&&g.state.credits>=0&&g.state.ore>=0);}
assert.ok(g.state.level>0);
assert.ok(g.state.sites.some(s=>s.id!==0&&s.ore!==null));
assert.ok(g.state.credits>278);
assert.equal(g.goal,'Idle');
const calls=g.planningCalls;g.step();assert.equal(g.planningCalls,calls);
const h=new Genesis();h.step();assert.equal(h.state.location,'belt');h.setDanger(true);h.step();assert.equal(h.state.location,'station');assert.ok(h.state.sites[0].risk>0);
assert.equal(plan({...h.state,ore:0,cargo:0},s=>s.credits>100,10),null);
console.log('Genesis tests passed');
