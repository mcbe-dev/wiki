// Disposable flat world only. Commands here replace inventory and test blocks.
import { BlockPermutation, GameMode, ItemStack, Player, system, world } from '@minecraft/server';

const recipes = {
  press: ['bowl', 'cocoa_beans', 'wheat', 'honey_bottle'],
  twin: ['cocoa_beans', 'honey_bottle', 'wheat', 'honey_bottle'],
  loose: ['bowl', 'sweet_berries', 'wheat', 'honey_bottle'],
  single: ['bowl', 'sugar', 'wheat', 'honey_bottle'],
  vanilla: ['honey_bottle', 'honey_bottle', 'honey_bottle', 'honey_bottle'],
  none: ['bowl', 'coal', 'wheat', 'honey_bottle'],
  planks: ['oak_log'],
};
const at = (x, y, z) => ({ x, y, z });
const pos = at(6, -59, 8), outlet = at(6, -59, 9), power = at(6, -59, 7);
const bench = at(4, -60, 6);
const mk = (name, amount = 1) => new ItemStack('minecraft:' + name, amount);
const wait = n => system.waitTicks(n);
const log = (p, ...row) => p.sendMessage('CR ' + JSON.stringify(row));
const bag = p => p.getComponent('minecraft:inventory')?.container;
const proc = b => b.getComponent('minecraft:recipe_processing');
const item = stack => stack ? [stack.typeId.replace('minecraft:', ''), stack.amount] : null;
const get = fn => { try { return fn(); } catch (e) { return 'error ' + String(e).slice(0, 90); } };
const table = p => p.dimension.getBlock(bench);
const machine = p => p.dimension.getBlock(pos);
const barrel = p => p.dimension.getBlock(outlet);
const ground = p => p.dimension.getEntities({ type: 'minecraft:item', location: pos, maxDistance: 10 });
function inventory(container) {
  if (!container) return null;
  const items = [];
  let filler = 0;
  for (let i = 0; i < container.size; i++) {
    const stack = container.getItem(i);
    if (!stack) continue;
    if (stack.typeId === 'minecraft:stone') filler++;
    else items.push([i, ...item(stack)]);
  }
  return [container.emptySlotsCount, filler, items];
}
function station(p) {
  const block = machine(p), api = proc(block), container = bag(block);
  const slots = [];
  for (let i = 0; api && i < api.inputSlotCount; i++) {
    const stack = api.getInputItem(i);
    if (stack) slots.push([i, ...item(stack)]);
  }
  return [api?.inputSlotCount, get(() => api && item(api.getOutputItem())),
    api ? slots : inventory(container)?.[2], inventory(bag(barrel(p))),
    ground(p).map(e => item(e.getComponent('minecraft:item')?.itemStack))];
}
function seat(p, mode) {
  const isBench = mode === 'bench';
  const target = isBench ? at(4.5, -60, 4.5) : at(6.5, -60, 5.5);
  p.teleport(target, { rotation: { x: isBench ? 24 : 3, y: 0 } });
}
function reset(p) {
  const b = machine(p);
  p.dimension.getBlock(power).setType('minecraft:air');
  b.setType('minecraft:air');
  barrel(p).setType('minecraft:air');
  for (const e of ground(p)) e.remove();
  b.setPermutation(BlockPermutation.resolve('minecraft:crafter', { orientation: 'south_up' }));
}
function feed(p, name, amount = 1, slots = [0, 1, 3, 4]) {
  const m = machine(p), api = proc(m), inv = bag(m);
  for (let i = 0; i < recipes[name].length; i++) {
    const stack = mk(recipes[name][i], amount);
    if (api) api.setInputItem(slots[i], stack);
    else if (inv) inv.setItem(slots[i], stack);
    else p.dimension.runCommand('replaceitem block 6 -59 8 slot.container ' + slots[i] + ' ' + stack.typeId + ' ' + amount);
  }
}
function prepare(p, name, amount, mode) {
  reset(p);
  if (mode !== 'air') {
    barrel(p).setType('minecraft:barrel');
    const target = bag(barrel(p));
    const free = { full: 0, one: 1, two: 2 }[mode];
    if (free !== undefined) {
      for (let i = free; i < target.size; i++) target.setItem(i, mk('stone', 64));
    }
    if (mode === 'near') {
      target.setItem(0, mk('cookie', 62));
      for (let i = 1; i < target.size; i++) target.setItem(i, mk('stone', 64));
    }
  }
  feed(p, name, amount);
}
async function pulse(p, tag) {
  const block = p.dimension.getBlock(power);
  const start = system.currentTick;
  let prev = JSON.stringify(station(p));
  block.setType('minecraft:redstone_block');
  for (let i = 0; i < 12; i++) {
    await wait(1);
    const info = station(p), next = JSON.stringify(info);
    if (prev !== next) log(p, 'change', tag, system.currentTick - start, ...info);
    prev = next;
  }
  block.setType('minecraft:air');
  await wait(6);
  log(p, 'end', tag, ...station(p));
}
let task = '', busy = false, player;
let previous;
world.afterEvents.playerCraftRecipe.subscribe(e => log(e.player, 'crafted', task, e.block?.typeId, item(e.itemStack)));
system.runInterval(() => {
  if (!player?.isValid) return;
  const p = player;
  try {
    const block = table(p);
    const context = block.getComponent('minecraft:recipe_crafting')?.getCraftingContext(p);
    if (!context?.isValid) return;
    const row = [Array.from(context.validRecipes), get(() => item(context.getOutputItem())), context.inputSlotCount];
    const key = JSON.stringify(row);
    if (key !== previous) log(p, 'grid', task, ...row);
    previous = key;
  } catch { /* Other components and screens can lack a live context. */ }
}, 4);

