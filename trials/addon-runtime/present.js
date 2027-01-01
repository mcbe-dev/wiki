import { ItemStack, system } from '@minecraft/server';

const { sizes, mode } = /*CONFIG*/{};
const inventory = actor => actor.getComponent('minecraft:inventory').container;
const sample = bag => {
  const items = [];
  for (let i = 0; i < bag.size; i++) {
    const item = bag.getItem(i);
    if (item) items.push([i, item.typeId.slice(10), item.amount]);
  }
  return items;
};

let box, owner;
let last = '';
let trial = 0;
function snapshot(event) {
  if (!box?.isValid || !owner?.isValid) return;
  const bag = inventory(box);
  const state = { size: bag.size, items: sample(bag), player: sample(inventory(owner)),
    drops: box.dimension.getEntities({ type: 'minecraft:item', location: box.location, maxDistance: 8 }).length };
  const key = JSON.stringify(state);
  if (event === 'change' && last === key) return;
  last = key;
  console.warn('AW ' + JSON.stringify({ pack: 'present', mode, trial, event, tick: system.currentTick,
    type: box.typeId, title: box.nameTag, ...state }));
}

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:present' || player?.typeId !== 'minecraft:player') return;
  if (message.startsWith('read ')) return snapshot(message);
  const [n, kind, load] = message.split(' ');
  const size = Number(n);
  const title = { small: 'Small Present', big: 'Big Present', plain: 'Parcel', folded: 'Store Room',
    suffix: 'Small Present Plus', short: 'Gift' }[kind];
  if (!sizes.includes(size) || typeof title !== 'string' || !['empty', 'ends', 'full', 'open'].includes(load)) return;
  const bag = inventory(player);
  if (!owner && bag.emptySlotsCount !== bag.size) throw Error('Use an empty trial inventory');
  if (owner && owner.id !== player.id) return;
  owner = player;
  if (box?.isValid) box.remove();
  player.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 14, y: 0 } });
  box = player.dimension.spawnEntity('aw:present_' + size, { x: 0.5, y: 64, z: 3.5 });
  box.nameTag = title;
  const gift = inventory(box);
  if (load === 'full' || load === 'open') {
    for (let i = load === 'open' ? 22 : 0; i < gift.size; i++) gift.setItem(i, new ItemStack('minecraft:paper', i + 1));
  } else if (load === 'ends') {
    gift.setItem(0, new ItemStack('minecraft:apple', 3));
    if (gift.size > 1) gift.setItem(gift.size - 1, new ItemStack('minecraft:gold_ingot', 5));
    if (gift.size > 22) gift.setItem(21, new ItemStack('minecraft:emerald', 2));
  }
  bag.clearAll();
  bag.setItem(5, new ItemStack('minecraft:diamond', 2));
  bag.setItem(6, new ItemStack('minecraft:carrot', 3));
  bag.setItem(7, new ItemStack('minecraft:coal', 4));
  bag.setItem(8, new ItemStack('minecraft:redstone', 5));
  player.selectedSlotIndex = 0;
  trial++;
  snapshot('setup ' + message);
});
system.runInterval(() => snapshot('change'), 3);
