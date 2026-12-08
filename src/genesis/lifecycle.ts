import {neutralTraits,type Traits} from './traits.ts';
import type { State } from './types.ts';
import { projectReserve } from './modules.ts';

export const maintenanceInterval = 100;
export const maintenanceCost = 12;
const wearPerInterval = 2;
const repairAmount = 20;
const repairThreshold = 80;

export function serviceStructure(integrity: number, state: State, traits: Traits = neutralTraits) {
 const worn = Math.max(0, integrity - (wearPerInterval - traits.durability / 4));
 const availableCredits = state.credits - Math.max(4, projectReserve(state).credits);
 const cost = maintenanceCost + traits.durability * 2;
 const repair = worn <= repairThreshold &&
  state.location === 'station' && !state.danger && availableCredits >= cost;
 return repair
  ? { integrity: Math.min(100, worn + repairAmount), cost }
  : { integrity: worn, cost: 0 };
}
