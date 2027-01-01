import { BlockPermutation, ItemTypes, Player, system, world } from '@minecraft/server';

const log = (...a) => console.warn('[potpath] ' + JSON.stringify([system.currentTick, ...a]));
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(undefined), n));
const pt = (x, y, z) => ({ x, y, z });
const round = n => +n.toFixed(4);
const xyz = ({ x, y, z }) => [x, y, z].map(round);
const id = key => 'aw:potpath_' + key;
const kinds = { pot: 'flower_pot', brew: 'brewing_stand', vat: 'cauldron', bin: 'hopper',
  cake: 'cake', rock: 'gold_block', flat: 'smooth_stone_slab', wall: 'bookshelf' };
const core = ['pot', 'brew', 'vat', 'bin'];
const names = ['source', 'named', 'legacy', 'one', 'full', 'old', 'wide', 'zero'];
const actors = new Map();
const positions = [];
let busy = false, ready = false, group = 0;
const range = 105;

function clear(d) {
  for (const row of actors.values()) if (row.entity.isValid) row.entity.remove();
  actors.clear();
  for (const { x, y, z } of positions) d.getBlock(pt(x, y, z)).setType(y === 63 ? 'minecraft:smooth_stone' : 'minecraft:air');
  positions.length = 0;
}
function put(d, x, y, z, block, states = {}) {
  const at = pt(Math.floor(x), y, Math.floor(z));
  positions.push(at);
  const b = d.getBlock(at);
  b.setPermutation(BlockPermutation.resolve('minecraft:' + block, states));
  return b;
}
function prepare(p) {
  clear(p.dimension);
  world.gameRules.doMobSpawning = false;
  world.gameRules.sendCommandFeedback = false;
  for (const c of ['gamemode creative', 'difficulty normal', 'time set noon', 'gamerule dodaylightcycle false',
    'weather clear', 'gamerule doweathercycle false', 'hud @s hide all', 'fill -24 63 -13 24 63 22 smooth_stone'])
    p.runCommand(c);
  p.teleport(pt(0.5, 64, 17.5));
  p.runCommand('camera @s set minecraft:free pos 0.5 76 15 facing 0.5 64 3');
  const items = ItemTypes.getAll().map(it => it.id);
  for (const [key, name] of Object.entries(kinds)) {
    const b = BlockPermutation.resolve('minecraft:' + name);
    log('type', key, b.type.id, b.getAllStates(), b.getItemStack()?.typeId ?? null, items.filter(n => n.endsWith(name)));
  }
  ready = true;
  log('ready');
}
world.afterEvents.dataDrivenEntityTrigger.subscribe(e => {
  if (e.eventId !== 'tp:sit_in_pot') return;
  const r = actors.get(e.entity.id);
  if (r) r.reach.push([system.currentTick - r.tick, xyz(e.entity.location)]);
});

async function trial(p, key, form, methods, start = 6, ticks = range, board = false) {
  const d = p.dimension;
  clear(d);
  await wait(3);
  const rows = [];
  for (const [i, method] of methods.entries()) {
    const x = (i - (methods.length - 1) / 2) * (board ? 3 : 4) + (board && methods.length % 2 === 0 ? 0 : 0.5);
    const kind = Array.isArray(key) ? key[i] : key;
    const floor = form === 'floor';
    const under = ['marker', 'anchor', 'step', 'shift'].includes(method);
    const nearby = ['near', 'base', 'tight', 'proud'].includes(method);
    if (under || nearby) put(d, x, 63, nearby ? 1.5 : 0.5, 'gold_block');
    const variants = {
      pot: { update_bit: true }, brew: { brewing_stand_slot_a_bit: true },
      vat: { fill_level: 6 }, bin: { facing_direction: 2, toggle_bit: true }, cake: { bite_counter: 2 }
    };
    put(d, x, floor ? 63 : 64, 0.5, kinds[kind], form === 'states' ? variants[kind] : {});
    const name = under || nearby || ['source', 'named', 'legacy', 'list'].includes(method) ? method : method + '_' + kind;
    rows.push({ x, name, kind, i, floor });
  }
  if (form === 'blocked') {
    for (let x = -24; x <= 24; x++) for (let y = 64; y <= 66; y++) put(d, x, y, 3, 'stone');
  }
  await wait(4);
  log('group', ++group, key, form, start, ticks, methods);
  for (const r of rows) {
    const b = d.getBlock(pt(r.x, r.floor ? 63 : 64, 0.5));
    log('block', group, r.i, xyz(b.location), b.typeId, b.permutation.getAllStates(), b.permutation.getItemStack()?.typeId ?? null);
    const actor = d.spawnEntity(id(r.name), pt(r.x, 64, 0.5 + start));
    actor.setRotation({ x: 0, y: 180 });
    const row = { ...r, entity: actor, tick: system.currentTick, reach: [], path: [xyz(actor.location)],
      closest: start, peakY: 64, xDrift: 0, firstMove: null };
    actors.set(actor.id, row);
  }
  for (let t = 1; t <= ticks; t++) {
    await wait(1);
    for (const r of actors.values()) {
      const at = r.entity.location;
      const dist = Math.hypot(at.x - r.x, at.z - 0.5);
      if (!r.firstMove && Math.abs(at.z - start - 0.5) > 0.05) r.firstMove = t;
      r.closest = Math.min(r.closest, dist);
      r.xDrift = Math.max(r.xDrift, Math.abs(at.x - r.x));
      r.peakY = Math.max(r.peakY, at.y);
      if ([10, 20, 40, 80, ticks].includes(t)) r.path.push(xyz(at));
    }
  }
  for (const r of actors.values()) {
    const variant = r.entity.getComponent('minecraft:variant')?.value;
    log('lane', group, r.i, r.name, r.firstMove, r.reach, variant, round(r.closest),
      round(r.peakY), round(r.xDrift), r.path);
    if (board) {
      const color = r.reach.length ? 'lime_concrete' : r.firstMove ? 'yellow_concrete' : 'red_concrete';
      put(d, r.x, 63, 8.5, color);
    }
  }
  if (!board) clear(d);
}

