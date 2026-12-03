import assert from 'node:assert/strict';
import {worldSampler,worldSurface} from '../src/astronomy/world-surface.ts';
import {planetProperties} from '../src/astronomy/planet-properties.ts';
const base=planetProperties({id:'test/world',kind:'rocky',massEarth:1,radiusEarth:1,equilibriumK:288});
for(const surface of ['oceanic','temperate','frozen','volcanic']){
 const q={...base,surface,liquidWaterFraction:surface==='oceanic'?.9:surface==='temperate'?.5:0,iceFraction:surface==='frozen'?.8:0};
 const sample=worldSampler(q),again=worldSampler(q);let water=0;const biomes=new Set();
 for(let i=0;i<2048;i++){const y=1-2*(i+.5)/2048,a=i*2.39996323,r=Math.sqrt(1-y*y),x=r*Math.cos(a),z=r*Math.sin(a);const s=sample(x,y,z);assert.deepEqual(s,again(x,y,z));assert.ok(Number.isFinite(s.height)&&Math.abs(s.height)<=.035);biomes.add(s.biome);if(s.biome==='water')water++;}
 if(q.liquidWaterFraction)assert.ok(Math.abs(water/2048-q.liquidWaterFraction)<.02);
 if(surface==='frozen')assert.ok(biomes.has('ice'));
 if(surface==='volcanic')assert.ok(biomes.has('lava'));
 const g=worldSurface(1,q);assert.equal(g.getAttribute('position').count,g.getAttribute('color').count);g.dispose();
}
console.log('World surfaces passed');
