import { Worker } from 'node:worker_threads';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
import { defaultSystemId, GenesisSpace } from '../src/genesis/space.ts';
import { systemLimit, systemRoutes } from '../src/genesis/universe.ts';
import { scenarios } from './genesis-scenario-resources.mjs';

class SystemWorker {
  constructor(data) {
    this.worker = new Worker(new URL('./genesis-system-worker.mjs', import.meta.url), {
      workerData: data,
      execArgv: ['--disable-warning=ExperimentalWarning'],
    });
    this.failure = null;
    this.pending = null;
    this.worker.on('error', error => this.fail(error));
    this.worker.on('exit', code => this.fail(new Error('Genesis system worker exited (' + code + ')')));
    this.worker.on('message', message => {
      const pending = this.pending;
      this.pending = null;
      if (message.error) this.fail(new Error(message.error));
      if (this.failure) pending?.reject(this.failure);
      else pending?.resolve(message.value);
    });
  }

  fail(error) {
    this.failure ??= error;
    this.pending?.reject(this.failure);
    this.pending = null;
  }

  request(data) {
    if (this.failure) return Promise.reject(this.failure);
    if (this.pending) return Promise.reject(new Error('Previous worker request is still in flight'));
    return new Promise((resolve, reject) => {
      this.pending = { resolve, reject };
      try {
        this.worker.postMessage(data);
      } catch (error) {
        this.fail(error);
      }
    });
  }

  close() {
    return this.worker.terminate();
  }
}

export class DistributedGenesisUniverse {
  constructor({ id = defaultSystemId, profile = 'abundant', options = {}, populationLimit = 16 } = {}) {
    if (Object.hasOwn(options, 'depositYield')) throw new TypeError('Use a named resource profile for worker execution');
    if (!Object.hasOwn(scenarios, profile)) throw new RangeError('Unknown Genesis resource profile');
    if (!Number.isSafeInteger(populationLimit) || populationLimit < (options.initialFounders??1) || populationLimit > 256)
      throw new RangeError('Invalid distributed population limit');
    this.settings = { profile, options, populationLimit };
    this.systems = new Map();
    this.expeditions = new Map();
    this.routes = new Map();
    this.tick = 0;
    this.launches = 0;
    this.arrivals = 0;
    this.advancing = false;
    this.failure = null;
    this.addSystem(id, 0, null, null);
  }

  addSystem(id, founded, origin, parent, cargo) {
    const count=cargo?1:(this.settings.options.initialFounders??1);
    this.systems.set(id, {
      founded, origin, parent, count, peakCount: count, births: 0, deaths: 0, outposts: 0, canLaunch: false,
      endpoint: new SystemWorker({ ...this.settings, id, cargo }),
    });
  }

  availableDestination(origin) {
    let routes = this.routes.get(origin);
    if (!routes) {
      routes = systemRoutes(origin).filter(route => {
        const space = new GenesisSpace(route.id);
        return space.count >= 2 && space.site(0).ore > 0;
      });
      this.routes.set(origin, routes);
    }
    return routes.find(route => !this.systems.has(route.id) && !this.expeditions.has(route.id));
  }

  async advance(cycles) {
    if (!Number.isSafeInteger(cycles) || !Number.isSafeInteger(this.tick+cycles) || cycles < 0) throw new RangeError('Invalid number of Genesis cycles');
    if (this.failure) throw this.failure;
    if (this.advancing) throw new Error('A Genesis advancement is already in flight');
    this.advancing = true;
    try {
      const end = this.tick + cycles;
      while (this.tick < end) {
        // Cross-system interactions happen only at an arrival or the next launch window.
        const untilLaunch = (20 - this.tick % 12) % 12 || 12;
        const nextArrival = Math.min(...[...this.expeditions.values()].map(expedition => expedition.arrives));
        const barrier = Math.min(end, this.tick + untilLaunch, nextArrival);
        const elapsed = barrier - this.tick;
        await Promise.all([...this.systems.values()].filter(system => system.count > 0).map(async system => {
          Object.assign(system, await system.endpoint.request({ kind: 'advance', cycles: elapsed }));
        }));
        this.tick = barrier;

        for (const [id, flight] of this.expeditions) {
          if (flight.arrives !== this.tick) continue;
          this.expeditions.delete(id);
          this.addSystem(id, this.tick, flight.origin, flight.parent, flight.cargo);
          this.arrivals++;
        }
        if (this.tick % 12 !== 8) continue;
        for (const [origin, system] of this.systems) {
          if (this.systems.size + this.expeditions.size >= systemLimit) break;
          if (!system.canLaunch || [...this.expeditions.values()].some(flight => flight.origin === origin)) continue;
          const destination = this.availableDestination(origin);
          if (!destination) continue;
          const cargo = await system.endpoint.request({ kind: 'launch', serial: this.launches + 1 });
          this.expeditions.set(destination.id, {
            ...destination, origin, parent: cargo.parent, started: this.tick,
            arrives: this.tick + 120 + Math.ceil(destination.distanceLY), cargo,
          });
          this.launches++;
        }
      }
    } catch (error) {
      this.failure=error;
      throw error;
    } finally {
      this.advancing = false;
    }
  }

  snapshot() {
    if (this.failure) throw this.failure;
    const systems = [...this.systems].map(([id, { endpoint, canLaunch, ...summary }]) => ({ id, ...summary }));
    return {
      tick: this.tick, count: systems.reduce((total, system) => total + system.count, 0),
      launches: this.launches, arrivals: this.arrivals,
      expeditions: [...this.expeditions.values()].map(({ cargo, ...flight }) => flight),
      systems,
    };
  }

  populationSnapshot(id) {
    const system = this.systems.get(id);
    if (!system) throw new RangeError('No population at ' + id);
    return system.endpoint.request({ kind: 'snapshot' });
  }

  async close() {
    await Promise.all([...this.systems.values()].map(system => system.endpoint.close()));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const ticks = Number(process.argv[2] ?? 50000);
  const profile = process.argv[3] ?? 'abundant';
  const populationLimit=Number(process.argv[4] ?? 16);
  const initialFounders=Number(process.argv[5] ?? 1);
  if (!Number.isSafeInteger(ticks) || ticks < 1 ||
      !Number.isSafeInteger(initialFounders) || initialFounders < 1 || initialFounders > populationLimit ||
      !Number.isSafeInteger(populationLimit) || populationLimit < 1 || populationLimit > 256) {
    throw new RangeError('Expected positive cycles and a population limit between 1 and 256');
  }
  const universe = new DistributedGenesisUniverse({ profile, populationLimit, options:{initialFounders} });
  const start = performance.now();
  try {
    await universe.advance(ticks);
    console.log(JSON.stringify({profile,populationLimit,initialFounders,elapsedMs:Math.round(performance.now()-start),...universe.snapshot()}));
  } finally {
    await universe.close();
  }
}
