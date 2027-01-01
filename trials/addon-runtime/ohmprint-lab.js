import { GameMode, ItemStack, Player, EquipmentSlot, system, world } from '@minecraft/server';
import { aimed } from './ohmprint.js';
import { signal } from './ohmprint-probe.js';

const log = (...row) => console.warn('[ohmprint] ' + JSON.stringify([system.currentTick, ...row]));
const wait = ticks => new Promise(resolve => system.runTimeout(() => resolve(undefined), ticks));
const at = (x, z, y = 64) => ({ x, y, z });
let busy = false, ready = false;
const main = p => p.getComponent('minecraft:equippable');
const equip = (p, state) => main(p).setEquipment(EquipmentSlot.Mainhand, state ? new ItemStack('aw:ohmprint') : undefined);
const cells = p => aimed(p).map(({ block, n }) => [block.x, block.z, n]);

async function prepare(p) {
  p.setGameMode(GameMode.Creative);
  world.gameRules.doMobSpawning = false;
  world.gameRules.sendCommandFeedback = false;
  for (const cmd of ['time set noon', 'gamerule dodaylightcycle false', 'weather clear', 'gamerule doweathercycle false',
    'gamerule randomtickspeed 0', 'hud @s hide all', 'fill -13 63 -12 14 63 16 smooth_stone',
    'fill -10 63 -2 9 63 2 white_concrete', 'fill -8 64 0 7 64 0 redstone_wire',
    'fill -12 64 -8 -12 64 7 redstone_wire', 'setblock -12 64 -9 redstone_block',
    'fill -8 64 5 7 64 5 redstone_wire', 'setblock -9 64 5 redstone_block',
    'setblock -3 64 5 air', 'setblock 4 64 5 air', 'setblock 0 64 6 redstone_wire']) p.runCommand(cmd);
  p.teleport(at(0.5, 3.5), { rotation: { x: 28, y: 180 } });
  p.runCommand('camera @s set minecraft:free pos 0 71.6 2.4 facing 0 64 0.5');
  equip(p, false);
  await wait(25);
  ready = true;
  log('ready');
}

function snapshot(p, phase) {
  const wires = [], power = [];
  for (let x = -8; x < 8; x++) {
    const b = p.dimension.getBlock(at(x, 0));
    wires.push(signal(b));
    power.push(b.getRedstonePower());
  }
  const cast = includePassableBlocks => {
    const hit = p.getBlockFromViewDirection({ includePassableBlocks, maxDistance: 8 });
    const b = hit?.block;
    return b ? [b.typeId, b.x, b.y, b.z] : null;
  };
  log(phase, wires, power, cells(p), cast(false), cast(true),
    main(p).getEquipment(EquipmentSlot.Mainhand)?.typeId ?? null);
}
async function test(p, phase) {
  equip(p, false);
  const source = enabled => enabled ? 'minecraft:redstone_block' : 'minecraft:air';
  p.dimension.getBlock(at(-9, 0)).setType(source(phase === 'forward' || phase === 'both'));
  p.dimension.getBlock(at(8, 0)).setType(source(phase === 'reverse' || phase === 'both'));
  await wait(20);
  snapshot(p, phase + '/before');
  equip(p, true);
  await wait(15);
  snapshot(p, phase + '/held');
  equip(p, false);
  await wait(15);
  snapshot(p, phase + '/after');
}
async function pose(p, key) {
  const [location, yaw] = ({
    x: [at(0.5, 3.5), 180], z: [at(-8.5, 0.5), 90],
    gap: [at(0.5, 8.5), 180], miss: [at(0.5, 11.5), 180]
  })[key];
  p.teleport(location, { rotation: { x: 28, y: yaw } });
  equip(p, true);
  await wait(14);
  snapshot(p, key);
}

system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:ohmprint' || busy || !(e.sourceEntity instanceof Player)) return;
  const p = e.sourceEntity;
  const op = e.message;
  busy = true;
  try {
    if (op === 'start') { await prepare(p); return; }
    if (!ready) return;
    if (op === 'run') {
      for (let i = 0; i < 2; i++) {
        await pose(p, 'x');
        for (const phase of ['forward', 'reverse', 'both', 'off']) await test(p, phase);
        for (const key of ['z', 'gap', 'miss']) await pose(p, key);
        log('done', i + 1);
      }
      await pose(p, 'x');
    } else if (['x', 'z', 'gap', 'miss'].includes(op)) await pose(p, op);
    else if (op === 'read') snapshot(p, 'read');
    else if (op === 'flush') for (let i = 0; i < 44; i++) log('padding', '-'.repeat(120));
    else if (op === 'clear') {
      equip(p, false);
      p.runCommand('camera @s clear');
      p.runCommand('hud @s reset');
      ready = false;
    }
  } catch (err) { log('failed', String(err).split('\n')[0]); }
  finally { busy = false; }
});
