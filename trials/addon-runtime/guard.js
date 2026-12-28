import { system, world } from '@minecraft/server';

const { name, role } = /*CONFIG*/{};
const target = { x: 0, y: 65, z: 3 };
const here = b => b.x === target.x && b.y === target.y && b.z === target.z;
let sample, first, initial;
let after = 0;
function log(op, data = {}) {
  const line = 'AW ' + JSON.stringify({ pack: name, role, tick: system.currentTick, op, ...sample, ...data });
  console.warn(line);
  world.sendMessage(line);
}

world.afterEvents.playerSpawn.subscribe(({ initialSpawn }) => {
  if (initialSpawn) log('ready');
});
function handle(e, filtered) {
  if (!sample || !here(e.block)) return;
  const enter = e.cancel;
  const same = first === undefined ? null : e === first;
  if (!first) first = e;
  // Deliberately unsafe permission override, confined to the disposable world.
  const write = filtered ? '0' : sample.mask[role === 'A' ? 0 : 1];
  if (write !== '-') e.cancel = write === '1';
  log('before', { filtered, same, type: e.block.typeId, enter, leave: e.cancel });
}
world.beforeEvents.playerBreakBlock.subscribe(e => handle(e, false));
if (role === 'A') {
  world.beforeEvents.playerBreakBlock.subscribe(e => handle(e, true), { blockTypes: ['minecraft:glass'] });
  world.afterEvents.playerBreakBlock.subscribe(({ block, brokenBlockPermutation }) => {
    if (sample && here(block)) {
      after++;
      log('after', { after, type: brokenBlockPermutation.type.id, end: block.typeId });
    }
  });
}
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:guard' || player?.typeId !== 'minecraft:player') return;
  const [kind, mask, run] = message.split(' ');
  const dim = player.dimension;
  const block = dim.getBlock(target);
  if (kind === 'read') {
    if (role === 'A' && sample) log('result', { initial, end: block.typeId, after });
    sample = undefined;
    first = undefined;
    return;
  }
  if (!['stone', 'glass'].includes(kind) || !['--', '10', '01'].includes(mask)) return;
  sample = { kind, mask, run };
  first = undefined;
  after = 0;
  if (role === 'A') {
    dim.getBlock({ x: 0, y: 63, z: 0 }).setType('minecraft:stone');
    player.getComponent('minecraft:inventory').container.setItem(player.selectedSlotIndex);
    player.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 0, y: 0 } });
    block.setType('minecraft:' + kind);
    initial = block.typeId;
  }
  log('armed', { initial });
});
