import { BlockTypes, system, world } from '@minecraft/server';
import { chart } from './chart.js';

const wait = n => new Promise(resolve => system.runTimeout(resolve, n));
const log = (kind, data) => console.warn('AW lumen ' + JSON.stringify({ kind, ...data }));
let room, busy = false, clearAt = 0;
const pos = (x, y, z) => ({ x: room.x + x, y: room.y + y, z: room.z + z });
const cell = (x, y, z) => room.d.getBlock(pos(x, y, z));
const numbers = p => [p.x, p.y, p.z].join(' ');

function view(p) {
  p.runCommand('camera @s set minecraft:free pos ' + numbers(pos(0.5, 5, 0.5)) + ' rot 0 0');
}

function build(p) {
  if (room || world.getAllPlayers().length !== 1 || p.getGameMode() !== 'Creative') {
    throw Error('Use a fresh single-player Creative world.');
  }
  const at = p.location;
  const test = { d: p.dimension, x: Math.floor(at.x), y: Math.floor(at.y) + 8, z: Math.floor(at.z), player: p.id };
  for (let x = -12; x <= 12; x++) for (let z = -3; z <= 12; z++) for (let y = 0; y <= 10; y++) {
    if (!test.d.getBlock({ x: x + test.x, y: y + test.y, z: z + test.z })?.isAir) throw Error('Need empty air above a flat world.');
  }
  room = test;
  const box = [pos(-12, 0, -3), pos(12, 10, 12)].map(numbers).join(' ');
  p.runCommand('fill ' + box + ' minecraft:light_gray_concrete hollow');
  for (let x = -11; x <= 11; x++) for (let z = -2; z <= 11; z++) {
    cell(x, 0, z).setType((x % 3 === 0 || z % 3 === 0) ? 'minecraft:gray_concrete' : 'minecraft:cyan_terracotta');
  }
  p.teleport(pos(0.5, 1, -1.5), { rotation: { x: 0, y: 0 } });
  room.badge = room.d.spawnEntity('lumen:indicator', pos(8.5, 4.25, 10.5));
  room.badge.setRotation({ x: 0, y: 0 });
  room.bulb = BlockTypes.get('minecraft:light_block_15')?.id ?? 'minecraft:sea_lantern';
  log('room', { bulb: room.bulb, mode: p.getGameMode() });
}

function lights(action) {
  const day = action === 'day' || action === 'open';
  for (let x = -11; x <= 11; x++) for (let z = -2; z <= 11; z++) {
    const roof = cell(x, 10, z);
    if (roof.isAir !== day) roof.setType(day ? 'minecraft:air' : 'minecraft:light_gray_concrete');
  }
  const tiles = ['plates', 'open'].includes(action);
  for (const [x, id] of [[2, 'lumen:zero'], [-2, 'lumen:hot']]) {
    cell(x, 4, 10).setType(tiles ? id : 'minecraft:air');
  }
  const bulb = ['lamp', 'lit'].includes(action);
  cell(0, 3, 10).setType(bulb ? room.bulb : 'minecraft:air');
}

const sample = () => [[0, 3, 10], [0, 3, 11], [0, 1, 10], [2, 1, 10], [0, 5, 10]].map(point => {
  const b = cell(...point);
  return [b.getLightLevel(), b.getSkyLightLevel()];
});

function draw(action) {
  let count = 0;
  const at = (name, x, y) => {
    room.d.spawnParticle('lumen:' + name, pos(x + 0.5, y, 10.5));
    count++;
  };
  if (['matrix', 'ramp', 'day'].includes(action)) {
    const table = action === 'ramp' ? chart.ramp : chart.matrix;
    table.forEach((row, r) => row.forEach((id, c) => at(id, ((row.length - 1) / 2 - c) * 2.2, 8.5 - r)));
  } else if (action === 'parade') {
    chart.demos.forEach((id, i) => at(id, (2.5 - i) * 2.5, 5));
  } else if (chart.demos.includes(action)) {
    at(action, 0, 3.5);
  } else if (action === 'lit') {
    at('ember', 0, 3.5);
  }
  return count;
}

system.afterEvents.scriptEventReceive.subscribe(async ({ id, message, sourceEntity: p }) => {
  if (id !== 'lumen:room' || p?.typeId !== 'minecraft:player' || busy) return;
  busy = true;
  const action = message.trim();
  try {
    if (action === 'build') build(p);
    if (!room || p.id !== room.player || p.dimension.id !== room.d.id) throw Error('Build the room first.');
    if (action === 'finish') {
      p.runCommand('camera @s clear');
      if (room.badge?.isValid) room.badge.remove();
      lights('blank');
      log('finish', { cleared: true });
      return;
    }
    if (action === 'view') return view(p);
    if (!['build', 'open', 'plates', 'blank', 'lamp', 'lit', 'matrix', 'day', 'ramp', 'parade', ...chart.demos].includes(action)) {
      throw Error('Unknown view.');
    }
    if (system.currentTick < clearAt) throw Error('Let the previous particles expire.');
    view(p);
    lights(action === 'build' ? 'open' : action);
    await wait(24);
    const before = sample();
    const count = draw(action);
    if (count) clearAt = system.currentTick + 340;
    await wait(36);
    log('view', { action, count, before, after: sample() });
    p.sendMessage('Lumen ready ' + action);
  } catch (error) {
    log('error', { action, error: String(error) });
    p.sendMessage(String(error));
  } finally {
    busy = false;
  }
});
