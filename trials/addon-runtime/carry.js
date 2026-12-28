import { ItemStack, system, world } from '@minecraft/server';

const { role } = /*CONFIG*/{};
const type = 'aw:locker';
const target = { x: 0, y: 65, z: 3 };
const here = b => b.x === target.x && b.y === target.y && b.z === target.z;
const storage = b => b.getComponent('minecraft:dynamic_properties');
let trial, candidate;
let after = 0;
let delivered = 0;
function log(op, extra = {}) {
  const line = 'AW ' + JSON.stringify({ pack: 'carry', role, tick: system.currentTick, op, ...trial, ...extra });
  console.warn(line);
  world.sendMessage(line);
}
function expected() {
  const value = role + '-' + trial.run;
  return trial.mode === 'full' ? value.padEnd(987, role) : value;
}
function status(b) {
  const c = storage(b);
  const v = c?.get('key') ?? null;
  return { type: b.typeId, on: b.permutation.getState('aw:on') ?? null,
    bytes: c?.totalByteCount() ?? null, value: v?.length > 20 ? v.length : v, matches: v === expected() };
}
function describe(item) {
  if (!item) return null;
  return { type: item.typeId, amount: item.amount, lore: item.getLore(),
    keys: item.getDynamicPropertyIds(), stacksWithNew: item.isStackableWith(new ItemStack(type)) };
}
function slot(player) {
  return player.getComponent('minecraft:inventory').container.getSlot(player.selectedSlotIndex);
}
world.afterEvents.playerSpawn.subscribe(({ initialSpawn }) => {
  if (initialSpawn) log('ready');
});
world.beforeEvents.playerBreakBlock.subscribe(e => {
  if (!trial || !here(e.block) || e.block.typeId !== type) return;
  if (role === 'B' && trial.mode === 'deny') e.cancel = true;
  try {
    const b = e.block;
    const data = status(b);
    if (role === 'A') {
      candidate = trial.mode === 'permutation' ? b.permutation.getItemStack(1) :
        b.getItemStack(1, trial.mode !== 'plain');
      if (trial.mode === 'clone') candidate = candidate.clone();
    }
    log('before', { ...data, cancel: e.cancel, candidate: role === 'A' ? describe(candidate) : undefined });
  } catch (err) { log('error', { error: String(err) }); }
});
world.afterEvents.playerBreakBlock.subscribe(({ block, brokenBlockPermutation, player }) => {
  if (!trial || !here(block) || brokenBlockPermutation.type.id !== type) return;
  after++;
  if (role === 'A' && candidate && !delivered && !slot(player).hasItem()) {
    slot(player).setItem(candidate);
    candidate = undefined;
    delivered++;
  }
  log('after', { ...status(block), old: brokenBlockPermutation.getState('aw:on'), after, delivered });
});
world.afterEvents.playerPlaceBlock.subscribe(({ block }) => {
  if (trial && here(block)) log('placed', status(block));
});
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:carry' || player?.typeId !== 'minecraft:player') return;
  const [op, mode, run] = message.split(' ');
  const dim = player.dimension;
  const b = dim.getBlock(target);
  try {
    if (op === 'setup' || op === 'resume') {
      if (!['plain', 'permutation', 'data', 'clone', 'full', 'deny'].includes(mode)) return;
      trial = { mode, run };
      candidate = undefined;
      delivered = 0;
      after = 0;
      if (role === 'A' && op === 'setup') {
        dim.getBlock({ x: 0, y: 63, z: 0 }).setType('minecraft:stone');
        dim.getBlock({ x: 0, y: 65, z: 4 }).setType('minecraft:stone');
        player.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 0, y: 0 } });
        slot(player).setItem();
        b.setType('minecraft:air');
        b.setType(type);
        b.setPermutation(b.permutation.withState('aw:on', true));
      }
      log(op, { held: describe(slot(player).getItem()) });
    } else if (trial && op === 'write') {
      storage(b).set('key', expected());
      log(op, status(b));
    } else if (trial && (op === 'read' || op === 'finish')) {
      log(op, { ...status(b), held: describe(slot(player).getItem()), after, delivered });
      if (op === 'finish') { trial = undefined; candidate = undefined; }
    }
  } catch (err) { log('error', { error: String(err) }); }
});
