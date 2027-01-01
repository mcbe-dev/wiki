// Instrumentation for a disposable flat test world. Never included in the playable archive.
import { BlockPermutation, GameMode, ItemStack, system, world } from '@minecraft/server';
import { ids } from './species.js';

const face = 'minecraft:block_face';
const center = { x: 0, y: 65, z: 0 };
const directions = {
  up: [0, 1, 0], down: [0, -1, 0], east: [1, 0, 0], west: [-1, 0, 0], north: [0, 0, -1], south: [0, 0, 1],
};
const key = id => Object.keys(ids).find(k => ids[k] === id) ?? id;
const item = s => s ? [key(s.typeId), s.amount, s.getComponent('minecraft:durability')?.damage ?? null] : null;
const inventory = p => p.getComponent('minecraft:inventory').container;
const get = p => p.dimension.getBlock(center);
const state = perm => [key(perm.type.id), perm.getState(face) ?? null];
const inv = p => Array.from({ length: inventory(p).size }, (_, i) => item(inventory(p).getItem(i))).filter(Boolean);
let trial;
function log(op, entries) {
  const text = 'AW timber ' + JSON.stringify({ tick: system.currentTick, trial, op, ...entries });
  console.warn(text);
  world.sendMessage(text);
}

function ground(dim) {
  return dim.getEntities({ type: 'minecraft:item', location: center, maxDistance: 6 });
}
function sample(p, op) {
  const look = p.getBlockFromViewDirection({ maxDistance: 6 });
  log(op, {
    block: state(get(p).permutation), held: item(inventory(p).getItem(p.selectedSlotIndex)),
    look: look && [key(look.block.typeId), look.face], mode: p.getGameMode(),
    drops: ground(p.dimension).map(e => item(e.getComponent('minecraft:item').itemStack)),
  });
}
function give(p, id, count = 1, last = false) {
  const s = new ItemStack(id, count);
  const wear = s.getComponent('minecraft:durability');
  if (last) wear.damage = wear.maxDurability - 1;
  inventory(p).setItem(0, s);
}
function aim(p, name, placing) {
  const [dx, dy, dz] = directions[name];
  const pos = { x: 0.5 + 3 * dx, y: 64, z: 0.5 + (dy ? -3 : 3 * dz) };
  const yaw = { east: 90, west: -90, north: 0, south: 180, up: 0, down: 0 };
  const pitch = dy > 0 ? 11.7 : dy < 0 ? -7.2 : 2;
  if (placing) p.dimension.getBlock({ x: -dx, y: 65 - dy, z: -dz }).setType('minecraft:stone');
  p.teleport(pos, { rotation: { x: pitch, y: yaw[name] } });
}
function put(b, kind, side) {
  b.setPermutation(BlockPermutation.resolve(ids[kind], side ? { [face]: side } : {}));
}
function matrix(p) {
  const b = get(p);
  for (const side of Object.keys(directions)) {
    const saved = BlockPermutation.resolve(ids.log, { [face]: side });
    const dest = BlockPermutation.resolve(ids.stripped_log);
    const results = [side, dest.getState(face)];
    for (const apply of [
      () => b.setType(ids.stripped_log),
      () => b.setType(dest.type),
      () => b.setPermutation(dest.withState(face, side)),
      () => b.setPermutation(BlockPermutation.resolve(ids.stripped_log, { [face]: side })),
    ]) {
      b.setPermutation(saved);
      if (b.permutation.getState(face) !== side) throw Error('Bad input');
      apply();
      results.push(b.permutation.getState(face));
    }
    log('matrix', { results });
  }
  b.setType('minecraft:air');
}
function gallery(p) {
  p.setGameMode(GameMode.Creative);
  const dim = p.dimension;
  dim.runCommand('fill -6 64 -3 6 70 6 air');
  dim.runCommand('fill -25 63 -22 25 63 24 gray_concrete');
  p.teleport({ x: 0, y: 64, z: -17 });
  const at = (x, y, z) => dim.getBlock({ x, y: 64 + y, z });
  for (let x = -4; x <= 4; x++) for (let z = 0; z <= 4; z++) {
    put(at(x, 0, z), Math.abs(x) === 4 || z === 0 || z === 4 ? 'planks' : 'mosaic');
  }
  for (const x of [-4, 4]) for (const z of [0, 4]) for (const y of [1, 2, 3]) {
    put(at(x, y, z), x === -4 ? 'log' : 'stripped_log', 'up');
  }
  for (const z of [0, 4]) for (let x = -4; x <= 4; x++) put(at(x, 4, z), x < 0 ? 'log' : 'stripped_log', 'east');
  for (const x of [-4, 4]) for (let z = 1; z <= 3; z++) put(at(x, 4, z), x < 0 ? 'wood' : 'stripped_wood', 'north');
  for (const [i, kind] of Object.keys(ids).entries()) {
    const x = 5 - i * 2;
    at(x, -1, -2).setType('minecraft:quartz_block');
    put(at(x, 0, -2), kind, i < 4 ? 'north' : undefined);
  }
  dim.runCommand('hud @a hide all');
  dim.runCommand('camera @a set minecraft:free pos 4.5 71.5 -11 facing 0.5 67 2');
  log('gallery', { blocks: Object.keys(ids) });
}

