import { GenesisUniverse } from '../src/genesis/universe.ts';
import { GenesisSpace } from '../src/genesis/space.ts';
import { Population } from '../src/genesis/population.ts';

import { scenarios } from './genesis-scenario-resources.mjs';

const args = process.argv.slice(2);
const colonizationEnabled = args.includes('--colonization');
const constructionEnabled = colonizationEnabled || args.includes('--construction');
const spatial = constructionEnabled || args.includes('--space');
const cultureEnabled = args.includes('--culture');
const economyEnabled = cultureEnabled || args.includes('--economy');
const organizationsEnabled = economyEnabled || args.includes('--organizations');
const cooperationEnabled = organizationsEnabled || args.includes('--cooperation');
const societyEnabled = cooperationEnabled || args.includes('--society');
const strategyEnabled = args.includes('--strategy');
const cognitionEnabled = args.includes('--cognition');
const lifecycleEnabled = args.includes('--lifecycle');
const mutationEnabled = args.includes('--mutation');
const inheritanceEnabled = mutationEnabled || args.includes('--inheritance');
const mutationSeed = Number(args.find(arg => arg.startsWith('--seed='))?.slice(7) ?? 1);
const validFlags = new Set(['--lifecycle', '--inheritance', '--mutation', '--cognition', '--strategy', '--society', '--cooperation', '--organizations', '--economy', '--culture', '--space', '--construction', '--colonization']);
const horizon = Number(args.find(arg => !arg.startsWith('--')) ?? 10000);
if (!Number.isSafeInteger(horizon) || horizon < 1 ||
    !Number.isInteger(mutationSeed) || mutationSeed < 0 || mutationSeed > 0xffffffff ||
    args.filter(arg => !arg.startsWith('--')).length > 1 ||
    args.some(arg => arg.startsWith('--') && !validFlags.has(arg) && !/^--seed=\d+$/.test(arg))) {
  console.error('Usage: node scripts/genesis-scenarios.mjs [positive tick limit] [--lifecycle] [--cognition] [--strategy] [--society|--cooperation|--organizations|--economy|--culture] [--inheritance|--mutation] [--seed=integer] [--space|--construction|--colonization]');
  process.exit(1);
}

function runScenario(depositYield, learningEnabled) {
  const space=spatial?new GenesisSpace():undefined;
  const options={constructionEnabled, depositYield, learningEnabled, societyEnabled, cooperationEnabled, socialStages:{organizations:organizationsEnabled,economy:economyEnabled,culture:cultureEnabled}, strategyEnabled, cognitionEnabled, lifecycleEnabled, inheritanceEnabled, mutationEnabled, mutationSeed};
  const universe=space&&colonizationEnabled?new GenesisUniverse(space,options):null;
  const population=universe?.initial??new Population({...options,space});
  const idleTicks = new Map();
  let idleEpisodes = 0;
  let firstBirth = null;
  let secondGeneration = null;
  for (let tick = 1; tick <= horizon; tick++) {
    if(universe)universe.step();else population.step();
    firstBirth ??= population.agents[1]?.born ?? null;
    secondGeneration ??= population.agents.find(agent => agent.generation === 2)?.born ?? null;
    for (const { id, engine, died } of population.agents) {
      if (died !== null) continue;
      const streak = engine.goal === 'Idle' ? (idleTicks.get(id) ?? 0) + 1 : 0;
      idleTicks.set(id, streak);
      if (streak === 100) idleEpisodes++;
    }
  }

  const { individuals, ...summary } = population.snapshot();
  const total = metric => population.agents.reduce((sum, { engine }) => sum + metric(engine), 0);
  const rememberedSites = new Set(population.agents.filter(agent => agent.died === null).flatMap(({ engine }) =>
    engine.state.sites.filter(site => site.ore !== null).map(site => site.id)));
  const untrackedKnownOre = [...population.deposits].reduce((sum, [site, ore]) =>
    sum + (rememberedSites.has(site) ? 0 : ore), 0);
  return {
    ...summary,
    universe:universe?.snapshot()??null,
    untrackedKnownOre,
    firstBirth,
    secondGeneration,
    stations: individuals.filter(agent => agent.died === null && agent.hull === 6).length,
    prolongedIdleEpisodes: idleEpisodes,
    idleAtEnd: individuals.filter(agent => agent.died === null && idleTicks.get(agent.id) >= 100).length,
    totalCredits: total(engine => engine.state.credits),
    planningCalls: total(engine => engine.planningCalls),
    expandedNodes: total(engine => engine.expandedNodes),
    planningMs: Math.round(total(engine => engine.planningMs)),
    strategyRevisions: population.agents.reduce((sum,{engine})=>sum+(engine.strategicPlanning?.revisions??0),0),
    strategyCompleted: population.agents.reduce((sum,{engine})=>sum+(engine.strategicPlanning?.completed??0),0),
    strategyDeferred: population.agents.reduce((sum,{engine})=>sum+(engine.strategicPlanning?.deferred??0),0),
    skillsComposed: total(engine => engine.skills.composed),
    compositionChecks: total(engine => engine.skills.compositionChecks),
    skillsReused: total(engine => engine.skills.reused),
    livingTraits: individuals.filter(agent => agent.died === null).map(agent => agent.traits),
    individuals,
  };
}

for (const [scenario, depositYield] of Object.entries(scenarios)) {
  for (const learningEnabled of [true, false]) {
    const result = runScenario(depositYield, learningEnabled);
    console.log(JSON.stringify({ scenario, learningEnabled, colonizationEnabled, constructionEnabled, societyEnabled, cooperationEnabled, organizationsEnabled, economyEnabled, cultureEnabled, strategyEnabled, cognitionEnabled, lifecycleEnabled, inheritanceEnabled, mutationEnabled, mutationSeed, ...result }));
  }
}
