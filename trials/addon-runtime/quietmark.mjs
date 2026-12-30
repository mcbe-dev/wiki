import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { bp, rp, makeRange, exportRange, files as aftermark } from './aftermark.mjs';
import { actor as fixture } from './shutter.mjs';

export const variants = {
  zero: {}, gone: { remove: true }, plain: { omit: true }, ping: { omit: true, remove: true },
  cut: { destroy: true }, force: { destroy: true, require: false },
  many: { many: true }, pass: { many: true, omit: true },
  scale: { impact: { power_multiplier: 1 } },
  early: { version: '1.26.39' }, legacy: { version: '1.26.39', impact: { semi_random_diff_damage: false } },
  stopped: { version: '1.26.39', impact: { semi_random_diff_damage: false, power_multiplier: 0 } },
  later: { version: '1.26.40', impact: { semi_random_diff_damage: false } },
  snow: { runtime: 'snowball' }, arrow: { runtime: 'arrow' }, positive: { amount: 1 },
  burst: { runtime: 'snowball', omit: true, remove: true }, drift: { isolated: false },
  tagged: { omit: true, stick: true }, stay: { stick: true },
  warm: { version: '1.21.120', impact: { semi_random_diff_damage: false } },
  old: { version: '1.21.120' }
};

const original = new Set(Object.keys(variants));
for (const source of ['legacy', 'stopped', 'scale', 'positive', 'later', 'early', 'ping', 'gone'])
  variants[source + 'many'] = { ...variants[source], many: true };
variants.retired = { ...variants.legacymany, remove: true };
variants.oneoff = { ...variants.scalemany, destroy: true };
variants.soft = { ...variants.scalemany, destroy: true, require: false };

export const boundary = {};
for (const v of [120, 39, 40, 49, 50, 70]) {
  const version = v === 120 ? '1.21.120' : '1.26.' + v;
  for (const [key, many] of [['auto', undefined], ['on', true], ['off', false]]) {
    boundary['v' + v + key] = { version, many, absent: many === undefined };
  }
}
for (const v of [120, 39, 40]) {
  const source = boundary['v' + v + 'auto'];
  const impact = { semi_random_diff_damage: false };
  boundary['v' + v + 'flag'] = { ...source, impact };
  boundary['v' + v + 'fix'] = { ...source, impact: { ...impact, power_multiplier: 0 } };
  boundary['v' + v + 'once'] = { ...source, impact, remove: true };
  boundary['v' + v + 'bare'] = { ...source, omit: true };
}
for (const k of ['pass', 'ping', 'plain', 'zero', 'many', 'legacymany', 'scalemany', 'pingmany', 'stoppedmany'])
  boundary[k] = variants[k];

export function projectile(spec, diagnostic = false) {
  const value = spec.amount ?? 0;
  const old = spec.version && ['1.21.120', '1.26.39', '1.26.40', '1.26.49'].includes(spec.version);
  const damage = old ? value : { min: value, max: value };
  const on_hit = {};
  if (!spec.omit) on_hit.impact_damage = { damage, knockback: false,
    destroy_on_hit: !!spec.destroy, ...spec.require === false ? { destroy_on_hit_requires_damage: false } : {},
    ...spec.impact };
  if (spec.remove) on_hit.remove_on_hit = {};
  if (spec.stick) on_hit.stick_in_ground = {};
  const description = { is_spawnable: false, is_summonable: true };
  if (spec.runtime) description.runtime_identifier = 'minecraft:' + spec.runtime;
  return { format_version: spec.version ?? '1.26.70', 'minecraft:entity': {
    description, components: {
      'minecraft:type_family': { family: ['aw_quietmark_pellet'] },
      'minecraft:collision_box': { width: 0.16, height: 0.16 },
      'minecraft:physics': { has_gravity: false, has_collision: false },
      'minecraft:projectile': { inertia: 1, gravity: 0, power: 1,
        isolated_physics: spec.isolated ?? (diagnostic || !spec.runtime),
        ...spec.absent ? {} : { multiple_targets: !!spec.many }, on_hit },
      'minecraft:timer': { looping: false, time: old || spec.version === '1.26.50' ? 3 : { min: 3, max: 3 },
        time_down_event: { event: 'aw:retire', target: 'self' } }
    }, component_groups: { 'aw:gone': { 'minecraft:instant_despawn': {} } },
    events: { 'aw:retire': { add: { component_groups: ['aw:gone'] } } }
  } };
}

export function files(demo = false, mode = 'lab') {
  const diagnostic = mode === 'diagnostic';
  const probe = mode === 'boundary' || mode === 'timer';
  const file = demo ? 'quietmark.js' : 'quietmark-lab.js';
  const { actor, entries, put } = makeRange('Quietmark', file);
  put(bp + 'scripts/' + file, readFileSync(new URL(file, import.meta.url)));
  if (demo) {
    actor('ping', projectile(variants.ping));
    actor('pass', projectile(variants.pass));
    delete entries[rp + 'models/entity/quietmark_mark.geo.json'];
    const assets = aftermark(true);
    for (const [label, color] of [['skip', 'actor'], ['pulse', 'block']]) {
      const sample = assets[rp + 'particles/aftermark_' + color + '.particle.json'];
      const effect = JSON.parse(sample.toString().replaceAll('aw/aftermark', 'aw/quietmark'));
      effect.particle_effect.description.identifier = 'aw:quietmark_' + label;
      effect.particle_effect.components['minecraft:particle_lifetime_expression'].max_lifetime = 2.7;
      put(rp + 'particles/quietmark_' + label + '.particle.json', effect);
    }
  } else {
    const mark = fixture('target');
    mark['minecraft:entity'].components['minecraft:type_family'].family = ['aw_quietmark'];
    if (!diagnostic) mark['minecraft:entity'].components['minecraft:nameable'] = { always_show: true };
    actor('mark', mark, true);
    for (const [key, spec] of Object.entries(probe ? boundary : variants)) {
      if (diagnostic && !original.has(key)) continue;
      const data = projectile(spec, diagnostic);
      if (mode === 'timer' && spec.version === '1.26.50')
        data['minecraft:entity'].components['minecraft:timer'].time = { min: 3, max: 3 };
      actor(key, data);
    }
  }
  return entries;
}

export function generate(out, demo = false, mode = 'lab') {
  exportRange(files(demo, mode), 'Quietmark', out, demo);
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const modes = [undefined, 'lab', 'diagnostic', 'timer', 'boundary', 'demo'];
  if (!process.argv[2] || !modes.includes(process.argv[3]) || process.argv.length > 4)
    throw Error('Use quietmark.mjs new-folder [lab|diagnostic|timer|boundary] or Quietmark.mcaddon demo');
  generate(process.argv[2], process.argv[3] === 'demo', process.argv[3]);
}
