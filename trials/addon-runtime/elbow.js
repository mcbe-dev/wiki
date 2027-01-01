import { Player, StructureSaveMode, system, world } from '@minecraft/server';
import { pipe, repair } from './elbow-repair.js';
import { add, extent, point, rotations, segment, shape, span } from './elbow-shape.js';

let display;
function clear(expected = display) {
  if (!expected || display !== expected) return;
  const pending = [];
  for (const record of display.placed) {
    const { dim, pos, states } = record;
    try {
      const block = dim.getBlock(pos);
      if (!block) throw Error('Unloaded');
      if (block.permutation.matches(pipe, states)) block.setType('minecraft:air');
    } catch {
      pending.push(record);
    }
  }
  display.placed = pending;
  if (!pending.length) display = undefined;
}

function draw(player, turn) {
  clear();
  if (display) throw Error('Go back to the first display and use clear');
  const dim = player.dimension, origin = player.location, size = extent(turn);
  const angle = Math.round(player.getRotation().y / 90) * Math.PI / 2;
  const sx = Math.round(Math.sin(angle)), cz = Math.round(Math.cos(angle));
  const corners = [-3, 3].map(side => ({
    x: Math.floor(origin.x) - 7 * sx - side * cz - Math.floor(size.x / 2),
    y: Math.floor(origin.y) + 1,
    z: Math.floor(origin.z) + 7 * cz - side * sx - Math.floor(size.z / 2)
  }));
  for (const at of corners)
    for (let x = -1; x <= size.x; x++) for (let y = -1; y <= size.y; y++)
      for (let z = -1; z <= size.z; z++)
        if (!dim.getBlock(add(at, [x, y, z]))?.isAir) throw Error('Face a clear, open area');

  const manager = world.structureManager, id = 'aw:elbow_demo_' + system.currentTick;
  if (manager.get(id)) throw Error('Try again next tick');
  const memory = manager.createEmpty(id, span, StructureSaveMode.Memory);
  const stage = { placed: [] };
  display = stage;
  try {
    for (const p of shape) memory.setBlockPermutation(point(p), segment(p));
    for (const [i, at] of corners.entries()) {
      try {
        manager.place(memory, dim, at, { rotation: rotations[turn], includeEntities: false });
        if (i === 1) repair(dim, at, size);
      } finally {
        for (let x = 0; x < size.x; x++) for (let y = 0; y < size.y; y++)
          for (let z = 0; z < size.z; z++) {
            const pos = add(at, [x, y, z]), b = dim.getBlock(pos);
            if (b?.typeId === pipe) stage.placed.push({ dim, pos, states: b.permutation.getAllStates() });
          }
      }
    }
    if (stage.placed.length !== shape.length * 2) throw Error('Incomplete display');
  } catch (error) {
    clear(stage);
    throw error;
  } finally {
    manager.delete(memory);
  }
  player.onScreenDisplay.setActionBar('§6Saved faces   §f' + 90 * turn + '°   §aRebuilt faces');
  system.runTimeout(() => clear(stage), 900);
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:elbow' || !(e.sourceEntity instanceof Player) || world.getAllPlayers().length !== 1) return;
  const player = e.sourceEntity;
  if (e.message === 'clear') { clear(); return; }
  const turn = ['0', '90', '180', '270'].indexOf(e.message === 'start' ? '90' : e.message);
  if (turn < 0) return;
  try { draw(player, turn); } catch (error) {
    player.onScreenDisplay.setActionBar('Elbow   ' + error.message);
  }
});
