import assert from 'node:assert/strict';
import {Catalog} from '../src/astronomy/catalog.ts';
import {position,ZERO,LIGHT_YEAR,AU,absolute} from '../src/astronomy/coordinates.ts';
function fixture(reverse=false,seed=1477){
 const c=new Catalog(seed);
 const g=c.add('galaxy',c.root.id,'0',position([1000000n*LIGHT_YEAR,0n,0n]),50000n*LIGHT_YEAR);
 const r=c.add('region',g.id,'0',ZERO,100n*LIGHT_YEAR);
 const s=c.add('system',r.id,'0',ZERO,100n*AU);
 for(const key of reverse?['b','a']:['a','b'])c.add('planet',s.id,key,position([AU,0n,0n]),6000000n);
 return {c,g,r,s};
}
const {c,g,s}=fixture();
const other=fixture(true);
assert.deepEqual(c.children(s.id),other.c.children(other.s.id));
assert.notEqual(g.id,fixture(false,42).g.id);
const p=c.children(s.id)[0];
assert.equal(absolute(c.frame(p.id)).metres[0],1000000n*LIGHT_YEAR+AU);
assert.throws(()=>c.add('moon',g.id,'bad',ZERO,1n),/Invalid astronomical parent/);
assert.throws(()=>c.add('planet',s.id,'a',ZERO,1n),/Duplicate/);
assert.throws(()=>c.get('missing'),/Unknown/);
assert.throws(()=>c.add('planet',s.id,'bad/key',ZERO,1n),RangeError);
assert.ok(Object.isFrozen(p.origin.metres));
console.log('Astronomical catalog tests passed');
