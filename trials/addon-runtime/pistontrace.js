import { BlockPermutation, system, world } from '@minecraft/server';

const lanes = [
  ['direct', 'aw:popped'], ['chain', 'stone', 'aw:popped'],
  ['move', 'aw:push_pull'], ['stop', 'aw:immovable'],
  ['torch', 'torch'], ['torchChain', 'stone', 'torch'],
  ['air'], ['sticky', 'aw:popped'], ['pull', 'aw:push_pull'],
  ['command', 'aw:popped'], ['silent', 'aw:popped']
];
let origin, dim, start, active = false;
const pos = (i, x, y = 0) => ({ x: origin.x + x, y: origin.y + y, z: origin.z + i * 3 });
const cell = (i, x, y = 0) => dim.getBlock(pos(i, x, y));
const relative = p => [p.x - origin.x, p.y - origin.y, p.z - origin.z];
const shape = b => [b.typeId, ...relative(b.location)];
const line = i => [0, 1, 2, 3].map(x => {
  const b = cell(i, x);
  return [b.typeId, b.permutation.getAllStates()['aw:mark'] ?? null];
});
function report(i, op, data) {
  console.warn('AW ' + JSON.stringify({ pack: 'pistontrace', lane: lanes[i][0], t: system.currentTick - start, op, ...data }));
}
function lane(p) {
  if (!active) return -1;
  const [x, y, z] = relative(p);
  const i = Math.round(z / 3);
  return i >= 0 && i < lanes.length && x >= -1 && x < 5 && Math.abs(y) < 2 ? i : -1;
}
system.beforeEvents.startup.subscribe(e => e.blockComponentRegistry.registerCustomComponent('aw:watch', {
  onBreak(e) {
    const i = lane(e.block.location);
    if (i < 0) return;
    const old = e.brokenBlockPermutation;
    const source = e.blockDestructionSource;
    report(i, 'break', { current: shape(e.block), old: old.type.id, mark: old.getAllStates()['aw:mark'],
      source: source ? shape(source) : null, actor: e.entitySource?.typeId ?? null });
  }
}));
world.afterEvents.pistonActivate.subscribe(e => {
  const i = lane(e.block.location);
  if (i < 0) return;
  report(i, 'piston', { expanding: e.isExpanding, base: shape(e.block),
    locations: e.piston.getAttachedBlocksLocations().map(relative),
    blocks: e.piston.getAttachedBlocks().map(shape), line: line(i) });
});
world.afterEvents.entitySpawn.subscribe(e => {
  if (!active || e.entity.typeId !== 'minecraft:item') return;
  const p = e.entity.location;
  const i = lane(p);
  if (i < 0) return;
  const s = e.entity.getComponent('minecraft:item').itemStack;
  report(i, 'drop', { id: s.typeId, count: s.amount, at: relative(p).map(Math.floor) });
});
world.afterEvents.playerBreakBlock.subscribe(e => {
  const i = lane(e.block.location);
  if (i >= 0) report(i, 'player', { at: relative(e.block.location) });
});

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:piston' || active || e.sourceEntity?.typeId !== 'minecraft:player') return;
  const sync = e.message === 'sync';
  const p = e.sourceEntity.location;
  dim = e.sourceEntity.dimension;
  origin = { x: Math.floor(p.x) + 4, y: Math.floor(p.y), z: Math.floor(p.z) - 15 };
  lanes.forEach(([name, ...ids], i) => {
    for (let x = -1; x <= 3; x++) {
      cell(i, x, -1).setType('minecraft:stone');
      cell(i, x).setType('minecraft:air');
    }
    if (i < 9) {
      const type = name === 'sticky' || name === 'pull' ? 'minecraft:sticky_piston' : 'minecraft:piston';
      cell(i, 0).setPermutation(BlockPermutation.resolve(type, { facing_direction: 4 }));
    }
    ids.forEach((id, j) => {
      if (id.startsWith('aw:')) cell(i, j + 1).setPermutation(BlockPermutation.resolve(id, { 'aw:mark': true }));
      else cell(i, j + 1).setType('minecraft:' + id);
    });
  });
  system.runTimeout(() => {
    active = true;
    start = system.currentTick;
    lanes.forEach((_, i) => report(i, 'before', { line: line(i) }));
    for (let i = 0; i < 9; i++) cell(i, -1).setType('minecraft:redstone_block');
    function controls() {
      const a = pos(9, 1);
      dim.runCommand('setblock ' + a.x + ' ' + a.y + ' ' + a.z + ' air destroy');
      cell(10, 1).setType('minecraft:air');
    }
    if (sync) system.runTimeout(controls, 4);
    else controls();
    for (const t of [1, 2, 5, 10, 20]) system.runTimeout(() => {
      lanes.forEach((_, i) => report(i, 'read', { line: line(i) }));
      if (t === 10) for (let i = 0; i < 9; i++) cell(i, -1).setType('minecraft:air');
      if (t === 20) active = false;
    }, t);
  }, 10);
});
