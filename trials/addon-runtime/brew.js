import { ItemStack, system, world } from '@minecraft/server';

const { cases } = /*CONFIG*/{};
const names = Object.keys(cases);
function log(op, data = {}) {
  console.warn('AW ' + JSON.stringify({ pack: 'brew', tick: system.currentTick, op, ...data }));
}
function stand(i) {
  return world.getDimension('overworld').getBlock({ x: Number(i), y: 65, z: 4 });
}
function inventory(block) {
  return block.getComponent('minecraft:inventory').container;
}
function contents(box) {
  return Array.from({ length: box.size }, (_, n) => box.getItem(n)?.typeId ?? null);
}
function inspect(bag, source, i, item) {
  const fresh = new ItemStack('aw:result' + i);
  bag.clearAll();
  bag.setItem(5, item);
  const copy = bag.getItem(5);
  const lookup = key => [bag.find(key), bag.findLast(key), bag.contains(key)];
  log('test', { source, i, id: copy.typeId, amount: copy.amount, max: copy.maxAmount,
    name: copy.nameTag ?? null, lore: copy.getLore(), props: copy.getDynamicPropertyIds(),
    byType: contents(bag).indexOf(fresh.typeId), fresh: lookup(fresh), self: lookup(copy),
    stack: [copy.isStackableWith(fresh), fresh.isStackableWith(copy)] });
}
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:brew' || p?.typeId !== 'minecraft:player') return;
  const bag = p.getComponent('minecraft:inventory').container;
  if (message === 'start') {
    bag.clearAll();
    for (const i of names) {
      const block = stand(i);
      if (!block.isAir) throw Error('Use a new flat world');
      block.setType('minecraft:brewing_stand');
      const box = inventory(block);
      box.setItem(4, new ItemStack('minecraft:blaze_powder'));
      box.setItem(1, new ItemStack('aw:base' + i));
      box.setItem(0, new ItemStack('minecraft:sugar'));
      log('start', { i, slots: contents(box) });
    }
  } else if (message === 'report') {
    for (const i of names) log('report', { i, slots: contents(inventory(stand(i))) });
  } else if (message === 'test') {
    for (const i of names) {
      const box = inventory(stand(i));
      const result = box.getItem(1);
      if (result?.typeId === 'aw:result' + i) inspect(bag, 'brewed', i, result);
      inspect(bag, 'new', i, new ItemStack('aw:result' + i));
      bag.clearAll();
      p.runCommand('give @s aw:result' + i + ' 1');
      inspect(bag, 'give', i, bag.getItem(contents(bag).indexOf('aw:result' + i)));
      const named = new ItemStack('aw:result' + i);
      named.nameTag = 'Edited';
      inspect(bag, 'named', i, named);
    }
    bag.clearAll();
    for (const i of names) {
      const result = inventory(stand(i)).getItem(1);
      if (result?.typeId === 'aw:result' + i) bag.setItem(Number(i), result);
    }
  } else if (message === 'reload' || message === 'creative') {
    const copy = names.map(i => {
      const slot = contents(bag).indexOf('aw:result' + i);
      return slot < 0 ? undefined : bag.getItem(slot);
    });
    for (const i of names) if (copy[i]) inspect(bag, message, i, copy[i]);
    bag.clearAll();
  } else return;
  log('done', { message });
  world.sendMessage('AW brew done ' + message);
});
