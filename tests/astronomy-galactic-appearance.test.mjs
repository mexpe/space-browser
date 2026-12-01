import assert from 'node:assert/strict';
import {galacticAppearance,overviewDistance} from '../src/astronomy/galactic-appearance.ts';
assert.ok(galacticAppearance(0).warmth>galacticAppearance(10000).warmth);
assert.ok(galacticAppearance(0).opacity<galacticAppearance(15000).opacity);
assert.ok(galacticAppearance(48000).opacity<galacticAppearance(39000).opacity);
for(const a of [.4,.6,1,1.8]){
 const d=overviewDistance(a);
 assert.ok(Math.asin(50000/d)<Math.min(55*Math.PI/360,Math.atan(Math.tan(55*Math.PI/360)*a)));
}
