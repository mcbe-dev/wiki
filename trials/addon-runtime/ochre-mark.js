// Only for a new disposable world. Touch one region. Leave the second region unvisited.
import { system, world } from '@minecraft/server';

const cfg = /*CONFIG*/{};
const log = r => console.warn('[ochrestamp] ' + JSON.stringify(r));
const name = 'aw:ochre_marks';
let busy = false;
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (busy || e.id !== 'aw:ochrestamp' || e.message !== (cfg.write ? 'place' : 'read')) return;
  if (e.sourceType !== 'Server' && e.sourceEntity?.typeId !== 'minecraft:player') return;
  const d = world.getDimension('overworld'), mgr = world.tickingAreaManager;
  if (mgr.hasTickingArea(name)) return;
  busy = true;
  try {
    await mgr.createTickingArea(name, { dimension: d, from: { x: -384, y: 0, z: -384 }, to: { x: -321, y: 0, z: -321 } });
    await system.waitTicks(6);
    const checks = [];
    for (let z = -383; z < -320; z += 16) {
      for (let x = -383; x < -320; x += 16) {
        // Off the 4-block sampling grid so the markers do not change top queries.
        const loc = { x, y: 180, z };
        const b = d.getBlock(loc);
        if (!b || (cfg.write && !b.isAir)) throw Error('Unusable mark position');
        checks.push(b);
      }
    }
    if (cfg.write) for (const b of checks) b.setType('minecraft:emerald_block');
    await system.waitTicks(8);
    for (const b of checks) log({ ...b.location, type: b.typeId, biome: d.getBiome({ ...b.location, y: 74 }).id });
    log({ placed: cfg.write, emerald: checks.filter(b => b.typeId === 'minecraft:emerald_block').length, done: true });
  } catch (err) { log({ failure: String(err), done: true }); }
  finally { if (mgr.hasTickingArea(name)) mgr.removeTickingArea(name); busy = false; }
});
