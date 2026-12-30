import { ItemStack, Player, system, world } from '@minecraft/server';

const apple = 'aw:morsel_apple';
const pos = { x: -1.3, y: 64, z: -1.7 };
const pad = { x: -2, y: 63, z: -2 };
const log = (...parts) => console.warn('[morsel] ' + JSON.stringify([system.currentTick, ...parts]));
const slot = p => p.getComponent('minecraft:inventory').container;
const food = p => p.getComponent('minecraft:player.hunger');
const compact = s => s ? [s.typeId, s.amount] : null;
const kinds = {
  last: [apple, 1], stack: [apple, 3], held: [apple, 2], release: [apple, 1], swap: [apple, 2],
  cancel: [apple, 1], creative: [apple, 1], plain: ['aw:morsel_plain', 1],
  bowl: ['aw:morsel_bowl', 1], bowls: ['aw:morsel_bowl', 2],
  full: ['aw:morsel_limited', 1], hungry: ['aw:morsel_limited', 1],
  vanilla: ['minecraft:apple', 1], old: ['aw:morsel_legacy', 1], base: ['aw:morsel_baseline', 1],
  port: ['aw:morsel_port', 1], key: ['aw:morsel_key', 1], event: ['aw:morsel_event', 1]
};
let current, group = 0, ready = false;

function snapshot(p) {
  const inv = slot(p), nonempty = [];
  for (let i = 0; i < inv.size; i++) {
    const s = inv.getItem(i);
    if (s) nonempty.push([i, ...compact(s)]);
  }
  return [p.selectedSlotIndex, nonempty, food(p)?.currentValue,
    p.dimension.getBlock(pad)?.typeId, p.hasTag('aw_morsel_old')];
}
function note(label, e) {
  const p = e.source, g = current;
  if (!g || !(p instanceof Player) || p.id !== g.p.id) return;
  const stack = compact(e.itemStack);
  g.counts[label] = (g.counts[label] ?? 0) + 1;
  log('evt', g.id, label, stack, e.useDuration ?? null, ...snapshot(p));
  if (label === 'start' && g.op === 'swap' && !g.swapped) {
    g.swapped = true;
    system.runTimeout(() => {
      if (current !== g || !p.isValid) return;
      p.selectedSlotIndex = 1;
      log('switch', g.id, ...snapshot(p));
    }, 5);
  }
  if (label === 'consume' || label === 'complete') {
    system.runTimeout(() => {
      if (current === g && p.isValid) log('later', g.id, label, stack, ...snapshot(p));
    }, 1);
  }
}
function mark(e, via) {
  const p = e.source, g = current;
  if (!g || !(p instanceof Player) || p.id !== g.p.id) return;
  const id = e.itemStack?.typeId;
  if (via === 'component' ? id !== apple : id !== 'aw:morsel_plain') return;
  const { x, y, z } = p.location;
  if (Math.floor(x) !== pad.x || Math.floor(y) - 1 !== pad.y || Math.floor(z) !== pad.z ||
      p.dimension.id !== 'minecraft:overworld' || p.dimension.getBlock(pad)?.typeId !== 'minecraft:smooth_stone') {
    log('skip', g.id, via, ...snapshot(p));
    return;
  }
  const result = p.runCommand('setblock ~ ~-1 ~ diamond_block');
  log('mark', g.id, via, [x, y, z], result.successCount, ...snapshot(p));
}
system.beforeEvents.startup.subscribe(({ itemComponentRegistry }) => {
  itemComponentRegistry.registerCustomComponent('aw:morsel_finish', {
    onUse(e) { note('customUse', e); },
    onCompleteUse(e) { note('customComplete', e); },
    onConsume(e) { note('consume', e); mark(e, 'component'); }
  });
});
world.beforeEvents.itemUse.subscribe(e => {
  if (!current || e.source.id !== current.p.id) return;
  if (current.op === 'cancel') e.cancel = true;
  note(e.cancel ? 'canceled' : 'beforeUse', e);
});
world.afterEvents.itemUse.subscribe(e => note('use', e));
world.afterEvents.itemStartUse.subscribe(e => note('start', e));
world.afterEvents.itemReleaseUse.subscribe(e => note('release', e));
world.afterEvents.itemStopUse.subscribe(e => note('stop', e));
world.afterEvents.itemCompleteUse.subscribe(e => { note('complete', e); mark(e, 'global'); });

function prepare(p) {
  world.gameRules.sendCommandFeedback = false;
  world.gameRules.doMobSpawning = false;
  for (const cmd of ['time set noon', 'gamerule dodaylightcycle false', 'weather clear',
    'gamerule doweathercycle false', 'gamerule naturalregeneration false', 'difficulty easy',
    'fill -15 63 -15 15 63 14 gray_concrete', 'fill -13 64 6 13 73 6 black_concrete',
    'camera @s clear', 'hud @s reset']) p.runCommand(cmd);
  p.teleport(pos, { rotation: { x: 0, y: 0 } });
  ready = true;
  log('ready');
}
function begin(p, op) {
  const [id, count] = kinds[op];
  p.runCommand('camera @s clear');
  p.runCommand('hud @s reset');
  p.runCommand('gamemode ' + (op === 'creative' ? 'creative' : 'survival'));
  p.teleport(pos, { rotation: { x: 0, y: 0 } });
  p.dimension.getBlock(pad).setType('minecraft:smooth_stone');
  p.removeTag('aw_morsel_old');
  p.selectedSlotIndex = 0;
  const inv = slot(p);
  inv.clearAll();
  inv.setItem(0, new ItemStack(id, count));
  if (op === 'swap') inv.setItem(1, new ItemStack('minecraft:stick', 1));
  food(p).setCurrentValue(op === 'hungry' || op === 'vanilla' ? 12 : 20);
  const g = { op, p, id: ++group, counts: {}, swapped: false };
  current = g;
  log('begin', g.id, op, ...snapshot(p));
  system.runTimeout(() => { if (current === g) finish(g); }, 700);
}
function finish(g) {
  current = undefined;
  const p = g.p;
  if (!p.isValid) return;
  const state = snapshot(p);
  log('done', g.id, g.op, g.counts, ...state);
  const n = name => g.counts[name] ?? 0;
  p.onScreenDisplay.setActionBar('§f' + g.op + '   §bConsume ' + n('consume') +
    '   §aComplete ' + n('complete') + '   §6Stop ' + n('stop'));
}
system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:morsel' || !(e.sourceEntity instanceof Player) || world.getAllPlayers().length !== 1) return;
  const op = e.message, p = e.sourceEntity;
  if (op === 'flush') {
    for (let i = 0; i < 48; i++) log('padding', '-'.repeat(136));
    return;
  }
  if (op === 'clear') {
    current = undefined;
    ready = false;
    p.runCommand('camera @s clear');
    p.runCommand('hud @s reset');
    return;
  }
  if (op === 'stop' && current) { finish(current); return; }
  if (current) return;
  try {
    if (op === 'start') { prepare(p); return; }
    if (ready && Object.prototype.hasOwnProperty.call(kinds, op)) begin(p, op);
  } catch (err) {
    current = undefined;
    log('failed', op, String(err).split('\n')[0]);
  }
});
