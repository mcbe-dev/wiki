import { Player, system, world } from '@minecraft/server';
import { nextTickBatch } from './cadence-queue.js';

const pt = (x, y, z) => ({ x, y, z });
const now = () => system.currentTick;
const log = (...a) => console.warn('[cadence] ' + JSON.stringify([now(), ...a]));
const type = 'aw:cadence_mark';
const target = pt(0, 65, 3);
const here = b => b.x === target.x && b.y === target.y && b.z === target.z;
const watchable = ['lever', 'relay', 'break', 'place', 'throw', 'tap', 'cancel'];
const labels = ['run', 'instant', 'timer', 'interval'];
let live, group = 0, ready = false, depth = 0, busy = false;
const marks = [], history = new Map();

function write(g, ...msg) {
  if (!g || live !== g) return;
  const t = now();
  if (!g.frames.has(t)) g.frames.set(t, []);
  g.frames.get(t).push(msg);
}
function heartbeat(key) { write(live, key); }
system.runInterval(() => heartbeat('A'), 1);

const add = nextTickBatch(system, (key, g, count, tick) => {
  write(g, 'deliver', key, count, tick);
  if (!g.reentered && key === 'lever') {
    g.reentered = true;
    add('follow', g);
  }
});

function sample(kind, ...info) {
  const g = live;
  if (!g || g.ended || g.total >= 220) return;
  const index = ++g.total;
  write(g, 'event', index, kind, depth, ...info);
  const note = name => write(g, name, index);
  Promise.resolve().then(() => note('promise'));
  system.run(() => {
    note('run');
    system.run(() => note('nested'));
    system.runTimeout(() => note('inner0'), 0);
    system.runTimeout(() => note('inner1'), 1);
  });
  for (const delay of [0, 1, 2]) system.runTimeout(() => note('t' + delay), delay);
  for (const delay of [0, 1]) {
    const token = system.runInterval(() => {
      system.clearRun(token);
      note('i' + delay);
    }, delay);
  }
}

function prepare(p) {
  clear();
  world.gameRules.doMobSpawning = false;
  world.gameRules.sendCommandFeedback = false;
  for (const c of ['gamemode creative', 'time set noon', 'gamerule dodaylightcycle false', 'weather clear',
    'gamerule doweathercycle false', 'fill -16 63 -14 16 63 18 smooth_stone',
    'fill -14 64 -5 14 73 -5 gray_concrete', 'camera @s clear', 'hud @s reset']) p.runCommand(c);
  p.teleport(pt(0.5, 64, 0.5), { rotation: { x: 7, y: 0 } });
  ready = true;
  log('ready');
}
function clear() {
  for (const m of marks) if (m.isValid) m.remove();
  marks.length = 0;
}
function setup(p, op) {
  clear();
  for (const c of ['camera @s clear', 'hud @s reset', 'fill -1 64 2 1 67 5 air',
    'replaceitem entity @s slot.weapon.mainhand 0 ' + (op === 'throw' ? 'snowball' : op === 'place' ? 'stone' : 'air')])
    p.runCommand(c);
  p.teleport(pt(0.5, 64, 0.5), { rotation: { x: 7, y: 0 } });
  if (op === 'lever' || op === 'cancel' || op === 'relay') {
    p.runCommand('setblock 0 64 3 stone');
    p.runCommand('setblock 0 65 3 lever ["lever_direction"="up_east_west","open_bit"=false]');
  }
  if (op === 'break') p.runCommand('setblock 0 65 3 stone');
  if (op === 'place') p.runCommand('setblock 0 65 4 gold_block');
  if (op === 'throw') p.runCommand('fill -1 64 4 1 67 4 stone');
}
function begin(p, op) {
  setup(p, op);
  const g = { p, op, id: ++group, frames: new Map(), sequence: 0, total: 0, reentered: false, ended: false };
  live = g;
  const timer = system.runInterval(() => {
    if (live !== g) system.clearRun(timer);
    else heartbeat('C');
  }, 1);
  function loop() {
    if (live !== g) return;
    heartbeat('loop');
    system.run(loop);
  }
  system.run(loop);
  system.runTimeout(() => { if (g === live && !g.ended) end(g); }, 1600);
  log('begin', g.id, op);
  return g;
}
function end(g) {
  if (g.ended || live !== g) return;
  g.ended = true;
  system.runTimeout(() => {
    if (live !== g) return;
    live = undefined;
    history.set(g.op, g);
    for (const [tick, events] of g.frames) {
      if (events.every(row => row.length === 1)) continue;
      log('frame', g.id, tick, events);
    }
    clear();
    busy = false;
    log('done', g.id, g.op, g.total);
  }, 5);
}
function pulse(g, i) {
  if (!g || g !== live || g.ended) return;
  sample('cause', i);
  depth++;
  try {
    const m = g.p.dimension.spawnEntity(type, pt(4.5, 64, 0.5));
    marks.push(m);
    m.triggerEvent('aw:light');
    m.applyDamage(1);
    system.sendScriptEvent('aw:cadence_echo', String(i));
  } finally {
    depth--;
    write(g, 'returned', i);
  }
  system.runTimeout(() => {
    if (marks[i]?.isValid) marks[i].remove();
  }, 4);
}
function automate(p, op) {
  const g = begin(p, op);
  let i = 0;
  const token = system.runInterval(() => {
    if (g !== live || g.ended || i >= 8) {
      system.clearRun(token);
      end(g);
      return;
    }
    const index = i++;
    if (op === 'interval') pulse(g, index);
    else if (op === 'run') system.run(() => pulse(g, index));
    else system.runTimeout(() => pulse(g, index), op === 'instant' ? 0 : 1);
  }, 9);
}

