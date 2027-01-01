// Disposable flat worlds only. This fixture replaces the box at 8 -60 8.
import { BlockTypes, ItemStack, Player, system, world } from '@minecraft/server';

const origin = { x: 8, y: -60, z: 8 };
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(undefined), n));
const same = b => b.x === 8 && b.y === -60 && b.z === 8;
const note = (...data) => world.sendMessage('SB ' + JSON.stringify([system.currentTick, ...data]));
const box = block => block.getComponent('minecraft:inventory')?.container;
const property = b => b.getComponent('minecraft:dynamic_properties');
const safe = fn => { try { return fn() ?? null; } catch (err) { return err.name; } };
const value = item => item ? [item.typeId.slice(10), item.amount] : [];
const get = c => safe(() => [0, 4, 8].map(i => value(c.getItem(i))));
const power = b => safe(() => property(b)?.get('signalbox:powered'));
const code = b => safe(() => property(b)?.get('label'));
let enabled = false, run = false;
function report(tag, block, previous) {
  note('read', tag, block.typeId, get(box(block)), power(block), code(block),
    safe(() => block.permutation.getAllStates()['signalbox:lamp']), safe(() => previous?.isValid));
}
world.afterEvents.playerSpawn.subscribe(e => {
  if (e.initialSpawn) system.runTimeout(() => {
    if (e.player.isValid) e.player.sendMessage('SB_PROBE');
  }, 14);
});
world.afterEvents.blockContainerOpened.subscribe(({ block, openSource }) => {
  if (same(block)) note('opened', block.typeId, openSource.entity?.typeId);
});
world.afterEvents.blockContainerClosed.subscribe(({ block, closeSource }) => {
  if (same(block)) note('closed', block.typeId, closeSource.entity?.typeId);
});
system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent('signalbox:watch', {
    onPlayerInteract({ block }) {
      if (same(block)) note('interact', block.typeId);
    },
    onRedstoneUpdate({ block, powerLevel, previousPowerLevel }) {
      if (!same(block)) return;
      if (enabled && block.typeId === 'signalbox:control') {
        box(block).setItem(4, new ItemStack(powerLevel > 0 ? 'minecraft:diamond' : 'minecraft:coal'));
      }
      note('power', block.typeId, previousPowerLevel, powerLevel, enabled);
    },
  });
});

async function probe(player, message) {
  const d = player.dimension;
  const b = d.getBlock(origin);
  const source = d.getBlock({ ...origin, x: 9 });
  const [op, arg] = message.split(' ');
  const command = c => player.runCommand(c);
  if (op === 'list') {
    note('types', ...['relay', 'control', 'visible', 'hidden'].map(id => !!BlockTypes.get('signalbox:' + id)));
    return;
  }
  if (op === 'place') {
    if (!['relay', 'control', 'visible', 'hidden', 'barrel', 'chest'].includes(arg)) return;
    const id = (arg === 'barrel' || arg === 'chest' ? 'minecraft:' : 'signalbox:') + arg;
    if (!BlockTypes.get(id)) { note('missing', id); return; }
    enabled = false;
    command('gamerule sendcommandfeedback false');
    command('difficulty peaceful');
    command('time set noon');
    command('gamerule dodaylightcycle false');
    command('weather clear');
    command('tp @s 8.5 -60 4.5 0 16');
    source.setType('minecraft:air');
    b.setType('minecraft:air');
    await wait(3);
    b.setType(id);
    await wait(12);
    const c = box(b);
    if (c) {
      c.setItem(0, new ItemStack('minecraft:apple', 2));
      c.setItem(8, new ItemStack('minecraft:paper', 3));
    }
    property(b)?.set('label', 17);
    report(arg, b, c);
    return;
  }
  const c = box(b);
  note('op', message);
  if (op === 'power' || op === 'indicator') {
    enabled = op === 'indicator';
    source.setType(arg === 'on' ? 'minecraft:redstone_block' : 'minecraft:air');
  } else if (op === 'slot') {
    c.setItem(4, arg === 'clear' ? undefined : new ItemStack('minecraft:emerald', 7));
  } else if (op === 'swap') {
    c.swapItems(0, 8, c);
  } else if (op === 'lamp') {
    b.setPermutation(b.permutation.withState('signalbox:lamp', arg === 'on'));
  } else if (op === 'same') {
    b.setType(b.typeId);
  } else if (op === 'replace') {
    enabled = false;
    b.setType('signalbox:relay');
  } else if (op === 'rebuild') {
    const id = b.typeId;
    enabled = false;
    b.setType('minecraft:air');
    b.setType(id);
  } else if (op === 'clear') {
    c.clearAll();
  } else if (op === 'away') {
    command('tp @s 8.5 -60 -12.5 0 10');
  } else if (op !== 'read') return;
  await wait(14);
  report(message, b, c);
}
system.afterEvents.scriptEventReceive.subscribe(async e => {
  const p = e.sourceEntity;
  if (e.id !== 'signalbox:lab' || !(p instanceof Player) || run || world.getAllPlayers().length !== 1) return;
  run = true;
  try { await probe(p, e.message); }
  catch (err) { note('error', e.message, String(err).slice(0, 150)); }
  finally { run = false; }
});
