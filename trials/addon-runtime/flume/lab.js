// Disposable flat world only. These fixtures rebuild a fixed test zone.
import { BlockPermutation, ItemStack, Player, system, world } from '@minecraft/server';

const wait = n => new Promise(resolve => system.runTimeout(() => resolve(undefined), n));
const crate = 'flume:crate';
const inventory = block => block.getComponent('minecraft:inventory')?.container;
const emit = (p, ...row) => p.sendMessage('FM ' + JSON.stringify([system.currentTick, ...row]));
const stack = (type, count = 1) => new ItemStack('minecraft:' + type, count);
const apple = (n = 1) => stack('apple', n);
const item = obj => obj ? [obj.typeId.slice(10), obj.amount, obj.nameTag ?? null] : [];
function bag(block) {
  const c = inventory(block);
  if (!c) return [];
  const rows = [];
  for (let i = 0; i < c.size; ++i) {
    const s = c.getItem(i);
    if (s) rows.push([i, ...item(s)]);
  }
  return rows;
}
function state(block) {
  const s = block.permutation.getAllStates();
  return [s.facing_direction, s.toggle_bit];
}
function bench(p, name, i) {
  const position = { x: 8 + (i % 4) * 6, y: -59, z: 8 + Math.floor(i / 4) * 6 };
  const mid = p.dimension.getBlock(position);
  const at = (x, y, z) => mid.offset({ x, y, z });
  function hopper(x, y, z, facing) {
    const b = at(x, y, z);
    b.setPermutation(BlockPermutation.resolve('minecraft:hopper', { facing_direction: facing }));
    return b;
  }
  const plain = name.endsWith('Plain'), vanilla = name.endsWith('Barrel');
  mid.setType(vanilla ? 'minecraft:barrel' : plain ? 'flume:plain' : crate);
  const lower = /^(line|out|live)/.test(name) ? hopper(0, -1, 0, 0) : undefined;
  const feeds = [];
  if (/^(line|in|full|mix|tag|named)/.test(name)) feeds.push(hopper(0, 1, 0, 0));
  if (/^side/.test(name)) {
    feeds.push(hopper(-1, 0, 0, 5), hopper(1, 0, 0, 4), hopper(0, 0, -1, 3), hopper(0, 0, 1, 2));
  }
  if (name === 'live') feeds.push(hopper(-1, 0, 0, 5));
  if (name === 'away') feeds.push(hopper(-1, 0, 0, 4));
  if (name === 'inLock') at(0, 2, 0).setType('minecraft:redstone_block');
  if (name === 'outLock' || name === 'live') at(1, -1, 0).setType('minecraft:redstone_block');
  function supply() {
    const box = inventory(mid);
    if (/^(line|out)/.test(name)) box.setItem(0, apple(2));
    if (name === 'full' || name === 'mix') {
      for (let n = 0; n < box.size; n++) box.setItem(n, stack('cobblestone', 64));
      if (name === 'mix') box.setItem(8, apple(63));
    }
    for (const [n, b] of feeds.entries()) {
      if (name === 'mix') {
        inventory(b).setItem(0, stack('stick'));
        inventory(b).setItem(1, apple(3));
      } else if (name === 'tag' || name === 'named') {
        const letter = name === 'tag' ? stack('diamond_pickaxe') : stack('paper', 3);
        letter.nameTag = 'Mail';
        letter.setLore(['Room 4A']);
        if (name === 'tag') letter.setDynamicProperty('flume:parcel', 47);
        inventory(b).setItem(0, letter);
      } else if (name !== 'live') inventory(b).setItem(0, apple(name.startsWith('side') ? n + 1 : 3));
    }
  }
  function read(stage) {
    const counts = b => bag(b).reduce((n, r) => n + r[2], 0);
    emit(p, stage, name, lower ? [state(lower), counts(lower)] : null, counts(mid),
      feeds.map(b => [state(b), counts(b)]));
    if (stage === 'end' && name === 'mix') {
      emit(p, 'mix', item(inventory(mid).getItem(8)), bag(feeds[0]));
    }
    if (stage === 'end' && (name === 'tag' || name === 'named')) {
      const s = inventory(mid).getItem(0);
      emit(p, name, item(s), s?.getLore(), name === 'tag' ? s?.getDynamicProperty('flume:parcel') : bag(mid));
    }
  }
  return { name, mid, feeds, lower, at, read, supply };
}

let live, busy = false;
async function run(p, op) {
  const command = text => p.runCommand(text);
  if (op === 'bench' || op === 'open') {
    command('difficulty peaceful');
    command('time set noon');
    command('gamerule dodaylightcycle false');
    command('gamerule sendcommandfeedback false');
    command('tp @s 8.5 -60 4.5 0 2');
    command('fill 6 -60 6 28 -55 28 air');
    await wait(6);
    if (op === 'open') {
      live = bench(p, 'live', 0);
      await wait(10);
      live.read('ready');
      return;
    }
    live = undefined;
    const names = [
      'lineBarrel', 'linePlain', 'line', 'inLock',
      'outLock', 'sideBarrel', 'sidePlain', 'side',
      'away', 'full', 'mix', 'tag', 'named',
    ];
    const tests = names.map((name, i) => bench(p, name, i));
    await wait(12);
    for (const t of tests) { t.supply(); t.read('start'); }
    for (const dt of [8, 16, 76]) {
      await wait(dt);
      for (const t of tests) {
        if (dt === 76 || t.name === 'line' || t.name === 'side') t.read(dt === 76 ? 'end' : 'step');
      }
    }
    tests[3].at(0, 2, 0).setType('minecraft:air');
    tests[4].at(1, -1, 0).setType('minecraft:air');
    await wait(40);
    tests[3].read('unlock');
    tests[4].read('unlock');
    return;
  }
  if (!live) return;
  if (op === 'feed') inventory(live.feeds[0]).setItem(0, stack('diamond', 3));
  if (op === 'drain') live.at(1, -1, 0).setType('minecraft:air');
  await wait(40);
  live.read(op);
  emit(p, 'detail', op, bag(live.lower), bag(live.mid), bag(live.feeds[0]));
}

system.afterEvents.scriptEventReceive.subscribe(async e => {
  const p = e.sourceEntity;
  if (e.id !== 'flume:lab' || !(p instanceof Player) || busy || world.getAllPlayers().length !== 1) return;
  busy = true;
  try { await run(p, e.message); }
  catch (error) { emit(p, 'error', String(error).slice(0, 169)); }
  finally { busy = false; }
});