world.beforeEvents.playerInteractWithBlock.subscribe(e => {
  if (!live || !here(e.block)) return;
  if (live.op === 'cancel') e.cancel = true;
  sample('beforeUse', e.isFirstEvent, e.cancel);
});
world.afterEvents.playerInteractWithBlock.subscribe(e => {
  if (!live || !here(e.block)) return;
  sample('afterUse', e.isFirstEvent);
  if (live.op === 'lever' || live.op === 'relay') add('lever', live);
});
world.afterEvents.leverAction.subscribe(e => {
  if (!live || !here(e.block)) return;
  sample('leverAction', e.isPowered);
  const g = live;
  if (g.op === 'relay') {
    const index = g.sequence++;
    system.run(() => pulse(g, index));
    for (const delay of [0, 1, 2]) {
      let count = 0;
      const token = system.runInterval(() => {
        write(g, 'series', delay, index, ++count);
        if (count === 3 || g !== live) system.clearRun(token);
      }, delay);
    }
  }
  if (live.op === 'lever' || live.op === 'relay') add('lever', live);
});
world.beforeEvents.playerBreakBlock.subscribe(e => {
  if (live?.op === 'break' && here(e.block)) sample('beforeBreak');
});
world.afterEvents.playerBreakBlock.subscribe(e => {
  const g = live;
  if (g?.op !== 'break' || !here(e.block)) return;
  sample('afterBreak');
  system.runTimeout(() => { if (g === live) g.p.dimension.getBlock(target).setType('minecraft:stone'); }, 5);
});
world.afterEvents.playerPlaceBlock.subscribe(e => {
  const g = live;
  if (g?.op !== 'place' || !here(e.block)) return;
  sample('afterPlace');
  system.runTimeout(() => { if (g === live) g.p.dimension.getBlock(target).setType('minecraft:air'); }, 5);
});
world.beforeEvents.itemUse.subscribe(e => { if (live?.op === 'throw') sample('beforeItem', e.itemStack.typeId); });
world.afterEvents.itemUse.subscribe(e => { if (live?.op === 'throw') sample('afterItem', e.itemStack.typeId); });
world.afterEvents.projectileHitBlock.subscribe(e => {
  if (live?.op === 'throw') sample('wall', e.getBlockHit().block.typeId);
});
world.afterEvents.entitySpawn.subscribe(e => {
  if (!live) return;
  if (e.entity.typeId === type) sample('spawn');
  if (live.op === 'throw' && e.entity.typeId === 'minecraft:snowball') sample('ball');
});
world.afterEvents.dataDrivenEntityTrigger.subscribe(e => {
  if (live && e.eventId === 'aw:light') sample('trigger');
});
world.beforeEvents.entityHurt.subscribe(e => { if (live && e.hurtEntity.typeId === type) sample('beforeHurt'); });
world.afterEvents.entityHurt.subscribe(e => { if (live && e.hurtEntity.typeId === type) sample('afterHurt'); });
world.afterEvents.entityHealthChanged.subscribe(e => {
  if (live && e.entity.typeId === type) sample('health', e.oldValue, e.newValue);
});

