import assert from 'node:assert/strict';
import {createSector,generateShips,createSpaceSimulation,STEP} from '../src/space.ts';
const sector=createSector();assert.equal(sector.stations.length,5);assert.equal(sector.asteroids.length,100);assert.equal(new Set(sector.stations.map(s=>s.kind)).size,5);
const pop=generateShips(sector,500,1477),initial=pop.positions.slice(),a=createSpaceSimulation(pop,sector,null,1477),b=createSpaceSimulation(generateShips(sector,500,1477),sector,null,1477);
const initialDest=a.destinations.slice();
for(let tick=0;tick<600;tick++){a.tick();b.tick();for(let i=0;i<500;i++){const j=i*3;for(const body of sector.bodies){const dx=a.current[j]-a.previous[j],dy=a.current[j+1]-a.previous[j+1],dz=a.current[j+2]-a.previous[j+2],len=dx*dx+dy*dy+dz*dz,t=len?Math.max(0,Math.min(1,((body.x-a.previous[j])*dx+(body.y-a.previous[j+1])*dy+(body.z-a.previous[j+2])*dz)/len)):0;assert.ok(Math.hypot(a.previous[j]+dx*t-body.x,a.previous[j+1]+dy*t-body.y,a.previous[j+2]+dz*t-body.z)>body.radius+1.99);}}}
assert.ok(a.destinations.some((d,i)=>d!==initialDest[i]));assert.deepEqual(a.current,b.current);for(const axis of [0,1,2])assert.ok(a.current.some((v,i)=>i%3===axis&&Math.abs(v-initial[i])>1));a.reset();assert.deepEqual(a.current,initial);a.paused=true;assert.equal(a.advance(1),0);a.paused=false;a.speed=2;assert.equal(a.advance(STEP),2);
console.log('PASS default counts, shapes, deterministic 3D motion, segment obstacle avoidance, reset/pause/speed');
assert.equal(createSector(2.5,0).stations.length,2);assert.equal(createSector(NaN,0).stations.length,5);
a.speed=NaN;assert.equal(a.speed,1);a.reset();assert.equal(a.advance(NaN),0);assert.ok(a.current.every(Number.isFinite));
assert.deepEqual(createSector(5,10,42),createSector(5,10,42));assert.notDeepEqual(createSector(5,10,42).asteroids,createSector(5,10,43).asteroids);
console.log('PASS invalid input handling and sector seed');
