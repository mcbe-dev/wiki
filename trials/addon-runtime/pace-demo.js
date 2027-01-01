import { register } from './step.js';

register((player, input, force) => {
  if (!force) {
    player.onScreenDisplay.setActionBar('Compass Step  |  Move first');
    return;
  }
  player.applyKnockback(force, 0.15);
  const signed = n => (n >= 0.005 ? '+' : '') + (Math.abs(n) < 0.005 ? 0 : n).toFixed(2);
  player.onScreenDisplay.setActionBar('Compass Step  |  X ' + signed(force.x) + '   Z ' + signed(force.z));
});
