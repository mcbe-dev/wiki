import { system, world } from '@minecraft/server';
import { rows, stage } from './cases.js';
import { layInSource } from './nest.js';

const wait = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));
const log = (event, data) => console.warn('AW roe ' + JSON.stringify({ event, stage, ...data }));
const running = new Map();
let busy = false;

world.afterEvents.dataDrivenEntityTrigger.subscribe(({ entity, eventId }) => {
  if (eventId !== 'roe:laid') return;
  const s = running.get(entity.id);
  if (s) s.trigger = system.currentTick - s.start;
});

function sample(s) {
  const blocks = [0, 1, 2, 3].map(n => {
    const b = s.d.getBlock({ x: s.x, y: s.y + n, z: s.z });
    return [b.typeId.slice(10), b.permutation.getAllStates(), b.isWaterlogged];
  });
  const a = s.mob.location;
  const neighbor = s.d.getBlock({ x: s.x - 1, y: s.y + s.depth + 1, z: s.z }).typeId.slice(10);
  return { tick: system.currentTick - s.start, blocks, neighbor,
    pos: [a.x - s.x, a.y - s.y, a.z - s.z].map(n => +n.toFixed(2)),
    done: s.mob.getProperty('roe:done'), wet: s.mob.isInWater };
}

function basin(d, x, y, z, row) {
  const [name, depth, , , , , options = {}] = row;
  const set = (dx, dy, dz, id) => d.getBlock({ x: x + dx, y: y + dy, z: z + dz }).setType('minecraft:' + id);
  set(0, -1, 0, 'dark_prismarine');
  for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    set(dx, 0, dz, dx || dz ? 'dark_prismarine' : options.floor ?? 'sand');
    if (dx || dz) for (let n = 1; n <= depth; n++) set(dx, n, dz, 'quartz_block');
  }
  for (let n = 1; n <= depth; n++) set(0, n, 0, options.top ?? 'water');
  if (options.wide) for (let n = 1; n <= depth; n++) set(-1, n, 0, 'water');
  return { x, y, z, d, name, depth, options };
}

async function run(p) {
  const d = p.dimension;
  const x = Math.floor(p.location.x), y = Math.floor(p.location.y) + 7, z = Math.floor(p.location.z);
  for (let dx = -9; dx <= 9; dx++) for (let dz = -9; dz <= 9; dz++) for (let n = -1; n <= 5; n++) {
    if (!d.getBlock({ x: x + dx, y: y + n, z: z + dz })?.isAir) throw Error('Need empty sky above the player');
  }
  const cells = rows.map((row, i) => basin(d, x + (i % 3 - 1) * 7, y, z + (1 - Math.floor(i / 3)) * 7, row));
  await wait(12);
  for (const s of cells) if (d.getBlock(s).typeId !== 'minecraft:' + (s.options.floor ?? 'sand')) {
    throw Error('Unstable floor');
  }
  const at = [x + 0.5, y + 20, z - 8].join(' ');
  p.runCommand('camera @s set minecraft:free pos ' + at + ' rot 68 0');
  log('start', { mobGriefing: world.gameRules.mobGriefing });
  for (const s of cells) {
    const { inside, wide } = s.options;
    s.mob = d.spawnEntity('roe:skipper', { x: s.x + (inside ? 0.5 : -0.5),
      y: y + (inside || wide ? 1 : s.depth + 1), z: s.z + 0.5 });
  }
  if (!['basic', 'match'].includes(stage)) await wait(8);
  for (const s of cells) {
    s.start = system.currentTick;
    s.before = sample(s);
    running.set(s.mob.id, s);
    if (!s.options.idle) s.mob.triggerEvent('roe:' + s.name);
  }
  for (let i = 0; i < 240; i++) {
    await wait(1);
    for (const s of cells) {
      if (stage === 'guard' && i === 11) {
        const target = { x: s.x + (s.options.distant ? 3 : 0), y: y + 1, z: s.z };
        s.result = layInSource(s.mob, target);
      }
      if (s.first) continue;
      const row = sample(s);
      if (row.done || row.blocks.some(([id], n) => id !== s.before.blocks[n][0])) s.first = row;
    }
  }
  for (const s of cells) {
    const { name, before, first = null, trigger = null } = s;
    log('row', { name, before, first, trigger, after: sample(s), result: s.result });
    s.mob.remove();
  }
  log('done', { count: cells.length });
}

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'roe:test' || p?.typeId !== 'minecraft:player' || busy || message !== 'start') return;
  busy = true;
  run(p).catch(e => log('failure', { error: String(e), at: e.stack }))
    .finally(() => { running.clear(); busy = false; });
});
