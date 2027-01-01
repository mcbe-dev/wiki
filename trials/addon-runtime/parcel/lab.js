import { BlockTypes, ItemStack, Player, system, world } from '@minecraft/server';

const at = (d, x, y = -60, z = 8) => d.getBlock({ x, y, z });
const dp = b => b.getComponent('minecraft:dynamic_properties');
const inv = b => b.getComponent('minecraft:inventory')?.container;
const inspect = fn => { try { return fn() ?? null; } catch (e) { return e.name; } };
const cell = b => [b.typeId, inspect(() => dp(b)?.get('code')), inspect(() => inv(b)?.size), b.permutation.getAllStates()['parcel:on'], b.permutation.getAllStates()['minecraft:multi_block_part']];
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(undefined), n));
let history = [], cancel = false, demo = false;
function note(...row) {
  const line = 'Parcel ' + JSON.stringify([system.currentTick,...row]);
  console.warn(line);
  world.sendMessage(line);
}
function remember(stage, block, id) {
  history.push([system.currentTick, stage, id, block.typeId, inspect(() => dp(block)?.get('code'))]);
}
system.beforeEvents.startup.subscribe(({ blockComponentRegistry:r }) => {
  r.registerCustomComponent('parcel:watch', {
    onBreak(e) { remember('break', e.block, e.brokenBlockPermutation.type.id); },
    onPlayerBreak(e) { remember('player', e.block, e.brokenBlockPermutation.type.id); },
  });
  r.registerCustomComponent('parcel:power', {
    onRedstoneUpdate({block, powerLevel, previousPowerLevel}) {
      if (block.typeId !== 'parcel:depot' || !demo || block.x !== 8) return;
      const c = inv(block);
      if (!c) return;
      c.setItem(4, new ItemStack(powerLevel ? 'minecraft:diamond' : 'minecraft:coal'));
      note('power',previousPowerLevel,powerLevel,c.getItem(4)?.typeId);
    },
  });
});
world.beforeEvents.playerBreakBlock.subscribe(e => {
  if (!e.block.typeId.startsWith('parcel:')) return;
  remember('before',e.block,e.block.typeId);
  if (cancel) e.cancel = true;
});
world.afterEvents.playerBreakBlock.subscribe(e => {
  if (e.brokenBlockPermutation.type.id.startsWith('parcel:')) remember('after',e.block,e.brokenBlockPermutation.type.id);
});
async function run(p, op) {
  const d = p.dimension;
  const b = at(d,8);
  const cmd = s => p.runCommand(s);
  const show = s => p.onScreenDisplay.setActionBar('Parcel   |   ' + s);
  const pair = () => [b,at(d,8,-59)].map(cell);
  if (op === 'read') {
    note('read',cell(b),history.slice(-7));
    show('Now ' + b.typeId + '   |   ' + history.slice(-4).map(x => x[1]+' '+(x[4]??'-')).join('   '));
    history = [];
    return;
  }
  if (op === 'power' || op === 'low') {
    cmd('setblock 9 -60 8 ' + (op === 'power' ? 'redstone_block' : 'air'));
    await wait(12);
    note(op, cell(b),inspect(() => inv(b)?.getItem(4)?.typeId));
    return;
  }
  if (op === 'load') {
    note('load',pair(),inspect(() => inv(b)?.getItem(4)?.typeId));
    show('Reload   |   ' + pair().map(x => x[1]??'-').join(' / '));
    return;
  }
  if (!['list','seal','deny','wipe','depot','untitled','hopper','vanilla','both','top','bottom','swap','late','reset'].includes(op)) return;
  demo = false;
  cancel = op === 'deny';
  cmd('tp @s 8.5 -60 4.5 0 16');
  cmd('fill 7 -60 7 19 -57 9 air');
  await wait(5);
  history = [];
  if (op === 'reset') return;
  if (op === 'list') {
    const ids = ['plain','empty','optout','seal','storage','depot','mast','older','stable'];
    const found = [];
    for (const [i,name] of ids.entries()) {
      const id = 'parcel:' + name, test = at(d,8+i);
      if (!BlockTypes.get(id)) { note('missing',name); continue; }
      test.setType(id);
      const value = inspect(() => { dp(test)?.set('code', i+11); return dp(test)?.get('code'); });
      const mark = cell(test);
      note('component',name,mark,value);
      found.push(name + ' ' + (value??'-') + '/' + (mark[2]??'-'));
    }
    p.sendMessage('Data / slots\n'+found.join('\n'));
    show('Data / slots   |   ' + found.slice(3,6).join('   '));
    return;
  }
  if (['seal','deny','wipe'].includes(op)) {
    b.setType('parcel:seal');
    dp(b).set('code',73);
    history = [];
    note('armed',op,cell(b));
    if (op === 'wipe') b.setType('minecraft:air');
    show(op + '   |   code 73');
    return;
  }
  if (op === 'depot' || op === 'untitled') {
    b.setType('parcel:'+op);
    inv(b).setItem(0,new ItemStack('minecraft:apple',7));
    dp(b)?.set('code',91);
    demo = true;
    note('inventory',op,cell(b));
    show(op + '   |   7 apples');
    return;
  }
  if (op === 'hopper' || op === 'vanilla') {
    const names = op === 'hopper' ? ['hopper','parcel:depot','hopper'] : ['hopper','barrel','hopper'];
    const stack = names.map((name,i) => {
      const block = at(d,8,-60+i);
      cmd('setblock 8 ' + (-60+i) + ' 8 ' + name);
      return block;
    });
    const counts = () => stack.map(block => [inv(block).getItem(0)?.typeId, inv(block).getItem(0)?.amount??0, inv(block).getItem(1)?.amount??0]);
    inv(stack[1]).setItem(0,new ItemStack('minecraft:apple',2));
    inv(stack[2]).setItem(0,new ItemStack('minecraft:apple',3));
    note(op,'start',counts());
    for (const ticks of [20,80]) { await wait(ticks); note(op,ticks,counts()); }
    show(op+'   |   bottom / middle / top   ' + counts().map(x=>x[1]).join(' / '));
    return;
  }
  cmd('setblock 8 -60 8 parcel:mast');
  await wait(4);
  const parts = b.getParts() ?? [];
  note(op,'initial',pair(),parts.length);
  for (const [i,part] of parts.entries()) dp(part).set('code',100+i);
  const update = part => part.setPermutation(part.permutation.withState('parcel:on',true));
  history = [];
  note(op,'seed',pair());
  if (op === 'both') parts.forEach(update);
  if (op === 'swap') parts.reverse().forEach(update);
  if (op === 'top') update(parts[1]);
  if (op === 'bottom' || op === 'late') update(parts[0]);
  note(op,'now',pair());
  if (op === 'late') {
    await wait(1);
    note(op,'late',pair());
    if (parts[1].typeId==='parcel:mast') update(parts[1]);
  }
  await wait(20);
  note(op,'end',pair(),history.slice(-4));
  show(op + '   |   ' + pair().map(x => x[0]+' '+(x[1]??'-')).join(' / '));
}
let busy = false;
system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity;
  if (e.id !== 'parcel:lab' || !(p instanceof Player) || busy || p.dimension.id !== 'minecraft:overworld' || world.getAllPlayers().length !== 1) return;
  busy = true;
  run(p, e.message).catch(err => note('error', e.message, String(err))).finally(() => { busy=false; });
});
