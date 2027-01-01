// One isolated crafter at a time on a disposable flat world. Replaces blocks.
import { BlockPermutation, GameMode, ItemStack, Player, system, world } from '@minecraft/server';
import './main.js';
import { sample } from './sample.js';
const fixtures = /*fixtures*/[];
const mode = 'mode';
const item = stack => stack ? [stack.typeId.replace('minecraft:', ''), stack.amount] : null;
const log = (p, ...r) => p.sendMessage('PN ' + JSON.stringify([mode, ...r]));

async function run(p) {
  p.setGameMode(GameMode.Survival);
  p.teleport({ x: 6.5, y: -60, z: 5.5 }, { rotation: { x: 3, y: 0 } });
  const at = z => p.dimension.getBlock({ x: 6, y: -59, z });
  const power = at(7), machine = at(8), barrel = at(9);
  for (const [key, id] of fixtures) {
    power.setType('minecraft:air');
    machine.setType('minecraft:air');
    barrel.setType('minecraft:air');
    machine.setPermutation(BlockPermutation.resolve('minecraft:crafter', { orientation: 'south_up' }));
    barrel.setType('minecraft:barrel');
    await system.waitTicks(4);
    const grid = machine.getComponent('minecraft:recipe_processing');
    const bin = barrel.getComponent('minecraft:inventory').container;
    const pattern = Array(9).fill(undefined);
    pattern[0] = new ItemStack('minecraft:paper');
    pattern[1] = new ItemStack('minecraft:' + id);
    const preview = item(sample(machine, pattern));
    grid.setInputItem(0, pattern[0]);
    grid.setInputItem(1, pattern[1]);
    const actual = item(grid.getOutputItem());
    await system.waitTicks(3);
    power.setType('minecraft:redstone_block');
    await system.waitTicks(11);
    power.setType('minecraft:air');
    await system.waitTicks(6);
    log(p, key, preview, actual, item(bin.getItem(0)), bin.emptySlotsCount, item(grid.getInputItem(0)), item(grid.getInputItem(1)));
    bin.clearAll();
    grid.setInputItem(0);
    grid.setInputItem(1);
  }
  log(p, 'done');
}

let busy = false;
system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity;
  if (e.id !== 'pantry:contest' || !(p instanceof Player) || busy || world.getAllPlayers().length !== 1) return;
  busy = true;
  run(p).catch(error => log(p, 'error', String(error))).finally(() => { busy = false; });
});
