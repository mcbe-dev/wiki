import { system, world } from '@minecraft/server';

const cfg = /*CONFIG*/{};
const log = r => console.warn('[rockbench] ' + JSON.stringify(r));
const pause = () => new Promise(done => system.runTimeout(() => done(undefined), 1));
const pos = (x, y, z) => ({ x, y, z });
const below = ['air', 'stone', 'diorite', 'gravel', 'grass_block', 'cobblestone', 'mossy_cobblestone', 'andesite', 'sand',
  'granite', 'polished_andesite', 'polished_granite', 'polished_diorite', 'smooth_stone', 'deepslate'];
const sides = { none: [0, 0, 0], east: [1, 0, 0], north: [0, 0, -1], top: [0, 1, 0] };
const layouts = [
  ...below.map(floor => [floor, 'none']),
  ...['air', 'diorite', 'grass_block', 'cobblestone'].flatMap(floor =>
    ['east', 'north', 'top'].map(side => [floor, side]))
];

async function run() {
  const d = world.getDimension('overworld');
  const mgr = world.tickingAreaManager, key = 'aw:outcrop-support';
  if (mgr.hasTickingArea(key)) throw Error('Name already taken');
  log({ before: mgr.chunkCount });
  try {
    await mgr.createTickingArea(key, { dimension: d, from: pos(0, 228, 0), to: pos(63, 231, 4 * layouts.length - 1) });
    await pause();
    for (const [n, [floor, side]] of layouts.entries()) {
      const [dx, dy, dz] = sides[side];
      const row = Array.from({ length: 16 }, (_, j) => pos(2 + 4 * j, 230, 2 + 4 * n));
      for (const { x, y, z } of row) {
        for (const [i, j, k] of [[0, 0, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]) {
          d.getBlock(pos(x + i, y + j, z + k)).setType('minecraft:air');
        }
        d.getBlock(pos(x, y - 2, z)).setType('minecraft:barrier');
        d.getBlock(pos(x, y - 1, z)).setType('minecraft:' + floor);
        if (side !== 'none') d.getBlock(pos(x + dx, y + dy, z + dz)).setType('minecraft:stone');
      }
      await pause();
      for (const id of cfg.ids) {
        let placed = 0, seen = 0;
        for (const p of row) {
          const b = d.getBlock(p);
          if (b.below().typeId !== 'minecraft:' + floor || !b.isAir) throw Error('Fixture changed');
          if (d.placeFeature('aw:' + id, p)) placed++;
          if (b.typeId === 'minecraft:gold_block') seen++;
          else if (!b.isAir) throw Error('Unexpected result');
          b.setType('minecraft:air');
        }
        log({ id, floor, side, placed, seen });
      }
      await pause();
    }
  } finally {
    if (mgr.hasTickingArea(key)) mgr.removeTickingArea(key);
  }
  log({ rockBenchDone: true, after: mgr.chunkCount });
}

let busy = false;
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (busy || e.id !== 'aw:rockbench' || e.message !== 'all') return;
  if (e.sourceType !== 'Server' && e.sourceEntity?.typeId !== 'minecraft:player') return;
  busy = true;
  try { await run(); }
  catch (e) { log({ error: String(e), stack: e.stack }); }
  finally { busy = false; }
});
