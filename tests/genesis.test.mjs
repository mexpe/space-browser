import assert from 'node:assert/strict';
import {Genesis,plan} from '../src/genesis/engine.ts';
const g=new Genesis();
assert.ok(plan(g.state,s=>s.credits>=8)?.includes('Mine'));
for(let i=0;i<100;i++){g.step();assert.ok(g.state.fuel>=0&&g.state.credits>=0&&g.state.ore>=0);}
assert.ok(g.state.level>0);
const h=new Genesis();h.step();assert.equal(h.state.location,'belt');h.setDanger(true);h.step();assert.equal(h.state.location,'station');
assert.equal(plan({...h.state,ore:0,cargo:0},s=>s.credits>100,10),null);
console.log('Genesis tests passed');
