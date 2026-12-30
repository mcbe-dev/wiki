import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { actor as fixture } from './shutter.mjs';
import { bp, rp, exportRange, makeRange } from './aftermark.mjs';

export const variants = {};
for (const v of [120, 0, 10, 20, 29, 30, 39, 40, 41, 49, 50, 70]) {
  const version = v === 120 ? '1.21.120' : '1.26.' + v;
  const legacy = v === 120 || v < 50;
  for (const [tag, impact] of Object.entries({
    plain: {}, two: { power_multiplier: 2 }, zero: { power_multiplier: 0 },
    ...(legacy ? {
      off: { semi_random_diff_damage: false }, on: { semi_random_diff_damage: true },
      both: { semi_random_diff_damage: false, power_multiplier: 0 }
    } : {})
  })) variants['v' + v + tag] = { version, legacy, impact };
}
Object.assign(variants, {
  v39clear: { version: '1.26.39', legacy: true, impact: { difficulty_randomization: 'none' } },
  v40clear: { version: '1.26.40', legacy: true, impact: { difficulty_randomization: 'none' } },
  v40alias: { version: '1.26.40', legacy: true, impact: { powermultiplier: 2 } },
  alias: { version: '1.21.120', legacy: true, impact: { semirandomdiffdamage: false } },
  aliaspower: { version: '1.21.120', legacy: true, impact: { powermultiplier: 2 } },
  override: { version: '1.21.120', legacy: true, impact: { semi_random_diff_damage: false,
    difficulty_randomization: 'none', power_multiplier: 0 } },
  steady: { impact: { difficulty_randomization: 'none', power_multiplier: 0 } },
  powered: { power: 3, impact: { difficulty_randomization: 'none', power_multiplier: 0 } },
  slope: { impact: { difficulty_randomization: 'none', power_multiplier: 1 } },
  stair: { impact: { difficulty_randomization: 'none', power_multiplier: 1, ceil_pre_critical_damage: true } },
  variable: { impact: { difficulty_randomization: 'none', power_multiplier: 0, damage: { min: 6, max: 7 } } },
  additive: { impact: { difficulty_randomization: 'additive', power_multiplier: 0 } },
  nofloor: { impact: { difficulty_randomization: 'none', power_multiplier: 2, damage: { min: 0, max: 0 } } },
  drag: { inertia: 0.9, impact: { difficulty_randomization: 'none', power_multiplier: 2 } }
});
export const invalid = {
  number: { damage: 6 }, array: { damage: [6, 6] }, old: { semi_random_diff_damage: false },
  flag: { difficulty_randomization: 'false' }, quoted: { power_multiplier: '0' },
  object: { damage: { range_min: 6, range_max: 6 } }
};
export const shooters = {
  slow: ['steady', 1], fast: ['powered', 1], quick: ['steady', 2],
  extra: ['v70two', 1], twice: ['v70two', 2]
};
export function projectile(spec) {
  const impact_damage = { damage: spec.legacy ? 6 : { min: 6, max: 6 }, destroy_on_hit: true,
    knockback: false, ...spec.impact };
  return { format_version: spec.version ?? '1.26.70', 'minecraft:entity': {
    description: { is_spawnable: false, is_summonable: true },
    components: {
      'minecraft:type_family': { family: ['aw_dosemark_pellet'] },
      'minecraft:collision_box': { width: 0.16, height: 0.16 },
      'minecraft:physics': { has_gravity: false, has_collision: false },
      'minecraft:projectile': { angle_offset: 0, power: spec.power ?? 1,
        inertia: spec.inertia ?? 1, gravity: 0, isolated_physics: true, on_hit: { impact_damage } }
    }
  } };
}

export function files(demo = false, reject = false) {
  const file = demo ? 'dosemark.js' : 'dosemark-lab.js';
  const { actor, entries, put, id } = makeRange('Dosemark', file);
  put(bp + 'scripts/' + file, readFileSync(new URL(file, import.meta.url)));
  if (demo) {
    delete entries[rp + 'models/entity/dosemark_bolt.geo.json'];
    const dummy = fixture('target');
    const e = dummy['minecraft:entity'];
    e.components['minecraft:type_family'].family = ['aw_dosemark_target'];
    delete e.components['minecraft:persistent'];
    e.components['minecraft:transient'] = {};
    e.components['minecraft:knockback_resistance'] = { value: 1 };
    e.components['minecraft:timer'] = { looping: false, time: { min: 30, max: 30 },
      time_down_event: { event: 'aw:retire', target: 'self' } };
    e.component_groups = { 'aw:gone': { 'minecraft:instant_despawn': {} } };
    e.events = { 'aw:retire': { add: { component_groups: ['aw:gone'] } } };
    actor('target', dummy, true);
  } else if (reject) {
    for (const [key, impact] of Object.entries(invalid)) actor(key, projectile({ impact }));
  } else {
    const dummy = fixture('target');
    dummy['minecraft:entity'].components['minecraft:type_family'].family = ['aw_dosemark_target'];
    actor('dummy', dummy, true);
    for (const [key, spec] of Object.entries(variants)) actor(key, projectile(spec));
    for (const [key, [ammo, power]] of Object.entries(shooters)) {
      const file = fixture('open');
      const active = file['minecraft:entity'].component_groups['aw:active'];
      active['minecraft:behavior.nearest_attackable_target'].entity_types[0].filters.value = 'aw_dosemark_target';
      active['minecraft:shooter'] = { def: id(ammo), power };
      actor(key, file, true);
    }
  }
  return entries;
}

export function generate(out, demo = false, reject = false) {
  exportRange(files(demo, reject), 'Dosemark', out, demo);
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2] || ![undefined, 'lab', 'reject', 'demo'].includes(process.argv[3]) || process.argv.length > 4)
    throw Error('Use dosemark.mjs new-folder [lab|reject] or Dosemark.mcaddon demo');
  generate(process.argv[2], process.argv[3] === 'demo', process.argv[3] === 'reject');
}
