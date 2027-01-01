import { ItemStack, Player, system, world } from '@minecraft/server';
import { pulse } from './route.js';

const at = (x, z = 0, y = 80) => ({ x, y, z });
const ends = [at(0, -2), at(-4), at(4)];
const sleep = ticks => new Promise(resolve => system.runTimeout(() => resolve(undefined), ticks));
let busy = false, ready = false;

function emit(p, data) {
  const line = 'RB ' + JSON.stringify(data);
  p.sendMessage(line);
  console.warn(line);
}
function inventory(b) { return b.getComponent('minecraft:inventory').container; }
function state(c) {
  const result = [];
  for (let i = 0; i < c.size; i++) {
    const item = c.getItem(i);
    if (item && item.typeId !== 'minecraft:cobblestone') result.push([i,item.typeId.slice(10),item.amount,item.nameTag ?? '']);
  }
  return [c.emptySlotsCount, result];
}
async function run(p, op) {
  const d = p.dimension;
  if (world.getAllPlayers().length !== 1 || p.getGameMode() !== 'Creative' || d.id !== 'minecraft:overworld') return;
  const block = pos => d.getBlock(pos);
  const set = (pos, id) => block(pos).setType('minecraft:' + id);
  if (op === 'clear') { p.runCommand('camera @s clear'); return; }
  if (!ready && op === 'start') {
    for (let x = -6; x <= 6; x++) for (let z = -5; z <= 3; z++) for (let y = 79; y <= 80; y++)
      if (!block(at(x,z,y))?.isAir) throw Error('Need empty space');
    p.runCommand('fill -6 79 -5 6 79 3 smooth_stone');
    for (let i = 0; i < ends.length; i++) {
      set({ ...ends[i], y:79 }, i ? 'emerald_block' : 'iron_block');
      set(ends[i], 'chest');
    }
    p.runCommand('camera @s set minecraft:free pos 0.5 87 -7 facing 0.5 80 0');
    await sleep(10);
    ready = true;
  }
  if (!ready) return;
  const [src,a,b] = ends.map(pos => inventory(block(pos)));
  const all = [src,a,b];
  const reset = () => {
    for (const c of all) c.clearAll();
    for (let x = -3; x <= 3; x++) set(at(x), 'gold_block');
    set(at(0,-1), 'gold_block');
    const amounts = [1, 2, 5, 8, 13, 21];
    for (let i = 0; i < amounts.length; i++) {
      const stack = new ItemStack('minecraft:apple', amounts[i]);
      stack.nameTag = 'Batch ' + (i + 1);
      src.setItem(i, stack);
    }
  };
  const fill = c => { for (let i = 0; i < c.size; i++) c.setItem(i, new ItemStack('minecraft:cobblestone', 64)); };
  const trials = ['even','leftFull','full','cut','loop','partial','occupied','same'];
  for (const name of op === 'start' ? trials : trials.filter(n => n === op)) {
    reset();
    if (['leftFull','full','partial'].includes(name)) fill(a);
    if (['full','partial'].includes(name)) fill(b);
    if (name === 'partial') {
      const stack = src.getItem(0);
      stack.amount = 10;
      a.setItem(0,stack);
    }
    if (name === 'loop') for (let x = -1; x <= 1; x++) set(at(x,1), 'gold_block');
    else for (let x = -1; x <= 1; x++) set(at(x,1), 'air');
    const direct = ['occupied','same'].includes(name);
    if (direct) a.setItem(0, name === 'same' ? src.getItem(0) : new ItemStack('minecraft:bread',3));
    await sleep(2);
    emit(p,[name,'before',all.map(state)]);
    let last = '';
    for (let step = 1; step <= (direct ? 1 : 7); step++) {
      if (name === 'cut' && step === 2) set(at(2), 'air');
      if (name === 'cut' && step === 3) set(at(0,-1), 'air');
      if (name === 'cut' && step === 4) set(at(0,-1), 'gold_block');
      if (name === 'cut' && step === 5) set(at(2), 'gold_block');
      let result;
      try {
        if (direct) {
          src.moveItem(0,0,a);
          result = { status: 'direct', last: '' };
        } else result = pulse(block(ends[0]), last);
        last = result.last;
      } catch (error) { result = { status: String(error).slice(0,120) }; }
      emit(p, [name, step, system.currentTick, result, all.map(state)]);
      const amounts = all.map(c => state(c)[1].reduce((sum,s) => sum + s[2],0));
      p.onScreenDisplay.setActionBar(name + '  |  ' + result.status + '  |  IN ' + amounts[0] + '   L ' + amounts[1] + '   R ' + amounts[2]);
      await sleep(op === 'start' ? 2 : 20);
    }
  }
  emit(p, ['done',op]);
}
system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'routebox:lab' || !(e.sourceEntity instanceof Player) || busy) return;
  const p = e.sourceEntity;
  busy = true;
  run(p, e.message).catch(error => emit(p,['error',String(error)])).finally(() => { busy = false; });
});
