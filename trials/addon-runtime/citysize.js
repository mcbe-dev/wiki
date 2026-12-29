import { BlockPermutation, StructureRotation, StructureSaveMode, system, world } from '@minecraft/server';

const log = row => console.warn('[citysize] ' + JSON.stringify(row));
const point = (x, y, z) => ({ x, y, z });
const vec = ({ x, y, z }) => [x, y, z];
const wait = () => new Promise(done => system.run(() => done(undefined)));

async function probe() {
  const d = world.getDimension('overworld');
  const manager = world.structureManager;
  const area = world.tickingAreaManager;
  const from = point(-32, -64, -32);
  await area.createTickingArea('aw:citysize', { dimension: d, from, to: point(33, 319, 33) });
  try {
    log({ chunks: area.chunkCount, max: area.maxChunkCount, height: d.heightRange });
    const cases = [
      [1, 1, 1], [63, 1, 63], [64, 1, 64], [65, 1, 1], [1, 1, 65], [1, 64, 1],
      [1, 65, 1], [1, 383, 1], [1, 384, 1], [1, 385, 1], [64, 16, 64], [201, 4, 301]
    ];
    for (const [i, dims] of cases.entries()) {
      const [x, y, z] = dims;
      const to = point(from.x + x - 1, from.y + y - 1, from.z + z - 1);
      for (const method of ['empty', 'capture', 'reverse', 'command']) {
        const id = 'aw:citysize_' + method + '_' + i;
        const record = { method, dims };
        if (manager.get(id)) throw Error('Use a fresh test world');
        const options = { includeEntities: false, saveMode: StructureSaveMode.Memory };
        try {
          if (method === 'empty') manager.createEmpty(id, point(x, y, z));
          else if (method === 'reverse') manager.createFromWorld(id, d, to, from, options);
          else if (method === 'capture') manager.createFromWorld(id, d, from, to, options);
          else record.count = d.runCommand('structure save ' + id + ' ' + vec(from).join(' ') + ' '
            + vec(to).join(' ') + ' false memory true').successCount;
        } catch (e) {
          record.error = e.name;
          record.detail = e.message.split('\n')[0].slice(0, 130);
        }
        const saved = manager.get(id);
        if (saved) {
          record.size = vec(saved.size);
          manager.delete(saved);
        }
        log(record);
      }
      await wait();
    }
    const pivot = manager.createEmpty('aw:city_pivot', point(3, 1, 5));
    const colors = ['red', 'blue', 'lime', 'black'];
    for (const [j, color] of colors.entries()) {
      pivot.setBlockPermutation(point((j & 1) * 2, 0, (j >> 1) * 4), BlockPermutation.resolve('minecraft:' + color + '_concrete'));
    }
    for (const [i, rotation] of [StructureRotation.None, StructureRotation.Rotate90,
      StructureRotation.Rotate180, StructureRotation.Rotate270].entries()) {
      const y = 96 + i * 2;
      manager.place(pivot, d, point(0, y, 0), { rotation, includeEntities: false });
      await wait();
      const offsets = [];
      for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) {
        const type = d.getBlock(point(x, y, z)).typeId;
        const k = colors.findIndex(color => type === 'minecraft:' + color + '_concrete');
        if (k !== -1) offsets[k] = [x, z];
      }
      log({ rotation, offsets });
    }
    manager.delete(pivot);
  } finally {
    area.removeTickingArea('aw:citysize');
  }
  log({ sizeDone: true, left: area.chunkCount });
}

let busy = false;
system.afterEvents.scriptEventReceive.subscribe(async event => {
  if (event.id !== 'aw:citysize' || event.message !== 'all' || busy) return;
  if (event.sourceType !== 'Server' && event.sourceEntity?.typeId !== 'minecraft:player') return;
  busy = true;
  try { await probe(); }
  catch (err) { log({ failure: String(err), stack: err.stack }); }
  finally { busy = false; }
});
