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
