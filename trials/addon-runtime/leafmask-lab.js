import { Player, system, world } from '@minecraft/server';

export const layouts = {
  rig: ['baked', 'bound', 'slot', 'armor'],
  entity: ['plain', 'overlay', 'color', 'blanket'],
  armor: ['armplain', 'armoverlay', 'armcolor', 'armor'],
  fringe: ['bare', 'neutral', 'paint', 'multiply'],
  layers: ['bare', 'split', 'armsplit', 'applied'],
  stock: ['bare', 'car', 'raw', 'baked'],
  turn: ['baked', 'baked', 'baked', 'baked'],
  trim: ['split', 'split', 'split', 'split'],
  leaves: ['car', 'car', 'car', 'car'],
  mob: ['baked', 'split', 'car', 'paint']
};
const log = (...row) => console.warn('[leafmask] ' + JSON.stringify([system.currentTick, ...row]));
const wait = ticks => new Promise(resolve => system.runTimeout(() => resolve(undefined), ticks));
const stands = [];
let busy = false, ready = false;
function clear() {
  for (const s of stands) if (s.body.isValid) s.body.remove();
  stands.length = 0;
}
system.runInterval(() => {
  for (const { body, point, yaw } of stands) if (body.isValid && body.typeId === 'minecraft:husk')
    body.teleport(point, { rotation: { x: 0, y: yaw } });
}, 2);
function prep(p) {
  clear();
  world.gameRules.doMobSpawning = false;
  world.gameRules.sendCommandFeedback = false;
  for (const cmd of [
    'gamemode creative', 'difficulty normal', 'time set noon', 'gamerule dodaylightcycle false',
    'weather clear', 'gamerule doweathercycle false', 'hud @s hide all',
    'fill -13 63 -12 14 63 16 smooth_stone', 'fill -8 64 -3 9 70 -3 gray_concrete'
  ]) p.runCommand(cmd);
  p.teleport({ x: 0.5, y: 64, z: -8.5 });
  p.runCommand('camera @s set minecraft:free pos 0.0 67.8 5.0 facing 0.0 65.3 0.5');
  ready = true;
  log('ready');
}
async function set(p, op) {
  clear();
  await wait(3);
  const turn = ['turn', 'trim', 'leaves'].includes(op);
  const kind = op === 'mob' ? 'minecraft:husk' : 'minecraft:armor_stand';
  for (const [i, key] of layouts[op].entries()) {
    const point = { x: -3 + i * 2, y: 64, z: 0.5 };
    const body = p.dimension.spawnEntity(kind, point);
    const yaw = turn ? [0, 90, 180, -90][i] : 0;
    stands.push({ body, key, yaw, point });
    body.setRotation({ x: 0, y: yaw });
  }
  await wait(5);
  const data = [];
  for (const { body, key, yaw } of stands) {
    const name = 'aw:leafmask_' + key;
    const put = body.runCommand('replaceitem entity @s slot.armor.head 0 ' + name).successCount;
    data.push([key, yaw, put]);
  }
  await wait(12);
  for (const [i, { body, key }] of stands.entries()) {
    let exact;
    try {
      exact = body.runCommand('testfor @s[hasitem={item=aw:leafmask_' + key + ',location=slot.armor.head}]').successCount;
    } catch { exact = -1; }
    data[i].push(exact);
  }
  log(op, kind, data);
}
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:leafmask' || busy || !(e.sourceEntity instanceof Player)) return;
  const op = e.message, p = e.sourceEntity;
  busy = true;
  try {
    if (op === 'start') { prep(p); return; }
    if (!ready) return;
    if (Object.hasOwn(layouts, op)) await set(p, op);
    else if (op === 'flush') for (let i = 0; i < 42; i++) log('padding', '-'.repeat(140));
    else if (op === 'clear') {
      clear();
      p.runCommand('camera @s clear');
      p.runCommand('hud @s reset');
      ready = false;
    }
  } catch (err) { log('failed', op, String(err).split('\n')[0]); }
  finally { busy = false; }
});
