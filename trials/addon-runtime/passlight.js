import { Difficulty, GameMode, Player, system, world } from '@minecraft/server';
import { protects } from './passlight-filter.js';

const hp = e => e?.isValid ? e.getComponent('minecraft:health')?.currentValue : undefined;
let active;
function clear() {
  const row = active;
  active = undefined;
  if (row) for (const e of [row.shot, row.gun, row.mark]) if (e?.isValid) e.remove();
}

world.beforeEvents.entityHurt.subscribe(e => {
  const row = active;
  if (!row || e.damageSource.damagingProjectile?.id !== row.shot?.id || !row.shot) return;
  if (e.hurtEntity.id === row.mark.id) return;
  // Protect bystanders and stop the comparison if the player removed the tag in flight.
  if (e.hurtEntity.id !== row.player.id || !protects(e)) {
    e.cancel = true;
    row.interrupted = true;
    return;
  }
  row.contacts++;
  if (row.mode === 'cancel') e.cancel = true;
  else e.damage = 0;
});

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:passlight' || !(e.sourceEntity instanceof Player)) return;
  const player = e.sourceEntity;
  if (e.message === 'clear' && active?.player.id === player.id) { clear(); return; }
  if (active || !['cancel', 'zero'].includes(e.message)) return;
  if (world.getAllPlayers().length !== 1 || world.getDifficulty() !== Difficulty.Normal ||
      player.getGameMode() !== GameMode.Survival || !player.hasTag('aw_passlight') ||
      !player.isOnGround || (hp(player) ?? 0) < 8) {
    player.sendMessage('Use Normal Survival alone. Stand on level ground with 8+ HP and /tag @s add aw_passlight.');
    return;
  }
  const d = player.dimension, { x, y, z } = player.location;
  const at = (dx, dy = 0) => ({ x: x + dx, y: y + dy, z });
  const row = active = { player, mode: e.message, contacts: 0, interrupted: false,
    gun: undefined, mark: undefined, shot: undefined };
  system.runTimeout(() => { if (active === row) clear(); }, 200);
  row.gun = d.spawnEntity('aw:passlight_gun', at(-5));
  row.mark = d.spawnEntity('aw:passlight_mark', at(7));
  row.gun.setRotation({ x: 0, y: -90 });
  row.mark.setRotation({ x: 0, y: 90 });
  system.runTimeout(() => {
    if (row !== active || !player.isValid || !row.gun.isValid || !row.mark.isValid ||
        !player.hasTag('aw_passlight') || world.getAllPlayers().length !== 1) return;
    row.shot = d.spawnEntity('aw:passlight_bolt', at(-4, 1));
    const projectile = row.shot.getComponent('minecraft:projectile');
    projectile.owner = row.gun;
    projectile.shoot({ x: 0.7, y: 0, z: 0 });
  }, 3);
  system.runTimeout(() => {
    if (row !== active || !player.isValid || !row.mark.isValid || !row.gun.isValid) return;
    const action = row.mode === 'cancel' ? 'cancel' : 'damage = 0';
    const status = !row.contacts || row.interrupted ? '§cRetry' : '§b' + action + ' x' + row.contacts;
    row.gun.nameTag = status + '\n§fPlayer ' + hp(player);
    row.mark.nameTag = '§fTarget ' + hp(row.mark) + ' / 40';
    player.sendMessage('Passlight   ' + status + '§r    Player ' + hp(player) + '    Target ' + hp(row.mark) + ' / 40');
  }, 30);
});
