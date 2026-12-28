import { BlockPermutation, system, world } from '@minecraft/server';

const cfg = /*CONFIG*/{};
const log = x => console.warn('[pushlab] ' + JSON.stringify(x));
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(undefined), n));
const round = n => +n.toFixed(4);
const vector = v => [v.x, v.y, v.z].map(round);
const point = (x, y, z) => ({ x, y, z });
const id = i => 'aw:push_case_' + i;
let busy = false;
function removeActors(d) {
  for (const e of d.getEntities({ location: point(0, 64, 0), maxDistance: 55, families: ['aw_push_test'] })) e.remove();
}
async function schema(d) {
  for (const [i, [v, key]] of cfg.matrix.entries()) {
    const info = { i, v, key };
    try {
      const e = d.spawnEntity(id(i), point(0.5, 65, 0.5));
      log({ ...info, spawned: e.isValid });
      e.remove();
    } catch (err) { log({ ...info, spawned: false, error: err.name }); }
    if (i % 9 === 8) await wait(1);
  }
}
function capture({ actor, start, sender }) {
  if (!actor.isValid) return { gone: true };
  const a = actor.location;
  const delta = [a.x - start.x, a.y - start.y, a.z - start.z].map(round);
  const out = { delta, speed: vector(actor.getVelocity()) };
  if (sender?.isValid) out.sender = vector(sender.location);
  return out;
}

async function run(d, test, reverse) {
  const piston = ['head', 'stone', 'stand', 'slime', 'honey'].includes(test);
  const above = ['stand', 'slime', 'honey'].includes(test);
  removeActors(d);
  d.runCommand('fill -4 64 -26 10 68 26 air');
  d.runCommand('fill -4 63 -26 10 63 26 white_glazed_terracotta');
  const entries = [];
  for (const [i, [v, key]] of cfg.matrix.entries()) {
    const z = (i - 8) * (reverse ? -3 : 3);
    const at = (x, y = 64) => d.getBlock(point(x, y, z));
    if (piston) {
      at(0).setPermutation(BlockPermutation.resolve('minecraft:piston', { facing_direction: 4 }));
      if (test !== 'head') at(1).setType('minecraft:' + ({ slime: 'slime', honey: 'honey_block' }[test] ?? 'stone'));
    }
    if (test === 'water') {
      for (let x = -1; x < 10; x++) {
        for (const side of [-1, 1]) d.getBlock(point(x, 64, z + side)).setType('minecraft:stone');
      }
      at(-1).setType('minecraft:stone');
      at(0).setType('minecraft:flowing_water');
    }
    const start = point(test === 'stone' || test === 'water' ? 2.5 : 1.5, above ? 65 : 64, z + 0.5);
    entries.push({ i, v, key, start, z, at, actor: undefined, sender: undefined, path: [] });
  }
  await wait(test === 'water' ? 65 : 5);
  for (const e of entries) e.actor = d.spawnEntity(id(e.i), e.start);
  if (test !== 'water') await wait(5);
  for (const e of entries) {
    e.path = [capture(e)];
    if (piston) e.at(-1).setType('minecraft:redstone_block');
    if (typeof test === 'number' || ['overlap', 'close', 'edge', 'apart'].includes(test)) {
      const gap = typeof test === 'number' ? test : { overlap: 0.36, close: 0.18, edge: 0.59, apart: 0.66 }[test];
      e.sender = d.spawnEntity('aw:push_pusher', point(1.5 - gap, 64, e.z + 0.5));
    }
    if (test === 'impulse') e.actor.applyImpulse(point(0.25, 0, 0));
  }
  const began = system.currentTick;
  const ticks = [0];
  for (const n of [1, 2, 3, 4, 6, 12]) {
    await wait(Math.max(1, n - (system.currentTick - began)));
    ticks.push(system.currentTick - began);
    for (const e of entries) e.path.push(capture(e));
  }
  for (const { i, v, key, at, path } of entries) {
    const line = [0, 1, 2].map(x => at(x).typeId.split(':')[1]);
    if (piston && (line[1] !== 'piston_arm_collision' || at(1, 63).typeId !== 'minecraft:white_glazed_terracotta')) {
      throw Error('piston control ' + test + ' ' + reverse + ' ' + i + ' ' + line + ' ' + at(1, 63).typeId);
    }
    if (test === 'water' && line[2] !== 'water') throw Error('dry lane ' + i);
    log({ test, reverse, i, v, key, line, ticks, path });
  }
  if (piston) {
    for (const e of entries) e.at(-1).setType('minecraft:air');
    await wait(10);
  }
  removeActors(d);
}

system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (busy || e.id !== 'aw:push' || !['schema', 'all'].includes(e.message)) return;
  const server = e.sourceType === 'Server';
  const p = e.sourceEntity;
  if (!server && p?.typeId !== 'minecraft:player') return;
  if ((e.message === 'schema') !== (cfg.name === 'pushschema')) return;
  const d = world.getDimension('overworld');
  let area = false;
  busy = true;
  try {
    if (server) {
      area = !!d.runCommand('tickingarea add circle 0 64 0 3 aw_push true').successCount;
      if (!area) throw Error('test area');
    } else p.teleport(point(-3.5, 65, 0.5));
    await wait(40);
    if (e.message === 'schema') await schema(d);
    else {
      const tests = cfg.name === 'pushrange'
        ? [0.36, 0.599, 0.6, 0.601, 0.66, 0.799, 0.8, 0.801, 0.9]
        : cfg.name === 'pushforce'
        ? ['overlap', 'close', 'edge', 'apart']
        : ['head', 'stone', 'stand', 'slime', 'honey', 'overlap', 'impulse', 'water'];
      for (const reverse of [false, true]) for (const test of tests) await run(d, test, reverse);
    }
    log({ pushDone: e.message });
  } catch (err) {
    log({ failure: String(err), stack: err.stack });
  } finally {
    if (area) d.runCommand('tickingarea remove aw_push');
    busy = false;
  }
});
