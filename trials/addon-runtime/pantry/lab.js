// Only in a disposable flat world. Replaces test blocks and gives one book.
import { BlockPermutation, GameMode, ItemStack, Player, system, world } from '@minecraft/server';
import './main.js';
import { sample } from './sample.js';

const pos = { x: 6, y: -59, z: 8 };
const log = (p, ...row) => p.sendMessage('PN ' + JSON.stringify(row));
const get = fn => { try { return fn(); } catch (e) { return 'error ' + String(e).slice(0, 90); } };
const item = stack => stack ? [stack.typeId.replace('minecraft:', ''), stack.amount] : null;
const mk = id => new ItemStack(id.includes(':') ? id : 'minecraft:' + id);
const patterns = {
  empty: [],
  planks: ['oak_log'],
  sticks: ['oak_planks', '', '', 'birch_planks'],
  press: ['bowl', 'cocoa_beans', '', 'wheat', 'honey_bottle'],
  offset: ['', '', '', '', 'bowl', 'cocoa_beans', '', 'wheat', 'honey_bottle'],
  folded: ['bowl', 'cocoa_beans', 'wheat', 'honey_bottle'],
  twin: ['cocoa_beans', 'honey_bottle', '', 'wheat', 'honey_bottle'],
  unknown: ['bowl', 'coal', '', 'wheat', 'honey_bottle'],
  stamp: ['paper', 'bowl'],
  redeem: ['bowl', '', '', '', '', '', '', '', 'pantry:ticket'],
  honey: ['honey_bottle', 'honey_bottle', '', 'honey_bottle', 'honey_bottle'],
};
const slots = key => Array.from({ length: 9 }, (_, i) => patterns[key][i] ? mk(patterns[key][i]) : undefined);
function state(p, grid) {
  const stacks = [], disabled = [];
  for (let i = 0; i < grid.inputSlotCount; i++) {
    const input = grid.getInputItem(i);
    if (input) stacks.push([i, ...item(input)]);
    if (!grid.getInputSlotEnabled(i)) disabled.push(i);
  }
  const drops = p.dimension.getEntities({ type: 'minecraft:item', location: pos, maxDistance: 6 });
  return [stacks, disabled, item(grid.getOutputItem()), drops.length];
}

async function step(p, message) {
  const block = p.dimension.getBlock(pos);
  if (message === 'init') {
    p.setGameMode(GameMode.Survival);
    p.teleport({ x: 6.5, y: -60, z: 5.5 }, { rotation: { x: 3, y: 0 } });
    block.setType('minecraft:air');
    block.setPermutation(BlockPermutation.resolve('minecraft:crafter', { orientation: 'south_up' }));
    p.runCommand('give @s book');
    log(p, 'init', block.getRedstonePower(), block.permutation.getAllStates());
    return;
  }
  const grid = block.getComponent('minecraft:recipe_processing');
  const now = system.currentTick;
  if (message === 'scan') {
    for (const key of Object.keys(patterns)) {
      const result = get(() => item(sample(block, slots(key))));
      log(p, 'sample', key, system.currentTick - now, result, ...state(p, grid));
    }
    await system.waitTicks(20);
    log(p, 'later', system.currentTick - now, ...state(p, grid));
  } else if (message === 'guard') {
    if (state(p, grid)[0].length || state(p, grid)[1].length) return;
    grid.setInputSlotEnabled(8, false);
    log(p, 'disabled', get(() => item(sample(block, slots('planks')))), ...state(p, grid));
    grid.setInputSlotEnabled(8, true);
    const inputs = slots('press');
    inputs.forEach((stack, i) => { if (stack) grid.setInputItem(i, stack); });
    log(p, 'occupied', get(() => item(sample(block, slots('stamp')))), ...state(p, grid));
  } else if (message === 'view') {
    log(p, 'view', ...state(p, grid));
  }
}

let busy = false;
system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity;
  if (e.id !== 'pantry:lab' || !(p instanceof Player) || busy || world.getAllPlayers().length !== 1) return;
  busy = true;
  step(p, e.message).catch(error => log(p, 'error', e.message, String(error))).finally(() => { busy = false; });
});
