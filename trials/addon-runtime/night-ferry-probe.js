import { InputPermissionCategory as Input, system, world } from '@minecraft/server';
import { install, marker } from './night-ferry.js';

/** @typedef {import('@minecraft/server').Player} Player */
const checks = [Input.Camera, Input.MoveForward, Input.MoveBackward, Input.MoveLeft, Input.MoveRight, Input.Jump,
  Input.Sneak, Input.Movement, Input.LateralMovement, Input.Mount, Input.Dismount];
/** @type {Array<Record<string, unknown>>} */
const lines = [];

/** @param {Player | undefined} p @param {string} phase @param {string} [detail] */
function trace(p, phase, detail) {
  /** @type {Record<string, unknown>} */
  const row = { tick: system.currentTick, phase, detail };
  if (p?.isValid) {
    const pos = p.location;
    const rot = p.getRotation();
    row.bits = checks.map(c => Number(p.inputPermissions.isPermissionCategoryEnabled(c))).join('');
    row.mask = p.getDynamicProperty(marker) ?? null;
    row.xyz = [pos.x, pos.y, pos.z].map(v => +v.toFixed(3));
    row.angles = [rot.x, rot.y].map(v => +v.toFixed(2));
  }
  lines.push(row);
  console.warn('AW-FERRY ' + JSON.stringify(row));
}

let first = true;
system.runInterval(() => {
  if (!first) return;
  const p = world.getAllPlayers()[0];
  if (!p) return;
  first = false;
  trace(p, 'first');
}, 1);
world.afterEvents.playerSpawn.subscribe(({ player }) => trace(player, 'before-spawn'));
const ferry = install(trace);
world.afterEvents.playerSpawn.subscribe(({ player }) => trace(player, 'after-spawn'));
world.afterEvents.playerButtonInput.subscribe(e => trace(e.player, 'input', e.button + '-' + e.newButtonState));
world.afterEvents.playerInputPermissionCategoryChange.subscribe(e => {
  trace(e.player, 'change', String(e.category) + '-' + Number(e.enabled));
});

system.afterEvents.scriptEventReceive.subscribe(({ sourceEntity, id, message }) => {
  if (id !== 'aw:deck' || sourceEntity?.typeId !== 'minecraft:player') return;
  const p = /** @type {Player} */ (sourceEntity);
  const permit = p.inputPermissions;
  if (message === 'long') ferry.open(p, 600, 1200);
  if (message === 'short') ferry.open(p, 15, 120);
  if (message === 'normal') {
    for (const c of checks) permit.setPermissionCategory(c, true);
  }
  if (message === 'prior') {
    for (const c of [Input.MoveLeft, Input.Jump, Input.Camera]) permit.setPermissionCategory(c, false);
  }
  if (message === 'group') permit.setPermissionCategory(Input.Movement, false);
  if (message === 'lateral') permit.setPermissionCategory(Input.LateralMovement, false);
  if (message === 'dump') {
    for (const row of lines.splice(0)) world.sendMessage('AW-FERRY ' + JSON.stringify(row));
    return;
  }
  if (/^[a-z0-9-]{1,30}$/.test(message)) trace(p, 'read', message);
});