system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:potpath' || busy || !(e.sourceEntity instanceof Player)) return;
  const op = e.message, p = e.sourceEntity;
  busy = true;
  try {
    if (op === 'start') { prepare(p); return; }
    if (op === 'flush') {
      for (let i = 0; i < 48; i++) log('padding', '-'.repeat(138));
      return;
    }
    if (op === 'clear') {
      clear(p.dimension);
      p.runCommand('camera @s clear');
      p.runCommand('hud @s reset');
      ready = false;
      return;
    }
    if (!ready) return;
    if (op === 'run') {
      for (const key of Object.keys(kinds)) await trial(p, key, 'surface', names);
    } else if (op === 'bridge' || op === 'states') {
      const all = ['oldtag', 'first', 'before', 'after', 'modern', 'object', 'plainitem', 'short'];
      for (const key of [...core, 'cake', 'rock']) await trial(p, key, op, all);
    } else if (op === 'tagged') {
      await trial(p, [...core, 'cake'], 'display', Array(5).fill('modern'), 6, range, true);
    } else if (op === 'probe') {
      const all = ['tile', 'namespace', 'tagged', 'numeric', 'isblock', 'exact', 'using', 'self'];
      for (const key of [...core, 'cake', 'rock']) await trial(p, key, 'probe', all);
    } else if (op === 'near') {
      for (const key of core) {
        await trial(p, key, 'near', names, 1, 65);
        await trial(p, key, 'floor', names);
      }
    } else if (op === 'clean') {
      for (const k of core) await trial(p, k, 'clean', ['source', 'one', 'oldtag', 'first', 'before', 'object', 'list']);
      for (const k of core) await trial(p, k, 'center', ['first', 'tiny', 'half', 'feet', 'push', 'pull'], 6, 150);
      await trial(p, 'pot', 'blocked', ['first', 'list', 'one'], 6, 140);
      await trial(p, 'pot', 'near', ['source', 'one', 'list', 'first', 'tiny', 'half', 'feet'], 1, 65);
      await trial(p, 'pot', 'floor', ['source', 'one', 'list', 'first', 'tiny', 'half', 'feet']);
    } else if (op === 'names' || op === 'porch' || op === 'middle') {
      const method = op === 'names' ? 'first' : op === 'porch' ? 'base' : 'marker';
      await trial(p, [...core, 'cake'], 'display', Array(5).fill(method), 6, range, true);
    } else if (op === 'route') {
      for (const k of [...core, 'cake']) await trial(p, k, 'route',
        ['marker', 'anchor', 'step', 'shift', 'near', 'base', 'tight', 'proud']);
      await trial(p, 'rock', 'near', names, 1, 65);
      await trial(p, 'rock', 'blocked', ['one', 'full', 'wide', 'zero']);
      await trial(p, 'pot', 'blocked', ['marker', 'near', 'base', 'tight']);
      await trial(p, 'pot', 'long', ['source', 'one', 'full', 'marker', 'near'], 6, 410);
    } else if (op === 'mark') {
      for (const key of [...core, 'cake']) await trial(p, key, 'below', ['marker', 'anchor']);
    } else if (op === 'board') {
      await trial(p, [...core, 'rock'], 'display', Array(5).fill('one'), 6, range, true);
    } else return;
    log('done', group);
  } catch (err) {
    log('failed', op, String(err).split('\n')[0]);
    clear(p.dimension);
  } finally { busy = false; }
});
