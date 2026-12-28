import { BlockPermutation, ItemStack, system, world } from '@minecraft/server';

const log = entry => console.warn('[spin] ' + JSON.stringify(entry));
const mod = (v, n) => ((v % n) + n) % n;

function steps(yaw) {
  const k = mod(Math.round(yaw / 6), 60);
  return { 'aw:q': k % 4, 'aw:f': (4 * k) % 15 };
}

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent('aw:align', {
    beforeOnPlayerPlace(e) {
      if (!e.player) return;
      const yaw = e.player.getRotation().y;
      const states = steps(yaw);
      e.permutationToPlace = BlockPermutation.resolve('aw:spin', states);
      log({ yaw, states });
    },
    onPlace(e) {
      if (e.previousBlock.type.id === 'minecraft:air') log({ placed: e.block.permutation.getAllStates() });
    }
  });
});

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity }) => {
  if (id !== 'aw:spin') return;
  const dim = world.getDimension('overworld');
  if (sourceEntity?.typeId === 'minecraft:player' && message.startsWith('yaw ')) {
    const player = /** @type {import('@minecraft/server').Player} */ (sourceEntity);
    dim.getBlock({ x: 0, y: -53, z: 0 }).setType('minecraft:stone');
    dim.getBlock({ x: 0, y: -52, z: 0 }).setType('minecraft:air');
    player.teleport({ x: 0.5, y: -52, z: 0.5 }, { rotation: { x: 90, y: Number(message.slice(4)) } });
    player.getComponent('minecraft:inventory').container.setItem(player.selectedSlotIndex, new ItemStack('aw:spin'));
    return;
  }
  if (message === 'cycle') {
    const pair = [0, 1].map(x => dim.getBlock({ x, y: -52, z: 0 }));
    for (const block of pair) block.setPermutation(BlockPermutation.resolve('aw:spin', steps(0)));
    let index = 0;
    const task = system.runInterval(() => {
      const states = pair.map(b => {
        const s = b.permutation.getAllStates();
        return [s['aw:q'], s['aw:f']];
      });
      log({ index, tick: system.currentTick, states });
      if (index === 60) {
        system.clearRun(task);
        return;
      }
      pair.forEach((b, j) => {
        const d = j ? -1 : 1;
        const [q, f] = states[j];
        b.setPermutation(BlockPermutation.resolve('aw:spin', {
          'aw:q': mod(Number(q) + d, 4), 'aw:f': mod(Number(f) + 4 * d, 15)
        }));
      });
      index++;
    }, 2);
    return;
  }
  if (message === 'corners') {
    dim.getBlock({ x: 4, y: -52, z: 2 }).setType('minecraft:redstone_block');
    dim.getBlock({ x: -5, y: -52, z: 2 }).setType('minecraft:lapis_block');
    dim.getBlock({ x: 4, y: -52, z: -3 }).setType('minecraft:emerald_block');
    return;
  }
  if (!['center', 'grid', 'read', 'order'].includes(message)) return;
  const cells = [];
  for (let i = 0; i < 60; i++) {
    const x = 4 - i % 10, z = 2 - Math.floor(i / 10);
    const block = dim.getBlock({ x, y: -52, z });
    if (message === 'center') block.setType('aw:center');
    if (message === 'grid') block.setPermutation(BlockPermutation.resolve('aw:spin',
      { 'aw:q': Math.floor(i / 15), 'aw:f': i % 15 }));
    if (message === 'order') block.setPermutation(BlockPermutation.resolve('aw:spin', steps(i * 6)));
    if (message !== 'center') {
      const { 'aw:q': q, 'aw:f': f } = block.permutation.getAllStates();
      const hits = [[0, 5], [5, 0], [0, -5], [-5, 0], [0, 0]].map(([dx, dz]) => {
        const hit = dim.getBlockFromRay({ x: x + 0.5 + dx / 16, y: -50, z: z + 0.5 + dz / 16 },
          { x: 0, y: -1, z: 0 }, { maxDistance: 2, includePassableBlocks: true });
        return Number(hit?.block.typeId === 'aw:spin');
      });
      cells.push([q, f, hits.join('')]);
    }
  }
  log({ message, cells });
});
