import { EntityDamageCause, EquipmentSlot, ItemStack, Player, system, world } from '@minecraft/server';
import { sampleHit } from './fortitude-hit.js';

const now = () => system.currentTick;
const log = (...a) => console.warn('[fortitude] ' + JSON.stringify([now(), ...a]));
const wait = ticks => new Promise(resolve => system.runTimeout(() => resolve(undefined), ticks));
const pt = (x, y, z) => ({ x, y, z });
const hp = t => t?.isValid ? t.getComponent('minecraft:health')?.currentValue ?? null : null;
const actor = k => 'aw:fortitude_' + k;
const gear = [[EquipmentSlot.Chest, 'chestplate'], [EquipmentSlot.Head, 'helmet'],
  [EquipmentSlot.Legs, 'leggings'], [EquipmentSlot.Feet, 'boots']];
const uuid = t => { try { return t.id; } catch { return null; } };
const profiles = ['bare', 'low', 'iron', 'diamond', 'resist', 'absorb', 'both', 'cut',
  'half', 'immune', 'fifth', 'armorres'];
// Candidate integer pairs chosen after the broad sweep. Outcomes come from the die events.
const probes = {
  bare: [19, 20], low: [7, 8], iron: [21, 22], diamond: [35, 36], resist: [33, 34],
  absorb: [23, 24], both: [39, 40], cut: [22, 23], half: [39, 40],
  immune: [40, 256], fifth: [40, 256], armorres: [35, 36]
};
const verified = new Set();
const causes = ['none', 'entityAttack', 'magic', 'fall', 'override'];
const watching = new Map(), targets = [], records = [];
let ready = false, busy = false, total = 0, active, serial = 0;

function clear() {
  watching.clear();
  for (const t of targets) if (t.isValid) t.remove();
  targets.length = 0;
}
function prepare(p) {
  clear();
  world.gameRules.sendCommandFeedback = false;
  world.gameRules.doMobSpawning = false;
  for (const c of ['gamemode creative', 'difficulty normal', 'time set noon', 'gamerule dodaylightcycle false',
    'weather clear', 'gamerule doweathercycle false', 'gamerule domobloot false', 'gamerule doentitydrops false',
    'fill -16 63 -14 16 63 18 smooth_stone', 'fill -14 64 -5 14 73 -5 gray_concrete',
    'camera @s clear', 'hud @s reset']) p.runCommand(c);
  p.teleport(pt(0.5, 64, 13.5), { rotation: { x: 5, y: 180 } });
  ready = true;
  log('ready');
}
function spawn(p, kind, at) {
  const t = p.dimension.spawnEntity(actor(['cut', 'half', 'immune'].includes(kind) ? kind : 'target'), at);
  targets.push(t);
  return t;
}
function setup(t, kind) {
  const h = t.getComponent('minecraft:health');
  if (kind === 'low') h.setCurrentValue(8);
  if (['iron', 'diamond', 'armorres'].includes(kind)) {
    const eq = t.getComponent('minecraft:equippable');
    const slots = kind === 'diamond' ? gear : gear.slice(0, 1);
    const checks = [];
    for (const [slot, type] of slots) {
      const name = 'minecraft:' + (kind === 'diamond' ? 'diamond_' : 'iron_') + type;
      const location = 'slot.armor.' + slot.toLowerCase();
      const ok = eq ? eq.setEquipment(slot, new ItemStack(name)) :
        t.runCommand('replaceitem entity @s ' + location + ' 0 ' + name).successCount > 0;
      if (!ok) throw Error('Unable to equip ' + name);
      if (!verified.has(kind)) {
        const found = t.runCommand('testfor @s[hasitem={item=' + name + ',location=' + location + '}]');
        checks.push([name, location, found.successCount]);
      }
    }
    if (!verified.has(kind)) {
      log('gear', kind, checks);
      verified.add(kind);
    }
  }
  if (['resist', 'both', 'armorres', 'fifth'].includes(kind))
    t.addEffect('resistance', 1000, { amplifier: kind === 'fifth' ? 4 : 1, showParticles: false });
  if (kind === 'absorb' || kind === 'both')
    t.addEffect('absorption', 1000, { amplifier: 0, showParticles: false });
}
function state(t) {
  if (!t?.isValid) return null;
  const h = t.getComponent('minecraft:health'), eq = t.getComponent('minecraft:equippable');
  const armor = [];
  for (const [slot] of gear) {
    const piece = eq?.getEquipment(slot);
    if (piece) armor.push([piece.typeId, piece.getComponent('minecraft:durability')?.damage ?? null]);
  }
  return [h?.currentValue, h?.effectiveMax, eq ? armor : null,
    t.getEffect('resistance')?.amplifier ?? null, t.getEffect('absorption')?.amplifier ?? null];
}
function observe(t, label, ...fields) {
  const r = watching.get(uuid(t));
  if (r) r.events.push([now() - r.start, label, active === r, ...fields]);
}
world.beforeEvents.entityHurt.subscribe(e =>
  observe(e.hurtEntity, 'before', e.damage, hp(e.hurtEntity), e.damageSource.cause, e.cancel));
