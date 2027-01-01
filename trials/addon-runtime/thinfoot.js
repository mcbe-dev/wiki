import { system, world } from '@minecraft/server';
import { newSteps } from './new-steps.js';
const { heights, names } = /*CONFIG*/{};
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(), n));
const log = row => console.warn('[thinfoot] ' + JSON.stringify(row));
const short = b => b?.typeId.replace(/^minecraft:|^aw:mat_/, '') ?? null;
const accepts = b => names.includes(b.typeId);
const at = (i, x = 0.5, y = 64) => ({ x, y, z: i * 3 + 0.5 });
let player, phase = '', start, prior = new Set(), previous, timer;
let center = new Set(), count = {}, busy = false;
const snapshot = data => log({ phase, dt: system.currentTick - start, ...data });
function hook(which, e) {
  if (player && e.entity?.id === player.id && phase) {
    snapshot({ event: which, mat: short(e.block) });
    count[which]++;
  }
}
system.beforeEvents.startup.subscribe(e => e.blockComponentRegistry.registerCustomComponent('aw:mat_sensor', {
  onStepOn: e => hook('on', e), onStepOff: e => hook('off', e), onEntityFallOn: e => hook('fall', e)
}));
function watch() {
  if (!player?.isValid || !phase) return;
  const e = player, p = e.location, skip = { ignoreThinBlocks: true };
  const step = newSteps(e, prior, accepts);
  prior = step.keys;
  const tile = newSteps(e, center, () => false, accepts);
  center = tile.keys;
  const hits = { ground: e.isOnGround, one: short(e.getBlockStandingOn()),
    thin: short(e.getBlockStandingOn({ ignoreThinBlocks: false })), skip: short(e.getBlockStandingOn(skip)),
    all: e.getAllBlocksStandingOn({ ignoreThinBlocks: false }).map(short).sort(),
    thick: e.getAllBlocksStandingOn(skip).map(short).sort(), entered: step.entered.map(short), center: tile.entered.map(short) };
  const signature = JSON.stringify(hits);
  if (signature !== previous) {
    snapshot({ point: [p.x, p.y, p.z], ...hits });
    previous = signature;
  }
  count.entered += step.entered.length;
  count.center += tile.entered.length;
  e.onScreenDisplay.setActionBar(phase + '   onStepOn ' + count.on + '    entries ' + count.entered +
    '   center ' + count.center);
}
function begin(name) {
  if (phase) snapshot({ summary: count });
  phase = name;
  prior = new Set();
  center = new Set();
  previous = undefined;
  count = { on: 0, off: 0, fall: 0, entered: 0, center: 0 };
  start = system.currentTick;
}
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:feet' || busy || e.sourceEntity?.typeId !== 'minecraft:player') return;
  const p = e.sourceEntity, d = p.dimension, name = e.message;
  busy = true;
  try {
    if (name === 'setup') {
      if (timer !== undefined) return;
      d.runCommand('fill -3 62 -4 3 62 39 smooth_stone');
      d.runCommand('fill -3 63 -4 3 67 39 air');
      names.forEach((type, i) => d.getBlock({ x: 0, y: 63, z: i * 3 }).setType(type));
      d.getBlock({ x: 1, y: 63, z: 6 }).setType(names[2]);
      p.teleport({ x: 0.5, y: 63, z: -2.5 }, { rotation: { x: 23, y: 0 } });
      player = p;
      timer = system.runInterval(watch, 1);
      log({ ready: true, heights });
    }
    if (!player || p.id !== player.id) return;
    if (name === 'drop') {
      for (const [i, height] of heights.entries()) {
        begin('drop' + height);
        p.teleport(at(i, 0.5, 65.5));
        await wait(25);
      }
      begin('edge');
      p.teleport(at(2, 0.95, 63.1875));
      await wait(20);
      begin('');
      log({ landed: true });
    } else if (name === 'walk' || name === 'return' || name === 'jump' || name === 'flat') {
      if (name === 'walk') p.teleport({ x: 0.5, y: 63, z: -2.5 }, { rotation: { x: 23, y: 0 } });
      if (name === 'jump') p.teleport(at(2, 0.5, 63.1875), { rotation: { x: 65, y: 0 } });
      if (name === 'flat') p.teleport(at(0, 0.5, 63), { rotation: { x: 65, y: 0 } });
      begin(name);
    } else if (name === 'end') {
      begin('');
      system.clearRun(timer);
      timer = player = undefined;
      log({ done: true });
    }
  } catch (err) { log({ failure: String(err), stack: err.stack }); }
  finally { busy = false; }
});
