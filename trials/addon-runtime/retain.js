import { system, world } from '@minecraft/server';
import { ModalFormData } from '@minecraft/server-ui';

const key = 'aw:retain';
function log(player, op, extra = {}) {
  console.warn('AW ' + JSON.stringify({ pack: 'retain', tick: system.currentTick, op,
    value: player.getDynamicProperty(key) ?? null, ...extra }));
}
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (initialSpawn) log(player, 'spawn');
});
system.afterEvents.scriptEventReceive.subscribe(async ({ id, sourceEntity }) => {
  if (id !== 'aw:retain' || sourceEntity?.typeId !== 'minecraft:player') return;
  const player = /** @type {import('@minecraft/server').Player} */ (sourceEntity);
  const defaultValue = player.getDynamicProperty(key) === true;
  log(player, 'show', { defaultValue });
  const response = await new ModalFormData().title('AW stored setting')
    .toggle('Keep enabled', { defaultValue }).submitButton('Save').show(player);
  if (response.canceled) {
    log(player, 'cancel', { reason: response.cancelationReason });
    return;
  }
  const value = response.formValues?.[0];
  if (typeof value !== 'boolean') throw Error('Expected a toggle');
  player.setDynamicProperty(key, value);
  log(player, 'save', { submitted: value });
});
