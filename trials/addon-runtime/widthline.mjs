import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { bp, rp, exportRange, files as marker, makeRange } from './aftermark.mjs';

export const variants = {
  absent: { width: null }, zero: { width: 0 }, small: { width: 0.2 }, one: { width: 1 },
  two: { width: 2 }, large: { width: 3 }, scaled: { width: 2, scale: 2 },
  contact: { width: 2, scale: 2, collision: true },
  classic: { width: 2, scale: 2, isolated: false },
  arrow: { width: 2, scale: 2, isolated: false, runtime: 'arrow' },
  source: { width: 2, scale: 2, legacyHit: true },
  pushed: { width: 2, scale: 2, legacyHit: true, collision: true },
  open: { width: 2, scale: 2, legacyHit: true, filter: '' },
  family: { width: 2, scale: 2, legacyHit: true, filter: 'aw_widthline_mark' },
  full: { width: 2, scale: 2, legacyHit: true, filter: 'aw:widthline_dummy' },
  short: { width: 2, scale: 2, legacyHit: true, filter: 'widthline_dummy' },
  still: { width: 2, scale: 2, legacyHit: true, knockback: false },
  named: { width: 2, scale: 2, legacyHit: true, filter: 'minecraft:blaze' },
  pig: { width: 2, scale: 2, legacyHit: true, filter: 'pig' },
  ghost: { width: 2, scale: 2, legacyHit: true, filter: 'aw_widthline_not_real' },
  modern: { width: 2, current: true }, thin: { width: 0.2, current: true }
};

export function projectile(spec) {
  const description = { is_summonable: true, is_spawnable: false };
  if (spec.runtime) description.runtime_identifier = 'minecraft:' + spec.runtime;
  const damage = spec.current ? { min: 3, max: 3 } : 3;
  const impact = spec.legacyHit
    ? { damage, knockback: spec.knockback !== false, filter: spec.filter ?? 'blaze', apply_knockback_to_blocking_targets: true }
    : { damage, knockback: false, destroy_on_hit: true };
  if (spec.filter === '') delete impact.filter;
  const components = {
    'minecraft:type_family': { family: ['aw_widthline_pellet'] },
    'minecraft:scale': { value: spec.scale ?? 1 },
    'minecraft:projectile': { angle_offset: 0, power: 1, gravity: 0, inertia: 1,
      isolated_physics: spec.isolated !== false, on_hit: { impact_damage: impact } },
    'minecraft:physics': { has_collision: !!spec.collision, has_gravity: false }
  };
  if (spec.width !== null) components['minecraft:collision_box'] = { width: spec.width, height: spec.width };
  if (spec.legacyHit) components['minecraft:damage_sensor'] = { triggers: { cause: 'all', deals_damage: 'no' } };
  return { format_version: spec.current ? '1.26.70' : '1.26.0', 'minecraft:entity': { description, components } };
}

export function files(demo = false) {
  const file = demo ? 'widthline.js' : 'widthline-lab.js';
  const { actor, entries, put } = makeRange('Widthline', file);
  put(bp + 'scripts/' + file, readFileSync(new URL(file, import.meta.url)));
  if (demo) {
    const art = marker(true);
    for (const key of Object.keys(entries)) if (key.startsWith(rp) &&
      ![rp + 'manifest.json', rp + 'textures/aw/widthline.png'].includes(key)) delete entries[key];
    for (const color of ['actor', 'block']) {
      const key = rp + 'particles/aftermark_' + color + '.particle.json';
      const particle = JSON.parse(art[key].toString().replaceAll('aftermark', 'widthline'));
      particle.particle_effect.components['minecraft:particle_appearance_billboard'].size = [0.025, 0.025];
      put(key.replaceAll('aftermark', 'widthline'), particle);
    }
  } else {
    for (const [key, spec] of Object.entries(variants)) actor(key, projectile(spec));
    for (const [key, width] of [['dummy', 1], ['slim', 0.6], ['wide', 2], ['flame', 1],
      ['blazelike', 1], ['piglike', 1]]) {
      const description = { is_summonable: true, is_spawnable: false };
      if (key.endsWith('like')) description.runtime_identifier = 'minecraft:' + key.slice(0, -4);
      actor(key, { format_version: '1.26.70', 'minecraft:entity': {
        description,
        components: {
          'minecraft:type_family': { family: [key === 'flame' ? 'blaze' : 'aw_widthline_mark'] },
          'minecraft:persistent': {},
          'minecraft:collision_box': { width, height: 2 }, 'minecraft:health': { value: 40, max: 40 },
          'minecraft:physics': { has_gravity: true, has_collision: true }
        }
      } }, true);
    }
  }
  return entries;
}
export function generate(out, demo = false) { exportRange(files(demo), 'Widthline', out, demo); }
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2] || ![undefined, 'lab', 'demo'].includes(process.argv[3]) || process.argv.length > 4)
    throw Error('Use widthline.mjs new-folder [lab] or Widthline.mcaddon demo');
  generate(process.argv[2], process.argv[3] === 'demo');
}