world.afterEvents.entityHurt.subscribe(e =>
  observe(e.hurtEntity, 'after', e.damage, hp(e.hurtEntity), e.damageSource.cause));
world.afterEvents.entityHealthChanged.subscribe(e =>
  observe(e.entity, 'hp', e.oldValue, e.newValue));
world.afterEvents.entityDie.subscribe(e =>
  observe(e.deadEntity, 'die', e.damageSource.cause));

// A second subscriber, installed before any temporary sampleHit listener.
world.beforeEvents.entityHurt.subscribe(e => {
  const r = watching.get(uuid(e.hurtEntity));
  if (!r?.prior) return;
  const original = e.damage, wasCanceled = e.cancel;
  if (r.prior === 'rewrite') e.damage = 2;
  else if (r.prior === 'cancel') e.cancel = true;
  observe(e.hurtEntity, 'prior', r.prior, original, e.damage, e.cancel, hp(e.hurtEntity), wasCanceled);
});

function hit(r, step) {
  const [input, cancel] = step, t = r.t;
  active = r;
  try {
    const cause = EntityDamageCause[r.cause];
    const result = cancel ? sampleHit(t, input, cause) : t.applyDamage(input, { cause });
    r.hits.push([now() - r.start, input, cancel, result, state(t)]);
  } finally { active = undefined; }
}

async function runGroup(p, name, plans) {
  const group = ++serial;
  log('begin', group, name, plans.length);
  // Batch together only plans with identical second-hit offsets.
  const bins = new Map();
  for (const plan of plans) {
    if (!bins.has(plan.gap)) bins.set(plan.gap, []);
    bins.get(plan.gap).push(plan);
  }
  for (const [gap, all] of bins) for (let start = 0; start < all.length; start += 12) {
    clear();
    const batch = all.slice(start, start + 12).map((a, i) => ({
      ...a, t: spawn(p, a.kind, pt((i % 6) * 2 - 4.5, 64, 0.5 + 3 * Math.floor(i / 6))),
      id: ++total, start: 0, initial: null, hits: [], events: []
    }));
    await wait(2);
    for (const r of batch) setup(r.t, r.kind);
    await wait(3);
    for (const r of batch) {
      r.start = now();
      r.initial = state(r.t);
      watching.set(r.t.id, r);
      hit(r, r.first);
    }
    if (gap) await wait(gap);
    for (const r of batch) if (r.second) hit(r, r.second);
    for (let step = 1; step < 8 && batch.some(r => r.chain && hp(r.t) > 0); step++) {
      await wait(10);
      for (const r of batch) if (r.chain && hp(r.t) > 0) hit(r, r.first);
    }
    await wait(4);
    for (const r of batch) {
      const row = [group, r.id, r.kind, r.cause, r.initial, r.hits, r.events, state(r.t)];
      log('row', ...row);
      records.push(row);
    }
    clear();
  }
  log('done', group, name, plans.length);
}

