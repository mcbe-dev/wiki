import { caster, choice } from './cast.mjs';
import { properties, rgb, rgba, opaque, status, tint, colorsAtStart } from './rows.mjs';

export const alternate = [227, 53, 149, 255];
export const swaps = [
  [255, 0, 0],
  [0, 255, 0],
  [0, 0, 255],
  [255, 161, 21],
  [32, 190, 255],
  [177, 89, 255],
  [255, 0, 0],
  [0, 255, 0],
  [0, 0, 255],
  [255, 161, 21],
  [32, 190, 255],
  [177, 89, 255],
].map((rgb, i) => ({ id: 'light_' + i, rgb, input: [...rgb, 255], x: 0.5 + (i - 5.5) * 1.55, cast: i < 6 }));

export function dual(s, demo = false) {
  const data = caster(s, demo);
  const root = data['minecraft:entity'];
  const goal = root.components['minecraft:behavior.summon_entity'];
  root.description.properties['gleam:alternate'] = { type: 'bool', default: false, client_sync: true };
  for (const [id, event] of Object.entries(root.events)) {
    if (event.set_property) event.set_property['gleam:alternate'] = id === 'gleam:rose';
  }
  goal.summon_choices = [false, true].map((alt) => {
    const spell = choice(alt ? { ...s, id: s.id + '_rose', input: alternate } : s);
    spell.sequence[0].base_delay = 3;
    return {
      ...spell,
      filters: { test: 'bool_property', subject: 'self', domain: 'gleam:alternate', value: alt },
    };
  });
  return data;
}

export const safe = tint.map((q) => 'q.is_alive ? ' + q + ' : 0');
export function dualRows() {
  return [
    { id: 'live', color: opaque },
    { id: 'gated', color: [...rgb, 'q.is_casting'] },
    { id: 'steady', color: rgba, steady: true },
    { id: 'stored', color: [...safe, 1] },
    { id: 'static', ...colorsAtStart },
    { id: 'state', color: status },
    {
      id: 'restore',
      color: [...properties.map((_, i) => 'q.is_casting ? ' + rgb[i] + ' : (' + safe[i] + ')'), 1],
    },
    { id: 'long', color: [...properties.map((k) => 'query.spellcolor.' + k), 1] },
  ];
}

export function syntaxRows() {
  return [
    { id: 'rgba', color: rgba },
    { id: 'struct', color: 'query.spellcolor' },
    { id: 'three', color: rgb },
    { id: 'scaled', color: [...rgb.map((q) => q + '*255'), 1] },
    { id: 'divided', color: [...rgb.map((q) => q + '/255'), 1] },
    { id: 'casting', color: status },
    { id: 'opaque', color: opaque },
    { id: 'wrong', color: ['q.spellcolor.a', 'q.spellcolor.r', 'q.spellcolor.g', 'q.spellcolor.b'] },
  ];
}
