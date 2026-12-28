import { ItemStack, Player, system, world } from '@minecraft/server';

let test;
function record(op, info = {}) {
  console.warn('AW ' + JSON.stringify({ pack: 'filetool', test, tick: system.currentTick, op, ...info }));
}

function inspect(player, op) {
  const bag = player.getComponent('minecraft:inventory').container;
  const items = [];
  let filler = 0;
  for (let i = 0; i < bag.size; i++) {
    const s = bag.getItem(i);
    if (!s) continue;
    if (s.typeId === 'minecraft:dirt') filler++;
    else items.push([i, s.typeId, s.amount, s.nameTag, s.getComponent('minecraft:durability')?.damage]);
  }
  record(op, { items, filler, empty: bag.emptySlotsCount });
}

world.afterEvents.playerCraftRecipe.subscribe(e => {
  record('craft', { block: e.block?.typeId, output: e.itemStack?.typeId });
});

function clean(player) {
  const bag = player.getComponent('minecraft:inventory').container;
  const i = player.selectedSlotIndex;
  if (i >= 8) return;
  const tool = bag.getItem(i);
  const armor = bag.getItem(i + 1);
  if (tool?.typeId !== 'aw:file' || armor?.typeId !== 'minecraft:leather_helmet') return;
  const wear = tool.getComponent('minecraft:durability');
  if (!wear) return;
  const broken = wear.damage + 1 >= wear.maxDurability;
  if (!broken) wear.damage++;
  bag.setItem(i + 1, new ItemStack('minecraft:iron_helmet'));
  bag.setItem(i, broken ? undefined : tool);
}

world.beforeEvents.playerInteractWithBlock.subscribe(e => {
  if (e.block.typeId !== 'minecraft:iron_block' || e.itemStack?.typeId !== 'aw:file') return;
  e.cancel = true;
  if (!e.isFirstEvent) return;
  const player = e.player;
  system.run(() => {
    clean(player);
    inspect(player, 'interact');
  });
});

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:wear' || !(p instanceof Player)) return;
  if (message === 'read') return inspect(p, 'after');
  const station = { table: 'crafting_table', bench: 'aw:bench', extra: 'crafting_table',
    batch: 'crafting_table', stone: 'stonecutter_block', use: 'iron_block', full: 'iron_block',
    last: 'iron_block', wrong: 'iron_block' }[message];
  if (!station) return;
  test = message;
  const bag = p.getComponent('minecraft:inventory').container;
  bag.clearAll();
  p.selectedSlotIndex = 0;
  const { x, y, z } = p.location;
  const pos = { x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) };
  p.teleport({ x: pos.x + 0.5, y: pos.y, z: pos.z + 0.5 }, { rotation: { x: 24, y: 0 } });
  p.dimension.getBlock({ ...pos, z: pos.z + 2 }).setType(station.includes(':') ? station : 'minecraft:' + station);
  if (test === 'stone') bag.setItem(0, new ItemStack('minecraft:stone'));
  else {
    const tool = new ItemStack('aw:file');
    tool.nameTag = 'Rust File';
    tool.getComponent('minecraft:durability').damage = test === 'last' ? 9 : 3;
    bag.setItem(0, tool);
    const coal = test === 'batch' || test === 'wrong';
    bag.setItem(1, new ItemStack('minecraft:' + (coal ? 'coal' : test === 'extra' ? 'leather_boots' : 'leather_helmet'), coal ? 4 : 1));
    if (test === 'full') for (let i = 2; i < bag.size; i++) bag.setItem(i, new ItemStack('minecraft:dirt', 64));
  }
  inspect(p, 'before');
});
