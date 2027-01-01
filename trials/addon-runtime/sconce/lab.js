import { BlockTypes, Player, system, world } from '@minecraft/server';

const names = ['minecraft:stone', 'minecraft:glowstone', 'sconce:one', 'sconce:two',
  'sconce:deep', 'sconce:seven', 'sconce:off', 'sconce:newer', 'minecraft:air'];
const wait = ticks => new Promise(resolve => system.runTimeout(() => resolve(undefined), ticks));
const point = x => ({ x, y: 132, z: 0 });
const measurements = new Map();
let busy = false, ready = false;
function show(p, id) {
  const b = p.dimension.getBlock(point(0));
  if (!b || !BlockTypes.get(id)) throw Error('Unregistered ' + id);
  b.setType(id);
}
function line(p, data) {
  const value = 'Sconce ' + JSON.stringify(data);
  p.sendMessage(value);
  console.warn(value);
}
function read(p) {
  const blocks = [0, 1, 2, 3].map(i => p.dimension.getBlock(point(i)));
  return [blocks[0].typeId, blocks.map(b => b.getLightLevel()), blocks.map(b => b.getSkyLightLevel())];
}
async function sample(p, id, frame) {
  if (!BlockTypes.get(id)) return line(p, ['missing', id]);
  show(p, id);
  const tick = system.currentTick;
  const rows = [];
  for (const dt of [0, 1, 4, 15]) {
    if (dt) await wait(dt);
    rows.push([system.currentTick - tick, ...read(p)]);
  }
  measurements.set(id, rows);
  line(p, [frame ? 'view' : 'sample', id, rows]);
  if (frame) {
    const [, name, total, sky] = rows[3];
    p.onScreenDisplay.setActionBar(name + '   |   Light  ' + total.join('  ') + '   |   Sky  ' + sky.join('  '));
  }
}
async function run(p, op) {
  if (world.getAllPlayers().length !== 1 || p.getGameMode() !== 'Creative' ||
      p.dimension.id !== 'minecraft:overworld') return;
  if (op === 'start' && !ready) {
    for (let x = -6; x <= 6; x++) for (let y = 130; y <= 137; y++) for (let z = -6; z <= 6; z++)
      if (!p.dimension.getBlock({ x, y, z })?.isAir) throw Error('Need loaded empty test space');
    p.runCommand('fill -6 130 -6 6 137 6 smooth_stone hollow');
    p.runCommand('camera @s set minecraft:free pos 0.5 134 -4 facing 0.5 132.5 0.5');
    ready = true;
    await wait(20);
    for (const id of names) await sample(p, id, false);
    line(p, ['done', measurements.size]);
  } else if (ready && op === 'clear') {
    p.runCommand('camera @s clear');
  } else if (ready && names.includes(op)) {
    await sample(p, op, true);
  }
}
system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'sconce:lab' || !(e.sourceEntity instanceof Player) || busy) return;
  const p = e.sourceEntity;
  busy = true;
  run(p, e.message).catch(err => line(p, ['error', String(err)])).finally(() => { busy = false; });
});
