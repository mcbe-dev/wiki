import { BlockPermutation, system, world } from '@minecraft/server';

const target = { x: 0, y: 65, z: 3 };
const here = b => b.x === target.x && b.y === target.y && b.z === target.z;
const axis = p => p.getState('pillar_axis') ?? null;
const oak = value => BlockPermutation.resolve('minecraft:oak_log', { pillar_axis: value });
const installed = [];
const errors = [];
let sample, events;
function log(op, data = {}) {
  const line = 'AW ' + JSON.stringify({ pack: 'filters', tick: system.currentTick, op, ...sample, ...data });
  console.warn(line);
  world.sendMessage(line);
}

world.afterEvents.playerSpawn.subscribe(({ initialSpawn }) => {
  if (!initialSpawn || installed.length) return;
  const x = oak('x');
  const filters = {
    all: undefined, emptyTypes: { blockTypes: [] }, emptyPerms: { permutations: [] },
    emptyBoth: { blockTypes: [], permutations: [] },
    glass: { blockTypes: ['minecraft:glass'] }, x: { permutations: [x] },
    different: { blockTypes: ['minecraft:glass'], permutations: [x] },
    same: { blockTypes: ['minecraft:oak_log'], permutations: [x] },
    air: { blockTypes: ['minecraft:air'] }
  };
  for (const [phase, signal] of [
    ['before', world.beforeEvents.playerBreakBlock], ['after', world.afterEvents.playerBreakBlock]
  ]) {
    for (const [key, options] of Object.entries(filters)) {
      try {
        signal.subscribe(e => {
          if (!sample || !here(e.block)) return;
          const p = phase === 'before' ? e.block.permutation : e.brokenBlockPermutation;
          events.push([system.currentTick, phase, key, p.type.id, axis(p), e.block.typeId]);
        }, options);
        installed.push([phase, key]);
      } catch (e) { errors.push([phase, key, String(e)]); }
    }
  }
  log('ready', { installed, errors });
});
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:filters' || player?.typeId !== 'minecraft:player') return;
  const [kind, run] = message.split(' ');
  const dim = player.dimension;
  const block = dim.getBlock(target);
  if (kind === 'read') {
    if (sample) log('result', { events, end: block.typeId });
    sample = undefined;
    return;
  }
  if (!['stone', 'glass', 'x', 'y', 'z'].includes(kind)) return;
  events = [];
  sample = { kind, run };
  dim.getBlock({ x: 0, y: 63, z: 0 }).setType('minecraft:stone');
  player.getComponent('minecraft:inventory').container.setItem(player.selectedSlotIndex);
  player.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 0, y: 0 } });
  if (kind.length === 1) block.setPermutation(oak(kind));
  else block.setType('minecraft:' + kind);
  log('armed', { initial: block.typeId, axis: axis(block.permutation) });
});
