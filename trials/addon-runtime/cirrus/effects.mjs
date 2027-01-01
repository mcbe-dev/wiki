import { png } from '../lumen/art.mjs';

export const color = 0xffbd46;
const bound = 'emitter_bound';

export const paths = [
  { id: 'free', type: 'emitter' },
  { id: 'manual', type: 'particle' },
  { id: 'anchor', type: bound },
  { id: 'local', type: bound, local: true },
  { id: 'repeat', type: bound, offset: -2 },
  { id: 'follow', type: bound, offset: -2, local: true },
  { id: 'shared', type: bound, offset: "-q.property('cirrus:reach')", local: true },
];

export const transfers = [
  { id: 'literal', pre: 'v.drop = -2;' },
  { id: 'direct', pre: 'v.drop = v.span;' },
  { id: 'copy', pre: 'v.drop = t.packet;', send: 't.packet = v.span;' },
  { id: 'own', pre: "v.drop = -q.property('cirrus:reach');" },
  { id: 'parent', pre: 'v.drop = t.packet;', send: 't.packet = v.span;', type: 'emitter' },
  { id: 'time', pre: 'v.drop = t.packet;', send: 't.packet = -4 * q.time_of_day;' },
  { id: 'absent', pre: 'v.drop = t.packet;' },
].map(row => ({ type: bound, offset: 'v.drop ?? 0', ...row }));

export const delays = [
  { id: 'start', type: 'emitter' },
  { id: 'later', type: 'emitter', delay: true },
  { id: 'manual_start', type: 'particle' },
  { id: 'manual_later', type: 'particle', delay: true },
  { id: 'anchor', type: bound, delay: true },
  { id: 'repeat', type: bound, delay: true, offset: -2 },
  { id: 'follow', type: bound, delay: true, offset: -2, local: true },
];

export function packets(order) {
  const token = 't.' + order + 'token';
  const pre = 'v.drop = ' + token + ' ?? 0;';
  return [
    { id: 'first' },
    { id: 'one', send: token + ' = v.span / 2;' },
    { id: 'next' },
    { id: 'unrelated', pre: 'v.drop = t.' + order + 'unused ?? 0;' },
    { id: 'three', send: token + ' = v.span * 1.5;' },
    { id: 'after' },
    { id: 'last' },
  ].map(row => ({ type: bound, offset: 'v.drop ?? 0', pre, ...row }));
}

const reach = "-q.property('cirrus:reach')";
export const timing = [
  { id: 'early', init: reach },
  { id: 'shape', x: reach },
  { id: 'update', update: reach },
  { id: 'controller', before: 'v.span = ' + reach + ';' },
  { id: 'number', init: -2 },
  { id: 'snapshot', init: '-4 * q.time_of_day' },
  { id: 'sun', x: '-4 * q.time_of_day' },
].map(row => ({ type: bound, offset: reach, local: true, ...row }));

export const ring = () => png(32, (x, y) => {
  const d = Math.hypot(x - 15.5, y - 15.5);
  return [255, 255, 255, d > 12 && d < 15 ? 255 : 0];
});
export const gem = () => png(16, (x, y) => {
  const d = Math.abs(x - 7.5) + Math.abs(y - 7.5);
  return [255, 255, 255, d <= 8 ? 255 : 0];
});

const look = (id, kind, n, r, tint) => ({
  description: { identifier: 'cirrus:' + id, basic_render_parameters: {
    material: 'particles_alpha', texture: 'textures/particle/cirrus_' + kind,
  } },
  components: {
    'minecraft:particle_appearance_billboard': { size: [r, r], facing_camera_mode: 'lookat_xyz',
      uv: { texture_width: n, texture_height: n, uv: [0, 0], uv_size: [n, n] } },
    'minecraft:particle_appearance_tinting': { color: tint },
  },
});

function split(row) {
  const entry = { particle_effect: { effect: 'cirrus:' + row.id + '_child', type: row.type,
    ...(row.pre && { pre_effect_expression: row.pre }) } };
  return row.send ? { sequence: [{ expression: row.send }, entry] } : entry;
}

export function pair(row, stage) {
  const drift = stage === 'drift';
  const parent = look(row.id, 'ring', 32, 0.34, [1, 189 / 255, 70 / 255, 1]);
  const childId = row.id + '_child';
  const child = stage === 'delay' && row.type === 'emitter' ?
    look(childId, 'ring', 32, 0.36, [0.1, 1, 0.62, 1]) : stage === 'delay' && row.type === 'particle' ?
    look(childId, 'gem', 16, 0.20, [1, 0.1, 0.80, 1]) :
    look(childId, 'gem', 16, 0.20, ['v.clock', 'q.time_of_day', 1, 1]);
  const instant = { 'minecraft:emitter_rate_instant': { num_particles: 1 } };
  const emitter = { 'minecraft:emitter_lifetime_once': { active_time: 300 } };
  const lifetime = n => ({ 'minecraft:particle_lifetime_expression': { max_lifetime: n } });
  parent.events = { place: split(row) };
  Object.assign(parent.components, {
    ...(stage === 'bench' && {
      'minecraft:emitter_initialization': { creation_expression: "v.span = -q.property('cirrus:reach');" },
    }),
    ...((stage === 'relay' || stage === 'transfer') && { 'minecraft:emitter_initialization': { creation_expression: 'v.span = -2;' } }),
    ...(row.init !== undefined && { 'minecraft:emitter_initialization': { creation_expression: 'v.span = ' + row.init + ';' } }),
    ...(row.update && { 'minecraft:emitter_initialization': { per_update_expression: 'v.span = ' + row.update + ';' } }),
    ...((stage === 'timing' || stage === 'fixed' || stage === 'delay') && { 'minecraft:emitter_local_space': { position: true } }),
    ...instant, ...emitter, ...lifetime(drift ? 3 : 300),
    'minecraft:emitter_shape_point': { offset: [
      stage === 'timing' ? (row.x ?? 'v.span ?? 0') : stage === 'bench' || stage === 'relay' || stage === 'transfer' ? 'v.span' : -2, 0, 0,
    ] },
    ...(drift && { 'minecraft:particle_initial_speed': [-0.5, 0, 0], 'minecraft:particle_motion_dynamic': {} }),
    'minecraft:particle_lifetime_events': row.delay ? { timeline: { '2.0': 'place' } } :
      { [drift ? 'expiration_event' : 'creation_event']: 'place' },
  });
  child.curves = { 'variable.clock': { type: 'linear', input: 'q.time_of_day', horizontal_range: 1, nodes: [0, 1] } };
  Object.assign(child.components, {
    ...(row.type === 'particle' ? { 'minecraft:emitter_rate_manual': { max_particles: 12 } } : instant),
    ...emitter, ...lifetime(300),
    ...(row.local && { 'minecraft:emitter_local_space': { position: true } }),
    ...(row.offset !== undefined && { 'minecraft:emitter_shape_point': { offset: [row.offset, 0, 0] } }),
  });
  return [parent, child].map(particle_effect => ({ format_version: '1.10.0', particle_effect }));
}
