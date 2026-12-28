import { BlockPermutation, system } from '@minecraft/server';

const columns = ['lamp', 'base', 'pass', 'solid', 'both', 'zero', 'off'];
const layouts = [
  ['east', 1, 0, 0], ['west', -1, 0, 0], ['south', 0, 0, 1], ['north', 0, 0, -1],
  ['side', 1, 0, 0], ['above', 0, 1, 0], ['below', 0, -1, 0], ['block', 1, 0, 0]
];
function singleInputPower(block, level) {
  if (level === 0) return 0;
  for (const [dx, dz, face] of [[1, 0, 'west'], [-1, 0, 'east'], [0, 1, 'north'], [0, -1, 'south']]) {
    const neighbor = block.offset({ x: dx, y: 0, z: dz });
    if (neighbor?.typeId === 'minecraft:redstone_torch' &&
        neighbor.permutation.getState('torch_facing_direction') === face) return 0;
  }
  return level;
}

const probes = new Map();
let start;
const key = p => [p.x, p.y, p.z].join(',');
const read = b => [b.typeId, b.getRedstonePower() ?? null];
function log(probe, op, fields) {
  console.warn('AW ' + JSON.stringify({ pack: 'torchpower', row: probe.row, col: probe.col,
    t: system.currentTick - start, op, ...fields }));
}
system.beforeEvents.startup.subscribe(e => e.blockComponentRegistry.registerCustomComponent('aw:meter', {
  onRedstoneUpdate(e) {
    const probe = probes.get(key(e.block.location));
    if (probe) log(probe, 'event', { previous: e.previousPowerLevel, level: e.powerLevel,
      filtered: singleInputPower(e.block, e.powerLevel), target: read(e.block) });
  }
}));

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:torches' || e.sourceEntity?.typeId !== 'minecraft:player') return;
  if (e.message === 'check') {
    for (const probe of probes.values()) {
      const { row, target, source, lamp } = probe;
      if (row === 'east') log(probe, 'hand', { target: read(target), lamp: read(lamp),
        source: read(source), face: source.permutation.getAllStates().torch_facing_direction ?? null });
    }
    return;
  }
  if (probes.size) return;
  const dim = e.sourceEntity.dimension;
  const p = e.sourceEntity.location;
  start = system.currentTick;
  layouts.forEach(([name, dx, dy, dz], r) => columns.forEach((col, c) => {
    const pos = { x: Math.floor(p.x) + (c - 3) * 5, y: Math.floor(p.y) + 3, z: Math.floor(p.z) + r * 5 - 17 };
    const at = (x, y, z) => dim.getBlock({ x: pos.x + x, y: pos.y + y, z: pos.z + z });
    const target = at(0, 0, 0);
    const source = at(dx, dy, dz);
    const lamp = dz ? at(1, 0, 0) : at(0, 0, 1);
    probes.set(key(pos), { row: name, col, target, source, lamp });
    if (name === 'side' || name === 'below') at(dx, Number(dy) - 1, dz).setType('minecraft:stone');
    target.setType(col === 'lamp' ? 'minecraft:redstone_lamp' : 'aw:torch_' + col);
    lamp.setType('minecraft:redstone_lamp');
  }));
  for (const t of [8, 12, 13, 16, 24, 36, 37, 44, 56]) system.runTimeout(() => {
    for (const probe of probes.values()) {
      const { row, target, source, lamp } = probe;
      if (t === 12) {
        if (row === 'block') source.setType('minecraft:redstone_block');
        else {
          const facing = { east: 'west', west: 'east', north: 'south', south: 'north' }[row] ?? 'top';
          source.setPermutation(BlockPermutation.resolve('minecraft:redstone_torch', { torch_facing_direction: facing }));
        }
      } else if (t === 36) source.setType('minecraft:air');
      else log(probe, 'read', { target: read(target), lamp: read(lamp), source: read(source),
        face: source.permutation.getAllStates().torch_facing_direction ?? null });
    }
  }, t);
});
