import { BiomeTypes, system, world } from '@minecraft/server';

const log = row => console.warn('[ochre] ' + JSON.stringify(row));
const p = (x, y, z) => ({ x, y, z });
const id = 'aw:ochre_meadow';
const cfg = /*CONFIG*/{};
const areas = [[-384, -384], [-768, 0]];
let busy = false;

async function survey(d, mgr, x, z) {
  const name = 'aw:ochre_survey';
  if (mgr.hasTickingArea(name)) throw Error('Survey area in use');
  const biomes = [], surfaces = [];
  const index = (arr, s) => {
    if (!arr.includes(s)) arr.push(s);
    return arr.indexOf(s);
  };
  try {
    await mgr.createTickingArea(name, { dimension: d, from: p(x, 0, z), to: p(x + 63, 0, z + 63) });
    await system.waitTicks(3);
    for (let dz = 0; dz < 64; dz += 4) {
      const cells = [];
      for (let dx = 0; dx < 64; dx += 4) {
        const loc = p(x + dx, 74, z + dz);
        const top = d.getTopmostBlock({ x: loc.x, z: loc.z });
        const below = top.below();
        cells.push([index(biomes, d.getBiome(loc).id), index(biomes, d.getBiome(top.location).id),
          top.y, index(surfaces, top.typeId), index(surfaces, below.typeId)]);
      }
      log({ x, z, dz, cells });
      if (dz % 16 === 12) await system.waitTicks(1);
    }
    log({ x, z, biomes, surfaces });
  } finally { if (mgr.hasTickingArea(name)) mgr.removeTickingArea(name); }
}

system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (busy || e.id !== 'aw:ochre' || e.message !== 'run') return;
  if (e.sourceType !== 'Server' && e.sourceEntity?.typeId !== 'minecraft:player') return;
  busy = true;
  try {
    const d = world.getDimension('overworld'), mgr = world.tickingAreaManager;
    log({ variant: cfg.variant, before: mgr.chunkCount, custom: BiomeTypes.get(id)?.id ?? null,
      listed: BiomeTypes.getAll().some(b => b.id === id), count: BiomeTypes.getAll().length });
    for (const [x, z] of areas) await survey(d, mgr, x, z);
    log({ variant: cfg.variant, after: mgr.chunkCount, done: true });
  } catch (err) { log({ failure: String(err), stack: err.stack, done: true }); }
  finally { busy = false; }
});