async function step(p, message) {
  const [op, name, number, mode] = message.split(' ');
  const amount = Number(number) || 1;
  if (op === 'init') {
    p.setGameMode(GameMode.Survival);
    seat(p, 'bench');
    table(p).setType('minecraft:crafting_table');
    reset(p);
    const b = machine(p);
    log(p, 'init', b.permutation.getAllStates(), proc(b)?.inputSlotCount, bag(b)?.size,
      !!table(p).getComponent('minecraft:recipe_crafting'), ...station(p));
  } else if (op === 'kit') {
    task = message;
    player = p;
    previous = '';
    seat(p, 'bench');
    const inv = bag(p);
    inv.clearAll();
    p.selectedSlotIndex = 8;
    recipes[name].forEach((type, i) => inv.setItem(i, mk(type, amount)));
    if (mode === 'full') {
      for (let i = recipes[name].length; i < inv.size; i++) inv.setItem(i, mk('stone', 64));
    }
    log(p, 'kit', task, ...inventory(inv));
  } else if (op === 'bag') {
    log(p, 'bag', task, ...inventory(bag(p)), ground(p).map(e => item(e.getComponent('minecraft:item')?.itemStack)));
  } else if (op === 'view') seat(p, name);
  else if (op === 'read') log(p, 'read', ...station(p));
  else if (op === 'set') {
    prepare(p, name, amount, mode);
    log(p, 'set', message, ...station(p));
    await wait(12);
    log(p, 'idle', message, ...station(p));
  } else if (op === 'pulse') await pulse(p, name);
  else if (op === 'all') {
    for (const [recipe, capacity] of [
      ['press', 'room'], ['press', 'air'], ['press', 'full'], ['press', 'one'],
      ['press', 'two'], ['press', 'near'], ['twin', 'room'], ['loose', 'room'],
      ['single', 'room'], ['vanilla', 'room'], ['none', 'room'],
    ]) {
      const tag = recipe + '-' + capacity;
      prepare(p, recipe, 1, capacity);
      await wait(8);
      log(p, 'before', tag, ...station(p));
      await pulse(p, tag);
    }
    prepare(p, 'press', 2, 'room');
    await wait(8);
    await pulse(p, 'repeat1');
    await pulse(p, 'repeat2');
    log(p, 'done');
  } else if (op === 'preview') {
    for (const kind of ['crafter', 'crafting_table', 'stonecutter_block', 'furnace', 'barrel']) {
      const b = p.dimension.getBlock(at(9, -60, 7));
      b.setType('minecraft:' + kind);
      await wait(2);
      const api = proc(b);
      log(p, 'api', kind, !!api, get(() => api?.inputSlotCount), get(() => api && item(api.getOutputItem())),
        !!b.getComponent('minecraft:recipe_crafting'), bag(b)?.size);
    }
    for (const k of ['press', 'twin', 'planks', 'none', 'vanilla']) {
      prepare(p, k, 1, 'room');
      for (const dt of [0, 1, 2, 4, 8]) {
        if (dt) await wait(dt);
        log(p, 'preview', k, dt, ...station(p));
      }
    }
  }
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity;
  if (e.id !== 'crumb:lab' || !(p instanceof Player) || busy || world.getAllPlayers().length !== 1) return;
  busy = true;
  step(p, e.message).catch(error => log(p, 'error', e.message, String(error))).finally(() => { busy = false; });
});
