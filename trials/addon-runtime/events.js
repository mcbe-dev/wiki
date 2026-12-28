import { system, world } from '@minecraft/server';

const { name, roles } = /*CONFIG*/{};
const owner = roles.includes('A');
const target = { x: 0, y: 65, z: 3 };
const blast = { x: 0, y: 65, z: 10 };
const events = { blast: 'explosion', break: 'playerBreakBlock', use: 'playerInteractWithBlock' };
let sample;
let initial;
let first;
let after = 0;
const here = b => b.x === target.x && b.y === target.y && b.z === target.z;
function log(op, data = {}) {
  const line = 'AW ' + JSON.stringify({ pack: name, roles, tick: system.currentTick, op, ...data });
  console.warn(line);
  world.sendMessage(line);
}
function read(block) {
  return [block.typeId, block.permutation.getState('open_bit') ?? null];
}

world.afterEvents.playerSpawn.subscribe(({ initialSpawn }) => {
  if (initialSpawn) log('ready');
});
for (const [kind, event] of Object.entries(events)) {
  for (const who of roles) {
    world.beforeEvents[event].subscribe(e => {
      if (!sample || kind !== sample.kind || (kind !== 'blast' && !here(e.block))) return;
      const enter = e.cancel;
      const action = sample.mask[who === 'A' ? 0 : 1];
      if (action !== '-') e.cancel = action === '1';
      const same = first === undefined ? null : e === first;
      if (first === undefined) first = e;
      log('before', { ...sample, who, enter, leave: e.cancel, same,
        firstInput: e.isFirstEvent, impacted: kind === 'blast' ? e.getImpactedBlocks().length : undefined });
    });
  }
  if (owner) world.afterEvents[event].subscribe(e => {
    if (sample?.kind !== kind || (kind !== 'blast' && !here(e.block))) return;
    after++;
    log('after', { ...sample, count: after });
  });
}
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:cancel' || player?.typeId !== 'minecraft:player') return;
  const [kind, mask, run] = message.split(' ');
  const dim = player.dimension;
  if (kind === 'read') {
    if (owner && sample) {
      const block = dim.getBlock(sample.kind === 'blast' ? blast : target);
      log('result', { ...sample, initial, end: read(block), after });
    }
    sample = undefined;
    first = undefined;
    return;
  }
  if (!Object.hasOwn(events, kind) || !/^[01-]{2}$/.test(mask)) return;
  sample = { kind, mask, run };
  first = undefined;
  after = 0;
  if (!owner) return;
  dim.getBlock({ x: 0, y: 63, z: 0 }).setType('minecraft:stone');
  player.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 0, y: 0 } });
  const block = dim.getBlock(kind === 'blast' ? blast : target);
  if (kind === 'use') {
    dim.getBlock({ x: 0, y: 64, z: 3 }).setType('minecraft:stone');
    block.setType('minecraft:air');
    dim.runCommand('setblock 0 65 3 lever ["lever_direction"="up_east_west","open_bit"=false]');
    player.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 7, y: 0 } });
  } else block.setType(kind === 'blast' ? 'minecraft:glass' : 'minecraft:stone');
  initial = read(block);
  log('armed', { ...sample, initial });
  if (kind === 'blast') system.runTimeout(() => {
    if (sample?.kind !== 'blast' || sample.run !== run || sample.mask !== mask) return;
    const created = dim.createExplosion({ x: 0.5, y: 65.5, z: 10.5 }, 2, { breaksBlocks: true });
    log('created', { ...sample, created });
  }, 4);
});