function plan(kind, cause, n, cancel = false, gap = 0, second) {
  return { kind, cause, first: [n, cancel], gap, second };
}
function cases(op, args) {
  const [cause = 'none', kind = 'all', ...values] = args;
  if (!causes.includes(cause) || (kind !== 'all' && !profiles.includes(kind))) return [];
  const selected = kind === 'all' ? profiles : [kind];
  const out = [], list = values.map(Number);
  if (list.length > 18 || list.some(x => !Number.isFinite(x) || x <= 0 || x > 256)) return [];
  for (const k of selected) {
    if (op === 'repeat') out.push({ ...plan(k, cause, 10), chain: true });
    if (op === 'edges') {
      for (let repeat = 0; repeat < 3; repeat++) {
        for (const n of probes[k]) out.push(plan(k, cause, n));
      }
    }
    if (op === 'prior' && k === 'bare') {
      for (const prior of ['rewrite', 'cancel']) {
        for (const sample of [false, true]) out.push({ ...plan(k, cause, 10, sample), prior });
      }
    }
    if (op === 'survey') {
      out.push(plan(k, cause, 10), plan(k, cause, 10, true, 1, [10, false]));
    }
    if (op === 'single' || op === 'sample') {
      for (const n of list) out.push(plan(k, cause, n, op === 'sample'));
    }
    if (op === 'pair') {
      for (const n of list) out.push(plan(k, cause, n, true, 0, [10, false]));
    }
    if (op === 'delay') {
      for (const gap of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 19, 20, 21]) {
        for (const n of [2, 5, 8]) out.push(plan(k, cause, 5, false, gap, [n, false]));
        for (const n of [5, 8]) out.push(plan(k, cause, 5, false, gap, [n, true]));
      }
    }
  }
  return out.length > 260 ? [] : out;
}

function board(p, kinds) {
  const titles = { bare: 'Base', low: 'Start HP 8', iron: 'Iron chest', diamond: 'Diamond set',
    resist: 'Resistance II', absorb: 'Absorption I', both: 'Res II + Abs I', cut: 'Sensor -3',
    half: 'Sensor x0.5', armorres: 'Iron + Res II' };
  if (kinds.length !== 3 || kinds.some(k => !Object.hasOwn(titles, k))) return;
  clear();
  p.runCommand('hud @s hide all');
  p.runCommand('camera @s set minecraft:free pos 0.5 66 9.5 facing 0.5 65.75 0.5');
  const displayed = [];
  for (const [i, kind] of kinds.entries()) {
    const matching = records.filter(r => r[2] === kind && r[3] === 'none' && r[5].length === 1 &&
      !r[6].some(e => e[1] === 'prior'));
    const ratio = matching.find(r => r[5][0][2] && r[5][0][1] === 10)?.[5][0][3]?.estimate;
    const actual = matching.filter(r => !r[5][0][2]);
    const live = Math.max(...actual.filter(r => r[7]?.[0] > 0).map(r => r[5][0][1]));
    const down = Math.min(...actual.filter(r => r[6].some(e => e[1] === 'die')).map(r => r[5][0][1]));
    if (![ratio, live, down].every(Number.isFinite) || down !== live + 1) continue;
    const t = spawn(p, 'bare', pt(0.5 + (i - 1) * 5, 64, 0.5));
    t.setRotation({ x: 0, y: 0 });
    t.nameTag = '§f' + titles[kind] + '\n§bEst.  ' + (+ratio.toFixed(2)) +
      '\n§aLives  ' + live + '\n§6Dies  ' + down;
    displayed.push([kind, ratio, live, down]);
  }
  log('board', displayed);
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:fortitude' || !(e.sourceEntity instanceof Player) || world.getAllPlayers().length !== 1) return;
  const p = e.sourceEntity, [op, ...args] = e.message.split(' ');
  if (op === 'flush') {
    for (let i = 0; i < 48; i++) log('padding', '-'.repeat(136));
    return;
  }
  if (busy) return;
  if (op === 'clear') {
    clear();
    ready = false;
    p.runCommand('camera @s clear');
    p.runCommand('hud @s reset');
    return;
  }
  if (op === 'start') { prepare(p); return; }
  if (!ready) return;
  if (op === 'board') { board(p, args); return; }
  const plans = cases(op, args);
  if (!plans.length) return;
  busy = true;
  runGroup(p, e.message, plans).catch(err => {
    log('failed', e.message, String(err).split('\n')[0]);
    clear();
  }).finally(() => { busy = false; });
});
