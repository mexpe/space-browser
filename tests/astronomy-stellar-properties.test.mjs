import assert from 'node:assert/strict';
import {stellarProperties} from '../src/astronomy/stellar-properties.ts';
const samples=Array.from({length:1024},(_,i)=>stellarProperties('system/'+i));
assert.deepEqual(samples[0],stellarProperties('system/0'));
assert.ok(new Set(samples.map(s=>s.temperature)).size>100);
for(const s of samples){
 assert.ok(Number.isFinite(s.temperature)&&s.temperature>=2000&&s.temperature<=40000);
 assert.ok(Number.isFinite(s.luminosity)&&s.luminosity>0);
 assert.ok(s.rgb.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
}
