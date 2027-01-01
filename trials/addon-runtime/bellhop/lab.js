// Disposable flat worlds only. This fixture clears the test inventory and changes blocks.
import { EquipmentSlot, GameMode, ItemStack, Player, system, world } from '@minecraft/server';
import { face, pad } from './route.js';

const xyz = p => [p.x, p.y, p.z].map(v => Math.round(v * 1000) / 1000);
const row = (p, ...data) => p.sendMessage('BH ' + JSON.stringify([system.currentTick, ...data]));
const inv = p => p.getComponent('minecraft:inventory').container;
const point = (y, x = 8, z = 8) => ({ x, y, z });
const scene = (p, step) => {
  const d = p.dimension;
  const visuals = d.getEntities({ type: face }).map(a => [
    xyz(a.location), a.getDynamicProperty('bellhop:sample') ?? null,
  ]);
  const bag = inv(p), items = [];
  for (let i = 0; i < bag.size; i++) {
    const stack = bag.getItem(i);
    if (stack) items.push([i, stack.typeId, stack.amount]);
  }
  const at = d.getBlock(point(-60))?.typeId;
  row(p, step, p.getGameMode(), xyz(p.location), p.isOnGround, at, visuals, items);
};
const check = (p, event) => {
  if (p.isValid) row(p, event, xyz(p.location), p.isOnGround, xyz(p.getVelocity()));
};
world.afterEvents.playerButtonInput.subscribe(({ player: p, button, newButtonState }) => {
  row(p, 'input', button, newButtonState, xyz(p.location), p.isOnGround);
  if (newButtonState !== 'Pressed') return;
  for (const n of [2, 8, 21]) system.runTimeout(() => check(p, 't' + n), n);
});
world.beforeEvents.playerInteractWithBlock.subscribe(e => {
  if (e.isFirstEvent) row(e.player, 'use', e.block.typeId, e.itemStack?.typeId, xyz(e.block.location), e.cancel);
});
world.afterEvents.playerBreakBlock.subscribe(e => {
  if (e.brokenBlockPermutation.type.id === pad) row(e.player, 'break', xyz(e.block.location));
});
system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity;
  if (e.id !== 'bellhop:lab' || !(p instanceof Player) || world.getAllPlayers().length !== 1) return;
  const [cmd, arg] = e.message.split(' ');
  const d = p.dimension, field = inv(p);
  const put = (y, id, x = 8, z = 8) => d.getBlock({ x, y, z }).setType(id);
  const probe = () => d.getEntities({ type: 'bellhop:probe' })[0];
  try {
    if (cmd === 'start') {
      p.setGameMode(GameMode.Survival);
      p.runCommand('time set noon');
      p.runCommand('gamerule dodaylightcycle false');
      p.runCommand('weather clear');
      p.runCommand('difficulty peaceful');
      p.runCommand('gamerule sendcommandfeedback false');
      field.clearAll();
      ['minecraft:diamond_block', 'bellhop:tile', 'minecraft:shears', 'minecraft:bookshelf',
        'minecraft:white_concrete', 'minecraft:brick_block', 'minecraft:oak_log', 'minecraft:diamond_pickaxe',
        'bellhop:pad'].forEach((id, i) => field.setItem(i, new ItemStack(id, i === 8 ? 2 : 1)));
      for (const y of [-60, -54, -48]) {
        for (let x = 6; x <= 10; x++) for (let z = 7; z <= 10; z++) {
          put(y, y === -60 ? 'minecraft:smooth_stone' : (y === -54 ? 'minecraft:birch_planks' : 'minecraft:stone_bricks'), x, z);
        }
        put(y, pad);
      }
      for (const y of [-59, -58, -53, -52, -47, -46]) put(y, 'minecraft:air');
      view(p);
    } else if (cmd === 'floor') {
      const y = Number(arg);
      if (![-60, -54, -48].includes(y)) return;
      p.teleport({ x: 8.5, y: y + 1, z: 8.5 }, { rotation: { x: 40, y: 0 } });
    } else if (cmd === 'view') {
      view(p);
    } else if (cmd === 'replace') {
      put(-60, arg === 'pad' ? pad : 'minecraft:air');
    } else if (cmd === 'jam') {
      put(-52, arg === 'on' ? 'minecraft:stone' : 'minecraft:air');
    } else if (cmd === 'size') {
      const factor = Number(arg);
      if (!(factor >= -0.5 && factor <= 1.5)) return;
      const actor = probe();
      actor.setProperty('bellhop:zoom', factor);
      system.runTimeout(() => row(p, 'scale', actor.getProperty('bellhop:zoom'), xyz(actor.location)), 3);
      return;
    } else if (cmd === 'compare') {
      // Keep a real block at the same distance and a simple background behind both.
      for (let x = 14; x <= 23; x++) for (let y = -60; y <= -54; y++) {
        put(y, 'minecraft:black_concrete', x, 11);
      }
      put(-59, 'minecraft:diamond_block', 16, 8);
      p.teleport({ x: 18.5, y: -60, z: 2.5 }, { rotation: { x: 1, y: 0 } });
      const actor = probe() ?? d.spawnEntity('bellhop:probe', { x: 20.5, y: -59, z: 8.5 });
      const equipment = actor.getComponent('minecraft:equippable');
      const ok = equipment?.setEquipment(EquipmentSlot.Mainhand, new ItemStack('minecraft:diamond_block'));
      if (!ok) actor.runCommand('replaceitem entity @s slot.weapon.mainhand 0 minecraft:diamond_block 1');
      row(p, 'equipped', Boolean(equipment), ok ?? null, actor.getProperty('bellhop:zoom'));
    } else if (cmd === 'fit') {
      probe()?.remove();
      put(-59, pad, 20, 8);
      const anchor = { x: 20.5, y: -59, z: 8.5 };
      const actor = d.getEntities({ type: face, location: anchor, maxDistance: 0.25 })[0] ?? d.spawnEntity(face, anchor);
      const count = actor.runCommand('replaceitem entity @s slot.weapon.mainhand 0 minecraft:diamond_block 1').successCount;
      row(p, 'fit', xyz(actor.location), count);
    } else if (cmd === 'twin') {
      put(-59, 'minecraft:diamond_block', 20, 8);
    } else if (cmd === 'read') {
      scene(p, 'read');
      return;
    } else return;
    system.runTimeout(() => scene(p, cmd), 7);
  } catch (err) {
    row(p, 'error', e.message, String(err).slice(0, 150));
  }
});
function view(p) {
  p.teleport({ x: 8.5, y: -60, z: 5.5 }, { rotation: { x: 12, y: 0 } });
}