function show(p, op, kinds) {
  clear();
  const g = history.get(op);
  if (!g || !kinds.length || kinds.length > 3) return;
  p.runCommand('hud @s hide all');
  p.teleport(pt(0.5, 64, 13.5));
  p.runCommand('camera @s set minecraft:free pos 0.5 67 9.3 facing 0.5 66 0.5');
  for (const [i, kind] of kinds.entries()) {
    let count = 0, after = 0, same = 0, zero = 0;
    for (const lines of g.frames.values()) {
      const a = lines.findIndex(l => l[0] === 'A');
      for (const [j, row] of lines.entries()) {
        if (row[0] !== 'event' || row[2] !== kind || a < 0) continue;
        count++;
        after += +(j > a);
        same += +lines.some(l => l[0] === 'run' && l[1] === row[1]);
        zero += +lines.some(l => l[0] === 't0' && l[1] === row[1]);
      }
    }
    const x = (i - 1) * 5;
    const m = p.dimension.spawnEntity(type, pt(x + 0.5, 64, 0.5));
    marks.push(m);
    m.setRotation({ x: 0, y: 0 });
    const color = count === 0 ? 'red' : after === count ? 'cyan' : after === 0 ? 'orange' : 'yellow';
    p.runCommand('fill ' + (x - 1) + ' 63 0 ' + (x + 1) + ' 63 1 ' + color + '_concrete');
    m.nameTag = '§f' + kind + '   ' + count + '\n§bI first   ' + after +
      '\n§6Run +0   ' + same + '\n§aT0 +0   ' + zero;
    log('board', g.id, kind, count, after, same, zero);
  }
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id === 'aw:cadence_echo' && live && (labels.includes(live.op) || live.op === 'relay')) {
    sample('echo', Number(e.message));
    return;
  }
  if (e.id !== 'aw:cadence' || !(e.sourceEntity instanceof Player) || world.getAllPlayers().length !== 1) return;
  const [op, ...args] = e.message.split(' '), p = e.sourceEntity;
  if (op === 'flush') {
    for (let i = 0; i < 48; i++) log('padding', '-'.repeat(136));
    return;
  }
  if (op === 'tap' && live?.op === 'tap') { sample('tap'); return; }
  if (op === 'stop' && live) { end(live); return; }
  if (op === 'clear') {
    clear();
    live = undefined;
    busy = ready = false;
    p.runCommand('camera @s clear');
    p.runCommand('hud @s reset');
    return;
  }
  if (busy) return;
  if (op === 'start') { prepare(p); return; }
  if (!ready) return;
  if (op === 'board') { show(p, args[0], args.slice(1)); return; }
  if (!labels.includes(op) && !watchable.includes(op)) return;
  busy = true;
  try {
    if (labels.includes(op)) automate(p, op);
    else begin(p, op);
  } catch (err) {
    live = undefined;
    clear();
    busy = false;
    log('failed', op, String(err).split('\n')[0]);
  }
});
system.runInterval(() => heartbeat('B'), 1);
