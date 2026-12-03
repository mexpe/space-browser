import assert from 'node:assert/strict';
import {rockyTerrain} from '../src/astronomy/rocky-terrain.ts';
const a=rockyTerrain(123),b=rockyTerrain(123),c=rockyTerrain(456);
let different=false;
for(let i=0;i<1000;i++){
 const z=2*i/999-1,t=i*2.39996323,r=Math.sqrt(1-z*z),x=r*Math.cos(t),y=r*Math.sin(t);
 const p=a(x,y,z);assert.deepEqual(p,b(x,y,z));assert.ok(Number.isFinite(p.height)&&Math.abs(p.height)<=.035);assert.ok(p.mineral>=0&&p.mineral<=1);
 if(p.height!==c(x,y,z).height)different=true;
}
assert.ok(different);
console.log('Rocky terrain passed');