world.afterEvents.playerPlaceBlock.subscribe(e => {
  if (!Object.values(ids).includes(e.block.typeId)) return;
  log('placed', { result: state(e.block.permutation), pos: [e.block.x, e.block.y, e.block.z] });
});
world.afterEvents.playerBreakBlock.subscribe(e => {
  if (!Object.values(ids).includes(e.brokenBlockPermutation.type.id)) return;
  log('broken', { was: state(e.brokenBlockPermutation), now: e.block.typeId });
  const player = e.player;
  system.runTimeout(() => sample(player, 'ground'), 3);
});
world.afterEvents.playerCraftRecipe.subscribe(e => {
  log('craft', { output: item(e.itemStack), station: e.block?.typeId });
});

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:timber' || p?.typeId !== 'minecraft:player') return;
  try {
    const [op, kind, side] = message.split(' ');
    const dim = p.dimension, bag = inventory(p);
    if (op === 'ready') {
      trial = 'ready';
      for (const rule of ['domobspawning false', 'dodaylightcycle false', 'doweathercycle false', 'sendcommandfeedback false']) dim.runCommand('gamerule ' + rule);
      dim.runCommand('time set noon');
      dim.runCommand('weather clear');
      dim.runCommand('fill -8 63 -8 8 63 8 stone');
      p.teleport({ x: 0.5, y: 64, z: -2.5 });
      p.setGameMode(GameMode.Survival);
      matrix(p);
      log('ready', { blocks: Object.values(ids).map(id => new ItemStack(id).typeId) });
    } else if (op === 'read') {
      if (trial?.startsWith('craft')) log('inventory', { items: inv(p) });
      else sample(p, 'read');
    } else if (op === 'gallery') {
      trial = message;
      gallery(p);
    } else if (op === 'equip') {
      const tool = kind === 'wrong' ? 'minecraft:iron_pickaxe' : kind === 'attach' ? ids.planks : 'minecraft:iron_axe';
      p.setGameMode(kind === 'creative' ? GameMode.Creative : GameMode.Survival);
      give(p, tool, 1, kind === 'last');
      sample(p, 'equip-' + kind);
    } else if (['place', 'break', 'craft'].includes(op) && Object.hasOwn(ids, kind)) {
      trial = message;
      for (const e of ground(dim)) e.remove();
      p.setGameMode(GameMode.Survival);
      p.selectedSlotIndex = 0;
      bag.clearAll();
      dim.runCommand('fill -1 64 -1 1 67 1 air');
      if (op === 'place') {
        aim(p, side, true);
        give(p, ids[kind]);
      } else if (op === 'break') {
        aim(p, 'north', false);
        put(get(p), kind, side);
        give(p, 'minecraft:iron_axe');
      } else {
        aim(p, 'north', false);
        get(p).setType('minecraft:crafting_table');
        give(p, ids[kind], Number(side));
      }
      system.runTimeout(() => sample(p, 'prepared'), 3);
    }
  } catch (error) {
    log('error', { message: String(error) });
  }
});
