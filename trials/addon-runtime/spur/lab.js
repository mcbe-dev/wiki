// Destructive fixtures in a disposable local flat world only.
import { system, world, BlockPermutation, Player } from '@minecraft/server';

const ids = ['stone', 'redstone_block', 'plain', 'input', 'pass', 'solid', 'opaque', 'both', 'insulated', 'off',
  'east', 'west', 'weak', 'split', 'cross', 'turn', 'fixed', 'pivot', 'spin', 'unpowered_repeater'];
const arms = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const cells = ids.map((id, i) => ({ id, x: (i % 5 - 2) * 8, z: (Math.floor(i / 5) - 2) * 8 }));
const inputs = new Map();
const log = data => world.sendMessage('SPUR ' + JSON.stringify(data));
const block = (x, z, y = -55) => world.getDimension('overworld').getBlock({ x, y, z });
const set = (x, z, type, y = -55) => block(x, z, y).setType(type);
const type = id => ['stone', 'redstone_block', 'unpowered_repeater'].includes(id) ? 'minecraft:' + id : 'spur:' + id;

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent('spur:input', {
    onRedstoneUpdate({ block: b, powerLevel }) {
      inputs.set(b.x + ',' + b.z, powerLevel);
    },
  });
});

function pad(x, z, r) {
  for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
    set(x + i, z + j, 'minecraft:air');
    set(x + i, z + j, 'minecraft:smooth_stone', -56);
  }
}
function build(cell, mode) {
  const { x, z, id } = cell;
  pad(x, z, 3);
  if (mode !== 'last') set(x, z, type(id));
  if (mode === 'feed') {
    for (const dx of [1, 2, -1, -2]) set(x + dx, z, 'minecraft:redstone_wire');
    set(x + 3, z, 'minecraft:redstone_block');
    set(x - 3, z, 'minecraft:redstone_lamp');
  } else if (mode === 'side' || mode === 'sideon') {
    for (const dz of [-1, 0, 1]) set(x + 1, z + dz, 'minecraft:redstone_wire');
    if (mode === 'sideon') set(x + 1, z - 2, 'minecraft:redstone_block');
  } else {
    for (const [dx, dz] of arms) {
      set(x + dx, z + dz, mode === 'through' ? 'minecraft:stone' : 'minecraft:redstone_wire');
      set(x + dx * 2, z + dz * 2, 'minecraft:redstone_wire');
      set(x + dx * 3, z + dz * 3, 'minecraft:redstone_lamp');
    }
    if (mode === 'last') set(x, z, type(id));
  }
}
function sample({ id, x, z }) {
  const b = block(x, z);
  const p = b.getComponent('minecraft:redstone_producer');
  const wires = n => arms.map(([dx, dz]) => block(x + dx * n, z + dz * n));
  return {
    id, at: b.typeId, step: b.permutation.getState('spur:step'),
    config: p && [p.power, p.getConnectedFaces(), p.getStronglyPoweredFace() ?? null],
    input: inputs.get(x + ',' + z),
    near: wires(1).map(v => v.permutation.getState('redstone_signal') ?? null),
    far: wires(2).map(v => v.getRedstonePower() ?? null),
    lamp: wires(3).map(v => v.typeId === 'minecraft:lit_redstone_lamp' ? 1 : v.typeId === 'minecraft:redstone_lamp' ? 0 : null),
  };
}
function rack(mode) {
  const groups = [['plain', 'input', 'opaque', 'both'], ['off', 'east', 'west', 'weak']];
  for (const [r, row] of groups.entries()) for (const [i, id] of row.entries()) {
    const x = i * 4 - 6, z = r * 5 - 2;
    for (let u = -1; u <= 2; u++) for (let v = -2; v <= 2; v++) {
      set(x + u, z + v, 'minecraft:air');
      set(x + u, z + v, 'minecraft:smooth_stone', -56);
    }
    set(x, z, type(id));
    for (const dz of [-1, 0, 1]) set(x + 1, z + dz, 'minecraft:redstone_wire');
    if (mode === 'rackon') set(x + 1, z - 2, 'minecraft:redstone_block');
  }
}
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity }) => {
  if (id !== 'spur:test' || !(sourceEntity instanceof Player) ||
      sourceEntity.dimension.id !== 'minecraft:overworld' || world.getAllPlayers().length !== 1) return;
  const [mode, arg] = message.trim().split(/ +/);
  const start = system.currentTick;
  const report = group => {
    for (const c of group) {
      try { log({ mode, arg, ticks: system.currentTick - start, ...sample(c) }); }
      catch (e) { log({ mode, id: c.id, error: String(e) }); }
    }
  };
  if (mode === 'rack' || mode === 'rackon') rack(mode);
  else if (mode === 'selector' || mode === 'poll') {
    const cell = { x: 0, z: 0, id: 'selector' };
    if (mode === 'selector') build(cell, 'wire');
    system.runTimeout(() => report([cell]), 20);
  } else if (['wire', 'last', 'through', 'side', 'sideon', 'feed'].includes(mode)) {
    inputs.clear();
    for (const cell of cells) {
      try { build(cell, mode); }
      catch (e) { log({ mode, id: cell.id, error: String(e) }); }
    }
    system.runTimeout(() => report(cells), 40);
  } else if (mode === 'read') report(cells);
  else if (mode === 'change' || mode === 'fresh') {
    const group = cells.filter(c => c.id === 'pivot' || c.id === 'spin');
    for (const { x, z, id } of group) {
      const b = block(x, z);
      const step = id === 'spin' ? Number(arg) % 2 : Number(arg);
      if (mode === 'fresh') b.setType('minecraft:air');
      b.setPermutation(BlockPermutation.resolve(type(id), { 'spur:step': step }));
    }
    for (const t of [1, 10, 60]) system.runTimeout(() => report(group), t);
  }
});
