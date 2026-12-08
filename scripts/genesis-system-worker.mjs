import { parentPort, workerData } from 'node:worker_threads';
import { GenesisSpace } from '../src/genesis/space.ts';
import { arrive, findBuilder, prepareFounder } from '../src/genesis/universe.ts';
import { scenarios } from './genesis-scenario-resources.mjs';

const options={...workerData.options,depositYield:scenarios[workerData.profile]};
const population=arrive(new GenesisSpace(workerData.id),options,workerData.cargo);
population.limit=workerData.populationLimit;

function summary(){
 return {count:population.count,peakCount:population.peakCount,births:population.births,deaths:population.deaths,
  outposts:population.construction?.built??0,canLaunch:Boolean(findBuilder(population))};
}

parentPort.on('message',({kind,cycles,serial})=>{
 try{
  if(kind==='advance'){
   for(let cycle=0;cycle<cycles&&population.count;cycle++)population.step();
   parentPort.postMessage({value:summary()});
  }else if(kind==='launch'){
   const builder=findBuilder(population);
   if(!builder)throw new Error('No eligible expedition sponsor at the launch barrier');
   parentPort.postMessage({value:prepareFounder(builder,options,serial)});
  }else if(kind==='snapshot'){
   parentPort.postMessage({value:population.snapshot()});
  }else throw new Error('Invalid Genesis worker request');
 }catch(error){
  parentPort.postMessage({error:String(error)});
 }
});
