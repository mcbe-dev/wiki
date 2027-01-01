import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { actor as fixture } from '../shutter.mjs';
import { bp, rp, makeRange, exportRange } from '../aftermark.mjs';

export function files(lab) {
  const { entries, actor, id, put } = makeRange('Aimline', 'main.js');
  const script = file => readFileSync(new URL(file + '.js', import.meta.url));
  put(bp + 'scripts/main.js', script(lab ? 'lab' : 'guide'));
  put(bp + 'scripts/change.js', script('change'));
  const group = s => ({ component_groups: ['aw:' + s] });
  function prepare(kind) {
    const file = fixture(kind);
    const e = file['minecraft:entity'];
    const c = e.components;
    c['minecraft:physics'] = { has_gravity: false, has_collision: false };
    delete c['minecraft:persistent'];
    c['minecraft:transient'] = {};
    c['minecraft:timer'] = { looping: false, time: { min: 30, max: 30 },
      time_down_event: { event: 'aw:retire', target: 'self' } };
    e.component_groups = { 'aw:gone': { 'minecraft:instant_despawn': {} } };
    e.events = { 'aw:retire': { add: group('gone') } };
    return { file, e, c };
  }
  const d = prepare('target');
  d.c['minecraft:type_family'] = { family: ['aw_aim_dummy'] };
  d.c['minecraft:health'] = { max: 200, value: 200 };
  d.c['minecraft:knockback_resistance'] = { value: 1 };
  actor('dummy', d.file, true);
  for (const key of lab ? ['relay','fixed','hand','inventory','gate','control'] : ['relay']) {
    const { file, e, c } = prepare('open');
    const family = { test: 'is_family', subject: 'other', value: ['relay','fixed'].includes(key) ? 'aw_aim_dummy' : 'player' };
    const guard = { test: 'has_equipment', subject: 'other', domain: key === 'inventory' ? 'inventory' : 'hand',
      operator: '!=', value: 'minecraft:emerald' };
    c['minecraft:type_family'] = { family: ['aw_aim_turret'] };
    c['minecraft:movement'] = { value: 0 };
    c['minecraft:on_target_acquired'] = { event: 'aw:gain', target: 'self' };
    c['minecraft:on_target_escape'] = { event: 'aw:loss', target: 'self' };
    e.events['aw:gain'] = {};
    e.events['aw:loss'] = {};
    const filters = ['hand','inventory','gate'].includes(key) ? { all_of: [family,guard] } : family;
    e.component_groups['aw:aim'] = {
      'minecraft:behavior.nearest_attackable_target': { priority: 1, must_see: true, reselect_targets: true,
        scan_interval: 10, entity_types: [{ filters, max_dist: 16 }] },
      'minecraft:behavior.ranged_attack': { priority: 2, attack_interval: { min: 1, max: 1 },
        attack_range: { min: 0, max: 16 } }
    };
    for (const color of ['red','blue']) {
      e.component_groups['aw:' + color] = { 'minecraft:shooter': { def: id(color), power: 1 } };
      e.events['aw:' + color] = { remove: group(color === 'red' ? 'blue' : 'red'), add: group(color) };
    }
    e.events['minecraft:entity_spawned'] = { add: { component_groups: ['aw:aim','aw:red'] } };
    e.events['aw:off'] = { remove: group('aim') };
    e.events['aw:on'] = { add: group('aim') };
    actor(key,file,true);
  }
  for (const key of lab ? ['red','blue','normal','dry','steer','classic','stick','reset','idle'] : ['red','blue']) {
    const { file,c } = prepare('plain');
    const proj = c['minecraft:projectile'];
    c['minecraft:type_family'] = { family: ['aw_aim_bolt'] };
    Object.assign(proj,{ angle_offset:0, gravity:0, inertia:1,
      liquid_inertia: key === 'normal' ? 0.6 : 1, isolated_physics:key !== 'classic' });
    proj.on_hit.impact_damage.damage = { min:1, max:1 };
    proj.on_hit.impact_damage.power_multiplier = 0;
    proj.on_hit.impact_damage.difficulty_randomization = 'none';

    if (key === 'stick') proj.on_hit.stick_in_ground = {};
    if (key === 'idle') delete c['minecraft:projectile'];
    actor(key,file);
  }
  const name = rp + 'entity/red.entity.json';
  const red = JSON.parse(entries[name]);
  red['minecraft:client_entity'].description.textures.default = 'textures/aw/aimline_hit';
  put(name, red);
  return entries;
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [mode, out] = process.argv.slice(2);
  if (!['guide','lab'].includes(mode) || !out) throw Error('Use lab|guide and a fresh output directory');
  const data = files(mode === 'lab');
  exportRange(data, 'Aimline', out, false);
  if (mode === 'guide') exportRange(data, 'Aimline', out + '/Aimline.mcaddon', true);
}
