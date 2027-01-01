import { EquipmentSlot, ItemStack, system } from '@minecraft/server';
import { rows, tests, stage } from './cases.js';

system.beforeEvents.startup.subscribe(({ itemComponentRegistry }) => {
  itemComponentRegistry.registerCustomComponent('lens:imprint', { onUse() {} });
});

function probe(stack) {
  if (!stack) return null;
  const has = {}, get = {};
  for (const [key, id] of Object.entries(tests)) {
    try { has[key] = stack.hasComponent(id); } catch (error) { has[key] = error.name; }
    try { get[key] = stack.getComponent(id)?.typeId ?? null; } catch (error) { get[key] = error.name; }
  }
  return {
    type: stack.typeId, marked: stack.hasTag('lens:marked'), has, get,
    list: stack.getComponents().map(c => c.typeId).sort(),
    limit: stack.getComponent('minecraft:durability')?.maxDurability ?? null,
    rank: stack.getComponent('lens:imprint')?.customComponentParameters.params?.rank ?? null,
  };
}

const boards = new Map();
const wait = ticks => new Promise(resolve => system.runTimeout(resolve, ticks));
const log = (event, row) => console.warn('AW hand-lens ' + JSON.stringify({ stage, event, ...row }));

// The custom actor has no equipment wrapper in this stable API. Verify each write separately.
function equip(card, slot, id) {
  if (!id) return;
  const result = card.runCommand('replaceitem entity @s slot.weapon.' + slot + ' 0 ' + id);
  if (!result.successCount) throw Error('Cannot equip ' + slot + ' ' + id);
}

function read(card, slot, id) {
  if (!id) return null;
  const selector = '@s[hasitem={item=' + id + ',location=slot.weapon.' + slot + '}]';
  if (!card.runCommand('execute if entity ' + selector + ' run testfor @s').successCount) {
    throw Error('Cannot verify ' + slot + ' ' + id);
  }
  // Script column uses a fresh stack of the same type. The read command inspects real player stacks.
  return probe(new ItemStack(id));
}

function clear(player) {
  const board = boards.get(player.id);
  if (!board) return;
  for (const card of board) if (card.isValid) card.remove();
  boards.delete(player.id);
  player.runCommand('camera @s clear');
}

async function show(player) {
  clear(player);
  const { x, y, z } = player.location;
  const cards = [];
  boards.set(player.id, cards);
  player.runCommand('camera @s set minecraft:free pos ' + x + ' ' + (y + 4.5) + ' ' + z + ' rot 0 0');
  for (const [index] of rows.entries()) {
    const card = player.dimension.spawnEntity('lens:card', { x, y: y + 7.9375 - index * 0.625, z: z + 9.25 });
    cards.push(card);
    card.setRotation({ x: 0, y: 0 });
    card.setProperty('lens:row', index);
  }
  await wait(4);
  if (boards.get(player.id) !== cards) return;
  for (const [index, card] of cards.entries()) {
    if (index < 2) continue;
    const [, main, off] = rows[index];
    equip(card, 'mainhand', main);
    equip(card, 'offhand', off);
  }
  await wait(5);
  if (boards.get(player.id) !== cards) return;
  for (const card of cards.slice(2)) card.triggerEvent('lens:check');
  await wait(5);
  if (boards.get(player.id) !== cards) return;
  for (const [index, card] of cards.entries()) {
    if (index < 2) continue;
    const [name, main, off] = rows[index];
    const hand = read(card, 'mainhand', main);
    const other = read(card, 'offhand', off);
    const bp = {};
    for (const key of Object.keys(tests)) bp[key] = card.getProperty('lens:' + key);
    for (const key of ['dur', 'dmg', 'mod']) card.setProperty('lens:js_' + key, hand?.get[key] === tests[key]);
    log('card', { name, ran: card.getProperty('lens:checked'), wrapper: !!card.getComponent('minecraft:equippable'), bp, hand });
    if (other) log('off', { name, other });
  }
  log('done', { count: cards.length - 2 });
}

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'lens:board' || player?.typeId !== 'minecraft:player') return;
  if (message === 'clear') clear(player);
  if (message === 'show') show(player).catch(error => {
    log('error', { issue: String(error) });
    player.sendMessage('Hand Lens: ' + error);
    clear(player);
  });
  if (message === 'read') {
    const eq = player.getComponent('minecraft:equippable');
    for (const slot of [EquipmentSlot.Mainhand, EquipmentSlot.Offhand]) {
      const stack = probe(eq.getEquipment(slot));
      log('player', { slot, stack });
      player.sendMessage(slot + ' ' + (stack?.type ?? '-') + ' | tag ' + (stack?.marked ?? false)
        + ' | durability ' + (stack?.limit ?? '-') + ' | rank ' + (stack?.rank ?? '-'));
    }
  }
});
