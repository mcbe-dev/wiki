import { system, world } from '@minecraft/server';

const cfg = /*CONFIG*/{};
const log = row => console.warn('[rockpatch] ' + JSON.stringify(row));
const pause = () => new Promise(done => system.runTimeout(() => done(undefined), 1));
const point = (x, y, z) => ({ x, y, z });
const regions = [[16384, 8192], [-16384, -8192], [8192, -16384], [-8192, 16384]];
const stones = new Set(['minecraft:cobblestone', 'minecraft:mossy_cobblestone']);
const layers = ['gold_block', 'emerald_block', 'diamond_block', 'iron_block'];
const types = [];
const unexpected = new Map();

function readMasks(d, x, z, row) {
  for (const [i, id] of layers.entries()) {
    let bits = 0;
    for (let y = 0; y < (cfg.name === 'rockgrid' ? 4 : 3); y++) {
      const b = d.getBlock(point(x, 280 + 6 * i + y, z));
      if (b.typeId === 'minecraft:' + id) bits += 1 << y;
      else if (!b.isAir) {
        const key = b.typeId;
        if (!unexpected.has(key)) unexpected.set(key, { first: b.location, count: 0 });
        unexpected.get(key).count++;
      }
    }
    row[i] += bits.toString(16);
  }
}

function readSurface(d, x, z, row) {
  let block = d.getTopmostBlock({ x, z });
  if (!block) throw Error('Column unavailable');
  let count = 0, moss = 0;
  while (stones.has(block.typeId) && count < 8) {
    if (block.typeId === 'minecraft:mossy_cobblestone') moss++;
    block = block.below();
    count++;
  }
  if (!types.includes(block.typeId)) types.push(block.typeId);
  row.y.push(block.y);
  row.base.push(types.indexOf(block.typeId));
  row.height += count;
  row.moss += moss;
}

async function survey(d, i) {
  const [x, z] = regions[i];
  const mgr = world.tickingAreaManager;
  const name = 'aw:outcrop';
  const grid = cfg.name === 'rockmap' || cfg.name === 'rockgrid';
  if (mgr.hasTickingArea(name)) throw Error('Name in use');
  try {
    await mgr.createTickingArea(name, { dimension: d, from: point(x, 0, z), to: point(x + 63, 0, z + 63) });
    await pause();
    for (let dz = 0; dz < 64; dz++) {
      const gridRow = ['', '', '', ''];
      const top = { y: [], base: [], height: '', moss: '' };
      for (let dx = 0; dx < 64; dx++) {
        if (grid) readMasks(d, x + dx, z + dz, gridRow);
        else readSurface(d, x + dx, z + dz, top);
      }
      log({ i, dz, ...(grid ? { masks: gridRow } : top) });
      if (dz % 4 === 3) await pause();
    }
  } finally {
    if (mgr.hasTickingArea(name)) mgr.removeTickingArea(name);
  }
  await pause();
}

let busy = false;
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (busy || e.id !== 'aw:rockpatch' || !['all', 'small'].includes(e.message)) return;
  if (e.sourceType !== 'Server' && e.sourceEntity?.typeId !== 'minecraft:player') return;
  busy = true;
  try {
    log({ mode: cfg.name, regions, before: world.tickingAreaManager.chunkCount });
    const dim = world.getDimension('overworld');
    for (let i = 0; i < (e.message === 'all' ? regions.length : 1); i++) await survey(dim, i);
    for (const [i, type] of types.entries()) log({ i, type });
    for (const [other, detail] of unexpected) log({ other, ...detail });
    log({ rockDone: cfg.name, after: world.tickingAreaManager.chunkCount });
  } catch (e) { log({ error: String(e), stack: e.stack }); }
  finally { busy = false; }
});
