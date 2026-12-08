import assert from 'node:assert/strict';
import { DistributedGenesisUniverse } from './genesis-distributed.mjs';
import { scenarios } from './genesis-scenario-resources.mjs';
import { GenesisSpace } from '../src/genesis/space.ts';
import { GenesisUniverse } from '../src/genesis/universe.ts';

const world = new GenesisSpace();
const options = { mutationSeed: 17 };
const sequential = new GenesisUniverse(world, { ...options, depositYield: scenarios.abundant });
const distributed = new DistributedGenesisUniverse({ options });
const target = 34000;

try {
  for (let tick = 0; tick < target; tick++) sequential.step();
  await distributed.advance(7921);
  await distributed.advance(target - 7921);
  const control = sequential.snapshot();
  assert.ok(control.systems.length > 1, 'The parity check should include a founded colony');
  assert.deepEqual(distributed.snapshot(), control);
  for (const { id } of control.systems) {
    const local = sequential.populationAt(id).snapshot();
    const remote = await distributed.populationSnapshot(id);
    // Wall-clock planning measurements are deliberately excluded from determinism checks.
    for (const snapshot of [local, remote]) {
      for (const individual of snapshot.individuals) delete individual.planningMs;
    }
    assert.deepEqual(remote, local);
  }
  console.log('Genesis worker parity passed at', target, 'cycles across', control.systems.length, 'systems');
} finally {
  await distributed.close();
}
