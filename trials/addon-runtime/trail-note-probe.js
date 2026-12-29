import { system, world } from '@minecraft/server';
import { uiManager } from '@minecraft/server-ui';
import { install } from './trail-note.js';

/** @typedef {import('@minecraft/server').Player} Player */
const variant = 'TRIAL_VARIANT';
/** @type {Array<Record<string, unknown>>} */
const recent = [];
/** @type {string | undefined} */
let stage;
let samples = 0;
let moving = 0;

/** @param {Player} p @param {string} phase @param {string} [detail] */
function trace(p, phase, detail) {
  const { x, y, z } = p.location;
  const r = p.getRotation();
  const row = {
    variant, tick: system.currentTick, phase, detail, stage, slot: p.selectedSlotIndex + 1,
    xyz: [x, y, z].map(v => +v.toFixed(3)), look: [r.x, r.y].map(v => +v.toFixed(2)),
    ...(phase === 'stop' ? { samples, moving } : {}),
  };
  console.warn('AW-TRAIL ' + JSON.stringify(row));
  recent.push(row);
  if (recent.length > 8) recent.shift();
}
const note = install(trace);
world.afterEvents.playerSpawn.subscribe(({ player }) => trace(player, 'spawn'));
world.afterEvents.playerHotbarSelectedSlotChange.subscribe(({ player }) => trace(player, 'slot'));
world.afterEvents.playerButtonInput.subscribe(e => trace(e.player, 'button', e.button + '-' + e.newButtonState));
system.runInterval(() => {
  if (!stage) return;
  const p = world.getAllPlayers()[0];
  if (!p) return;
  const input = p.inputInfo.getMovementVector();
  if (input.x !== 0 || input.y !== 0) moving++;
  samples++;
}, 1);

system.afterEvents.scriptEventReceive.subscribe(({ sourceEntity, id, message }) => {
  if (id !== 'aw:trail' || sourceEntity?.typeId !== 'minecraft:player') return;
  const p = /** @type {Player} */ (sourceEntity);
  if (message === 'peek') {
    for (const row of recent) p.sendMessage('AW-TRAIL ' + JSON.stringify(row));
  } else if (message === 'open') {
    void note.show(p, true);
  } else if (message === 'close') {
    uiManager.closeAllForms(p);
    trace(p, 'close-request');
  } else if (message.startsWith('start-')) {
    stage = message.slice(6, 35);
    samples = moving = 0;
    trace(p, 'start');
  } else if (message === 'stop') {
    trace(p, 'stop');
    stage = undefined;
  } else if (/^[a-z0-9-]{1,30}$/.test(message)) {
    trace(p, 'note', message);
  }
});
