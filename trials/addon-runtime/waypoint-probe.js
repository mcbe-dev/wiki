import { HudElement, HudVisibility, system } from '@minecraft/server';

/** @typedef {import('@minecraft/server').Player} Player */
const hotbar = HudElement.Hotbar;
const cross = HudElement.Crosshair;

/** @param {Player} player @param {string} phase */
function sample(player, phase) {
  if (!player.isValid) return;
  const display = player.onScreenDisplay;
  const hidden = display.getHiddenHudElements();
  const forced = Array.from({ length: 13 }, (_, i) => i).filter(i => display.isForcedHidden(i));
  console.warn('AW-WAY ' + JSON.stringify({
    tick: system.currentTick, phase, hidden, forced,
    hotbar: display.isForcedHidden(hotbar), cross: display.isForcedHidden(cross),
  }));
}

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity, message }) => {
  if (id !== 'aw:way' || sourceEntity?.typeId !== 'minecraft:player') return;
  if (!/^[a-zA-Z0-9:-]{1,22}$/.test(message)) return;
  const player = /** @type {Player} */ (sourceEntity);
  const display = player.onScreenDisplay;
  const token = message.split('-')[0];
  if (token === 'send' || token === 'flash') {
    display.setTitle(message.slice(token.length + 1), {
      fadeInDuration: 0, stayDuration: token === 'send' ? 1200 : 20, fadeOutDuration: 0,
    });
  }
  if (token === 'erase') display.setTitle('');
  if (token === 'hide' || token === 'show') {
    display.setHudVisibility(token === 'hide' ? HudVisibility.Hide : HudVisibility.Reset, [hotbar, cross]);
  }
  sample(player, message);
  system.runTimeout(() => sample(player, message + '-later'), 4);
});
