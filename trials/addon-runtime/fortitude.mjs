import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { bp, rp, makeRange, exportRange } from './aftermark.mjs';

export const sensors = {
  target: null, cut: { damage_modifier: -3, deals_damage: 'yes' },
  half: { damage_multiplier: 0.5, deals_damage: 'yes' }, immune: { deals_damage: 'no' }
};
export function files(demo = false) {
  const entry = demo ? 'fortitude.js' : 'fortitude-lab.js';
  const { actor, put, entries } = makeRange('Fortitude', entry);
  for (const script of [entry, 'fortitude-hit.js'])
    put(bp + 'scripts/' + script, readFileSync(new URL(script, import.meta.url)));
  for (const path of [bp + 'manifest.json', rp + 'manifest.json']) {
    const manifest = JSON.parse(entries[path]);
    manifest.header.description = 'Compare health and canceled hits on temporary practice targets.';
    put(path, manifest);
  }
  delete entries[rp + 'models/entity/fortitude_bolt.geo.json'];
  for (const [kind, sensor] of Object.entries(sensors)) {
    if (demo && !['target', 'cut'].includes(kind)) continue;
    const components = {
      'minecraft:health': { value: 20, max: 20 }, 'minecraft:physics': { has_gravity: false },
      'minecraft:collision_box': { width: 0.5, height: 1.8 },
      'minecraft:variant': { value: 0 }, 'minecraft:transient': {}, 'minecraft:nameable': { always_show: true },
      'minecraft:type_family': { family: ['aw_fortitude'] },
      'minecraft:timer': { time: { min: 60, max: 60 }, looping: false, time_down_event: { event: 'aw:expired', target: 'self' } }
    };
    if (sensor) components['minecraft:damage_sensor'] = { triggers: [{ cause: 'all', ...sensor }] };
    actor(kind, { format_version: '1.26.70', 'minecraft:entity': {
      description: { is_summonable: true, is_spawnable: false },
      components, component_groups: { 'aw:remove': { 'minecraft:instant_despawn': {} } },
      events: { 'aw:expired': { add: { component_groups: ['aw:remove'] } } }
    } }, true);
  }
  return entries;
}

export function generate(out, demo = false) { exportRange(files(demo), 'Fortitude', out, demo); }
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2] || ![undefined, 'lab', 'demo'].includes(process.argv[3]) || process.argv.length > 4)
    throw Error('Use fortitude.mjs new-folder [lab] or Fortitude.mcaddon demo');
  generate(process.argv[2], process.argv[3] === 'demo');
}
