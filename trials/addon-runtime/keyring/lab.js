// Disposable single-player worlds only. The tests clear items and revoke recipes.
import { BlockPermutation, ItemStack, Player, system, world } from '@minecraft/server';

const ids = ['label', 'tag', 'old', 'specific', 'block', 'planks', 'oak', 'always', 'never', 'material', 'boards', 'missing'];
const id = { amber: 'keyring:amber', blue: 'keyring:blue', post: 'keyring:post', oak: 'minecraft:oak_planks' };
const log = (p, ...row) => p.sendMessage('KR ' + JSON.stringify(row));
const bag = p => p.getComponent('minecraft:inventory').container;
const info = p => {
  const c = bag(p), stacks = [];
  for (let slot = 0; slot < c.size; slot++) {
    const stack = c.getItem(slot);
    if (stack) stacks.push([slot, stack.typeId, stack.amount]);
  }
  return [p.getGameMode(), world.gameRules.recipesUnlock, world.gameRules.doLimitedCrafting, stacks];
};
const change = (p, action, key) => {
  try { return p.runCommand('recipe ' + action + ' @s keyring:' + key).successCount; }
  catch (e) { return String(e).slice(0, 98); }
};
world.afterEvents.playerSpawn.subscribe(e => {
  const p = e.player;
  if (e.initialSpawn) system.runTimeout(() => { if (p.isValid) log(p, 'spawn', ...info(p)); }, 10);
});
system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity;
  if (e.id !== 'keyring:lab' || !(p instanceof Player) || world.getAllPlayers().length !== 1) return;
  const [action, ...values] = e.message.split(' ');
  try {
    if (action === 'list') {
      log(p, 'list', ...info(p));
    } else if (action === 'put') {
      for (const key of values) {
        const stack = new ItemStack(id[key] ?? 'minecraft:' + key);
        const block = (key === 'post' || key === 'oak') ? BlockPermutation.resolve(stack.typeId) : undefined;
        const tags = ['keyring:trail', 'minecraft:planks'];
        const overflow = bag(p).addItem(stack);
        log(p, 'put', key, tags.map(t => stack.hasTag(t)), block && tags.map(t => block.hasTag(t)), !!overflow);
      }
    } else if (action === 'kit') {
      bag(p).clearAll();
      values.forEach((key, i) => bag(p).setItem(i, new ItemStack(id[key] ?? 'minecraft:' + key)));
      log(p, 'kit', ...info(p));
    } else if (['give', 'take'].includes(action)) {
      const keys = values.length ? values : ids;
      log(p, action, keys.map(k => [k, change(p, action, k)]));
    }
  } catch (error) {
    log(p, 'error', e.message, String(error));
  }
});
