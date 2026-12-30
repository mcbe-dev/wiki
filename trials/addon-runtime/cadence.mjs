import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { bp, rp, makeRange, exportRange, files as marks } from './aftermark.mjs';

export function files(demo = false) {
  const entry = demo ? 'cadence.js' : 'cadence-lab.js';
  const { actor, put, entries } = makeRange('Cadence', entry);
  for (const script of [entry, 'cadence-queue.js'])
    put(bp + 'scripts/' + script, readFileSync(new URL(script, import.meta.url)));
  for (const path of [bp + 'manifest.json', rp + 'manifest.json']) {
    const manifest = JSON.parse(entries[path]);
    manifest.header.description = 'Count related lever notifications once per player and tick.';
    put(path, manifest);
  }
  delete entries[rp + 'models/entity/cadence_bolt.geo.json'];
  if (demo) {
    for (const k of Object.keys(entries)) if (k.startsWith(rp) &&
      ![rp + 'manifest.json', rp + 'textures/aw/cadence.png'].includes(k)) delete entries[k];
    const stock = marks(true);
    for (const [name, band] of [['off', 3], ['on', 4]]) {
      const sample = stock[rp + 'particles/aftermark_actor.particle.json'];
      const effect = JSON.parse(sample.toString().replaceAll('aw/aftermark', 'aw/cadence'));
      effect.particle_effect.description.identifier = 'aw:cadence_' + name;
      const comps = effect.particle_effect.components;
      comps['minecraft:particle_appearance_billboard'].uv.uv[1] = band * 32;
      comps['minecraft:particle_lifetime_expression'].max_lifetime = 1.25;
      put(rp + 'particles/cadence_' + name + '.particle.json', effect);
    }
  } else {
    actor('mark', { format_version: '1.26.70', 'minecraft:entity': {
      description: { is_summonable: true, is_spawnable: false },
      components: { 'minecraft:health': { value: 40, max: 40 }, 'minecraft:physics': { has_gravity: false },
        'minecraft:collision_box': { width: 0.5, height: 1.8 }, 'minecraft:transient': {},
        'minecraft:variant': { value: 0 }, 'minecraft:nameable': { always_show: true } },
      component_groups: { 'aw:lit': { 'minecraft:variant': { value: 1 } } },
      events: { 'aw:light': { add: { component_groups: ['aw:lit'] } } }
    } }, true);
  }
  return entries;
}

export function generate(out, demo = false) { exportRange(files(demo), 'Cadence', out, demo); }
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2] || ![undefined, 'lab', 'demo'].includes(process.argv[3]) || process.argv.length > 4)
    throw Error('Use cadence.mjs new-folder [lab] or Cadence.mcaddon demo');
  generate(process.argv[2], process.argv[3] === 'demo');
}
