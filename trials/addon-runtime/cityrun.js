import { BlockPermutation, BlockVolume, ItemStack, system, world } from '@minecraft/server';
import { transferCity } from './city-tiles.js';

const cfg = /*CONFIG*/{};
const city = { namespace: 'awcity', size: { x: 201, y: 4, z: 301 } };
const point = (x, y, z) => ({ x, y, z });
const vec = ({ x, y, z }) => [x, y, z];
const log = row => console.warn('[cityrun] ' + JSON.stringify(row));
const pause = () => new Promise(done => system.runTimeout(() => done(undefined), 1));
const floors = ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray',
  'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black'].map(c => c + '_concrete')
  .concat(['stone', 'andesite', 'granite', 'diorite']);
const corners = ['gold_block', 'iron_block', 'diamond_block', 'emerald_block'];
const index = tile => (tile.x * 5 + tile.z) / 64;
const origin = point(-101, 80, -151);
const targets = [point(-731, 80, -811), point(817, 80, -587), point(737, 80, 697), point(-1151, 80, 785)];

// Use the full city, not tile-local dimensions, as the independent coordinate reference.
function rotated(at, x, z, turn, y = 1) {
  const [u, v] = [[x, z], [300 - z, x], [200 - x, 300 - z], [z, 200 - x]][turn];
  return point(at.x + u, at.y + y, at.z + v);
}

async function prepare(d, tile) {
  const { from, to, size } = tile;
  const i = index(tile);
  const get = (x, z) => d.getBlock(point(from.x + x, from.y + 1, from.z + z));
  d.fillBlocks(new BlockVolume(from, to), 'minecraft:air');
  d.fillBlocks(new BlockVolume(from, point(to.x, from.y, to.z)), 'minecraft:' + floors[i]);
  for (let k = 0; k < 4; k++) get(k & 1 ? size.x - 1 : 0, k & 2 ? size.z - 1 : 0).setType('minecraft:' + corners[k]);
  get(1, 1).setType('minecraft:structure_void');
  const chest = get(2, 3);
  chest.setPermutation(BlockPermutation.resolve('minecraft:chest', { 'minecraft:cardinal_direction': 'north' }));
  await pause();
  const item = new ItemStack('minecraft:amethyst_shard', i + 1);
  item.nameTag = tile.id;
  chest.getComponent('inventory').container.setItem(0, item);
  await pause();
}

async function run(d, turn) {
  const save = turn === -1;
  const at = save ? origin : targets[turn];
  const areas = world.tickingAreaManager;
  const started = system.currentTick;
  const before = areas.chunkCount;
  let total = 0, bad = 0;
  const count = await transferCity(save ? 'save' : 'place', d, city, at, save ? 0 : turn, {
    async before(tile) {
      if (save) await prepare(d, tile);
      else for (const k of [1, 2]) {
        d.getBlock(rotated(at, tile.x + k, tile.z + 1, turn)).setType('minecraft:lapis_block');
      }
    },
    async after(tile) {
      const { id, from, to, size } = tile;
      const i = index(tile);
      const rec = { turn, i, id, from: vec(from), to: vec(to), chunks: areas.chunkCount - before };
      const loc = (x, z, y = 1) => rotated(at, tile.x + x, tile.z + z, save ? 0 : turn, y);
      const get = (x, z) => d.getBlock(loc(x, z));
      const box = get(2, 3);
      const item = box.getComponent('inventory')?.container?.getItem(0);
      rec.chest = [box.permutation.getState('minecraft:cardinal_direction'), item?.amount, item?.nameTag];
      rec.controls = [get(1, 1).typeId, get(2, 1).typeId];
      rec.corners = corners.map((name, k) =>
        get(k & 1 ? size.x - 1 : 0, k & 2 ? size.z - 1 : 0).typeId === 'minecraft:' + name);
      if (save) {
        const structure = world.structureManager.get(id);
        rec.size = vec(structure.size);
        rec.saved = [1, 2].map(x => structure.getBlockPermutation(point(x, 1, 1))?.type.id ?? null);
      }
      let mismatch = 0;
      for (let x = 0; x < size.x; x++) {
        for (let z = 0; z < size.z; z++) {
          if (d.getBlock(loc(x, z, 0)).typeId !== 'minecraft:' + floors[i]) mismatch++;
        }
        if (x % 16 === 15) await pause();
      }
      rec.floor = [size.x * size.z, mismatch];
      total += rec.floor[0];
      bad += mismatch;
      log(rec);
    }
  });
  log({ turn, count, total, bad, before, after: areas.chunkCount, ticks: system.currentTick - started });
}

let busy = false;
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (busy || e.id !== 'aw:city' || e.message !== (cfg.name === 'citysource' ? 'save' : 'place')) return;
  if (e.sourceType !== 'Server' && e.sourceEntity?.typeId !== 'minecraft:player') return;
  busy = true;
  try {
    const d = world.getDimension('overworld');
    const sm = world.structureManager;
    const names = list => list.filter(s => s.startsWith(city.namespace + ':')).length;
    log({ world: names(sm.getWorldStructureIds()), pack: names(sm.getPackStructureIds()) });
    for (const turn of e.message === 'save' ? [-1] : [0, 1, 2, 3]) await run(d, turn);
    log({ cityDone: e.message, world: names(sm.getWorldStructureIds()), pack: names(sm.getPackStructureIds()) });
  } catch (err) { log({ failure: String(err), trace: err.stack }); }
  finally { busy = false; }
});
