import {hold,nextIndustry,projectReserve} from './modules.ts';
import type {State} from './types.ts';

export const goods=['cargo','materials','parts'] as const;
export type Good=typeof goods[number];
const reserveKey={cargo:'ore',materials:'materials',parts:'parts'} as const;

export function stockForSale(state:State,good:Good){
 const reserve=projectReserve(state)[reserveKey[good]];
 const workingStock=good==='parts'?0:2;
 return Math.max(0,state[good]-Math.max(workingStock,reserve));
}

export function demandFor(state:State,good:Good){
 const project=nextIndustry(state)==='shipyard'&&state.parts<5;
 const budget=state.credits-(good==='parts'&&project?16:Math.max(16,projectReserve(state).credits));
 if(good==='cargo'){
  const quantity=state.industry.refinery&&state.materials<40
   ?Math.max(0,Math.min(4-state.cargo,hold(state)-state.cargo)):0;
  return {quantity,budget};
 }
 if(good==='materials')return {quantity:state.industry.factory?Math.max(0,Math.min(4-state.materials,40-state.materials)):0,budget};
 return {quantity:project?Math.min(2,5-state.parts):0,budget};
}

const prices={cargo:[4,5],materials:[12,14],parts:[30,36]} as const;

export function askFor(state:State,good:Good){
 const [floor,ceiling]=prices[good];
 return stockForSale(state,good)>=5?floor:ceiling;
}

export function bidFor(state:State,good:Good){
 const [floor,ceiling]=prices[good];
 return state[good]===0||good==='parts'?ceiling:floor;
}

export function offerTerms(seller:State,buyer:State,good:Good,price:number=askFor(seller,good)){
 const demand=demandFor(buyer,good);
 const quantity=Math.min(stockForSale(seller,good),demand.quantity,Math.floor(demand.budget/price));
 return price<=bidFor(buyer,good)&&quantity>0?{good,quantity,price}:null;
}
