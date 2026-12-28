import { Player, system, world } from '@minecraft/server';

const { role } = /*CONFIG*/{};
const pos = { x: 0, y: 65, z: 3 };
const here = b => sample && b.x === 0 && b.y === 65 && b.z === 3;
let sample;
let events;
function log(op, data = {}) {
  const line = 'AW ' + JSON.stringify({ pack: 'fault', role, op, tick: system.currentTick, ...sample, ...data });
  console.warn(line);
  world.sendMessage(line);
}
world.afterEvents.playerSpawn.subscribe(e => { if (e.initialSpawn) log('ready'); });
world.beforeEvents.playerBreakBlock.subscribe(e => {
  if (!here(e.block)) return;
  const enter = e.cancel;
  const action = role === sample.actor ? sample.mode : 'observe';
  if (action === 'late' || action === 'deny') e.cancel = true;
  events.push(['before', system.currentTick, enter, e.cancel]);
  if (action === 'early' || action === 'late') throw Error('AW fault ' + role + ' ' + action);
});
world.afterEvents.playerBreakBlock.subscribe(e => {
  if (here(e.block)) events.push(['after', system.currentTick, e.brokenBlockPermutation.type.id]);
});
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:fault' || !(p instanceof Player)) return;
  const [actor, mode, run] = message.split(' ');
  const b = p.dimension.getBlock(pos);
  if (actor === 'read') {
    if (sample) log('result', { events, end: b.typeId });
    sample = undefined;
    return;
  }
  if (!['A', 'B'].includes(actor) || !['allow', 'deny', 'early', 'late'].includes(mode)) return;
  sample = { actor, mode, run };
  events = [];
  if (role === 'A') {
    p.dimension.getBlock({ x: 0, y: 63, z: 0 }).setType('minecraft:stone');
    p.getComponent('minecraft:inventory').container.setItem(p.selectedSlotIndex);
    p.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 0, y: 0 } });
    b.setType('minecraft:stone');
  }
  log('armed');
});
