import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createWalkableIndex,generatePopulation} from '../src/population.ts';
const data=JSON.parse(readFileSync(new URL('../public/data/jordaan.json',import.meta.url))),index=createWalkableIndex(data);
for(const count of [0,1000,5000,10000,25000,50000]){
 const p=generatePopulation(index,count,1477);assert.equal(p.count,count);assert.equal(new Set(p.ids).size,count);
 for(let i=0;i<count;i++){const [x,y,z]=p.positions.subarray(i*3,i*3+3),level=index.elevation(x,z);assert.notEqual(level,null);assert.ok(Math.abs(y-level-.035)<1e-6);assert.equal(p.ids[i],i);assert.equal(p.states[i],0);}
}
const a=generatePopulation(index,5000,42),b=generatePopulation(index,5000,42);assert.deepEqual(a,b);assert.notDeepEqual(a.positions,generatePopulation(index,5000,43).positions);assert.equal(generatePopulation(index,20,42).count,20);
const polygon=(kind,ring,bridge=false)=>({properties:{kind,bridge},geometry:{type:'Polygon',coordinates:[ring]}});
const square=(a,b)=>[[a,a],[b,a],[b,b],[a,b],[a,a]];
const fixture=createWalkableIndex({metadata:{extent:20},features:[polygon('road',square(-10,10)),polygon('water',square(-5,5)),polygon('road',square(-2,2),true),polygon('building',square(-1,1))]});
assert.equal(fixture.elevation(0,0),null);assert.equal(fixture.elevation(4,4),null);assert.equal(fixture.elevation(1.5,1.5),.15);assert.equal(fixture.elevation(8,8),.08);
console.log('PASS: all population presets, IDs, valid positions, determinism, regeneration, building/water exclusion and bridge exception');
