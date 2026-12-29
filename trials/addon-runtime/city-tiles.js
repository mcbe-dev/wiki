import { StructureRotation, StructureSaveMode, system, world } from '@minecraft/server';
import { planCity } from './city-plan.js';

const rotations = [StructureRotation.None, StructureRotation.Rotate90,
  StructureRotation.Rotate180, StructureRotation.Rotate270];
const pause = () => new Promise(resolve => system.runTimeout(() => resolve(undefined), 1));

// Call on an isolated copy. Placement can overwrite existing builds, including with air.
export async function transferCity(action, dimension, city, at, turn = 0, hooks = {}) {
  const capture = action === 'save';
  if (!capture && action !== 'place' || capture && turn !== 0) throw Error('Save unrotated or place');
  const { min, max } = dimension.heightRange;
  if (at.y < min || at.y + city.size.y > max) throw Error('City outside dimension height');
  const tiles = planCity(city, at, turn);
  const sm = world.structureManager;
  const areas = world.tickingAreaManager;
  const area = city.namespace + ':transfer';
  const packs = new Set(sm.getPackStructureIds());
  const saved = new Set(sm.getWorldStructureIds());
  if (areas.hasTickingArea(area)) throw Error('Area in use');
  for (const { id, size } of tiles) {
    if (saved.has(id) || capture && packs.has(id)) throw Error('Name in use ' + id);
    if (capture) continue;
    if (!packs.has(id)) throw Error('Missing tile ' + id);
    const actual = sm.get(id)?.size;
    if (!actual || ['x', 'y', 'z'].some(axis => actual[axis] !== size[axis])) throw Error('Wrong size ' + id);
  }
  for (const tile of tiles) {
    const { id, from, to } = tile;
    if (areas.hasTickingArea(area)) throw Error('Area in use');
    const loading = areas.createTickingArea(area, { dimension, from, to });
    let timer;
    try {
      await Promise.race([loading, new Promise((_, reject) => {
        timer = system.runTimeout(() => reject(Error('Loading timed out at ' + id)), 200);
      })]);
      if (!dimension.isChunkLoaded(from) || !dimension.isChunkLoaded(to)) throw Error('Unloaded tile ' + id);
      await hooks.before?.(tile);
      if (capture) {
        sm.createFromWorld(id, dimension, from, to,
          { includeBlocks: true, includeEntities: false, saveMode: StructureSaveMode.World });
      } else {
        sm.place(id, dimension, from, { rotation: rotations[turn], includeBlocks: true, includeEntities: false });
      }
      await pause();
      await hooks.after?.(tile);
    } finally {
      if (timer !== undefined) system.clearRun(timer);
      if (areas.hasTickingArea(area)) areas.removeTickingArea(area);
    }
    // Keep removal and the next creation in separate ticks, including with no BDS players.
    await pause();
  }
  return tiles.length;
}
