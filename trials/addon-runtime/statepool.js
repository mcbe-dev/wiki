import { system, world } from '@minecraft/server';

const cfg = /*CONFIG*/{};
const pause = () => new Promise(done => system.runTimeout(() => done(undefined), 1));
const log = row => console.warn('[statepool] ' + JSON.stringify(row));
const point = (x, y, z) => ({ x, y, z });
const sites = [[16384, 8192], [-16384, -8192], [8192, -16384], [-8192, 16384]];
const directions = ['north', 'east', 'south', 'west'];

function count(d, id, sites) {
  const values = [0, 0, 0, 0];
  const faces = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
  let air = 0, other = 0;
  const orient = id === 'facing' || id === 'straight';
  const name = orient ? 'aw:compass' : 'aw:petal';
  for (const p of sites) {
    const block = d.getBlock(p);
    if (block.typeId === 'minecraft:air') { air++; continue; }
    if (block.typeId !== name) { other++; continue; }
    const states = block.permutation.getAllStates();
    const value = states['aw:extra_count'];
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0 || value > 3) throw Error('unknown state');
    values[value]++;
    if (orient) {
      const index = directions.indexOf(String(states['minecraft:cardinal_direction']));
      if (index < 0) throw Error('missing direction');
      faces[value][index]++;
    }
  }
  return { values, air, other, ...(orient ? { faces } : {}) };
}

async function area(d, from, to, fn) {
  const mgr = world.tickingAreaManager;
  const key = 'aw:statepool';
  if (mgr.hasTickingArea(key)) throw Error('area is already in use');
  try {
    await mgr.createTickingArea(key, { dimension: d, from, to });
    await pause();
    await fn();
  } finally {
    if (mgr.hasTickingArea(key)) mgr.removeTickingArea(key);
  }
  await pause();
}

async function natural(d) {
  for (const [run, [x, z]] of sites.entries()) {
    await area(d, point(x, 286, z), point(x + 127, 286, z + 127), async () => {
      for (const [i, id] of cfg.ids.entries()) {
        const at = Array.from({ length: 64 }, (_, n) => point(x + (n % 8) * 16 + 2 + i % 8, 286,
          z + (n >> 3) * 16 + 6 + 4 * Math.floor(i / 8)));
        log({ method: 'natural', run, id, ...count(d, id, at) });
      }
    });
  }
}

async function forced(d, rounds) {
  await area(d, point(0, 230, 0), point(71, 230, 71), async () => {
    for (const [i, id] of cfg.ids.entries()) {
      const at = Array.from({ length: 256 }, (_, n) =>
        point((i % 4) * 18 + n % 16, 230, Math.floor(i / 4) * 18 + (n >> 4)));
      for (let run = 0; run < rounds; run++) {
        let placed = 0, errors = 0, reason;
        for (const [n, pos] of at.entries()) {
          d.getBlock(pos).setType('minecraft:air');
          try { if (d.placeFeature('aw:pool_' + id, pos)) placed++; }
          catch (e) { errors++; reason ??= String(e).split('\n')[0].slice(0, 160); }
          if (n % 64 === 63) await pause();
        }
        log({ method: 'forced', run, id, placed, errors, reason, ...count(d, id, at) });
        if (errors) break;
      }
    }
  });
}

let busy = false;
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (busy || e.id !== 'aw:statepool' || !['all', 'small'].includes(e.message)) return;
  if (e.sourceType !== 'Server' && e.sourceEntity?.typeId !== 'minecraft:player') return;
  busy = true;
  try {
    const d = world.getDimension('overworld');
    log({ start: e.message, before: world.tickingAreaManager.chunkCount });
    if (e.message === 'all') await natural(d);
    await forced(d, e.message === 'all' ? 8 : 1);
    log({ poolDone: true, after: world.tickingAreaManager.chunkCount });
  } catch (err) { log({ failure: String(err), stack: err.stack }); }
  finally { busy = false; }
});
