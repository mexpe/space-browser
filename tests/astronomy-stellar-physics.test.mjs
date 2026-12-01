import assert from 'node:assert/strict';
import {stellarPhysics} from '../src/astronomy/stellar-physics.ts';
import {stellarProperties} from '../src/astronomy/stellar-properties.ts';
import {Catalog} from '../src/astronomy/catalog.ts';
import {generateSystem} from '../src/astronomy/galaxy.ts';
for(let i=0;i<128;i++){
 const {system,star,physics:p}=generateSystem(new Catalog(1477),0,i);
 assert.deepEqual(p,stellarPhysics(system.id));
 assert.equal(star.radiusMetres,BigInt(Math.round(p.radiusMetres)));
 assert.equal(stellarProperties(system.id).temperature,p.temperature);
 assert.ok(p.massKg>0&&p.lifetimeGyr>0&&p.habitableOuterAU>p.habitableInnerAU);
 assert.ok(Math.abs(p.luminositySolar-p.radiusSolar**2*(p.temperature/5772)**4)<1e-8);
}
