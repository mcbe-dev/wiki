import { world } from '@minecraft/server';

const targets = new Set(['aw:fortitude_target', 'aw:fortitude_cut',
  'aw:fortitude_half', 'aw:fortitude_immune']);

export function sampleHit(dummy, input, cause) {
  if (!dummy?.isValid || !targets.has(dummy.typeId) ||
      !Number.isFinite(input) || input <= 0) return;
  const health = dummy.getComponent('minecraft:health');
  const start = health.currentValue, max = health.effectiveMax;
  const id = dummy.id, signal = world.beforeEvents.entityHurt;
  const values = [];
  const listener = event => {
    if (event.hurtEntity.id !== id) return;
    values.push([event.damage, event.cancel]);
    event.cancel = true;
  };
  let applied;
  signal.subscribe(listener);
  try {
    applied = dummy.applyDamage(input, { cause });
  } finally {
    signal.unsubscribe(listener);
  }
  const end = dummy.isValid ? health.currentValue : null;
  const [damage, priorCancel] = values.length === 1 ? values[0] : [null, null];
  const valid = start === end && priorCancel === false && Number.isFinite(damage) && damage > 0;
  return { start, max, end, damage, priorCancel, applied,
    estimate: valid ? start * input / damage : null };
}
