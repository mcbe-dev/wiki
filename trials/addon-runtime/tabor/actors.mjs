import { aim, choice } from '../gleam/cast.mjs';

export const castRows = [
  ['name', true, 'unused'],
  ['hook', true, 'name'],
  ['sun', true, 'color'],
  ['sky', true, 'color', true],
  ['off', false, 'color'],
  ['loose', false, 'target'],
  ['plain', null, 'color'],
  ['guess', true, 'property'],
].map(([id, cast, link, blue = false], i) => ({ id, cast, link, blue, x: 0.5 + (i - 3.5) * 2.5 }));

const self = (event) => ({ event: 'tabor:' + event, target: 'self' });
const group = (id) => ({ component_groups: ['tabor:' + id] });
export const timer = (seconds, id) => ({
  'minecraft:timer': { looping: false, time: { min: seconds, max: seconds }, time_down_event: self(id) },
});
export function entity(id, role, properties = {}, components = {}, events = {}, groups = {}) {
  return {
    format_version: '1.26.70',
    'minecraft:entity': {
      description: {
        identifier: 'tabor:' + id,
        is_spawnable: false,
        is_summonable: true,
        ...(Object.keys(properties).length && { properties }),
      },
      component_groups: { 'tabor:gone': { 'minecraft:instant_despawn': {} }, ...groups },
      components: {
        'minecraft:type_family': { family: ['tabor', 'tabor_' + role, 'mob'] },
        'minecraft:health': { value: 15, max: 15 },
        'minecraft:collision_box': { width: 0.34, height: 0.68 },
        'minecraft:physics': { has_collision: true, has_gravity: false },
        'minecraft:persistent': {},
        ...components,
      },
      events: { 'tabor:remove': { add: group('gone') }, ...events },
    },
  };
}
export const dummy = (demo = false) => entity('dummy', 'dummy', {}, demo ? timer(90, 'remove') : {});
export function echo(id) {
  return entity(id, 'echo', {}, timer(1, 'remove'));
}
const findTarget = () => {
  const parts = aim(10);
  parts['minecraft:behavior.nearest_attackable_target'].entity_types[0].filters.value = 'tabor_dummy';
  return parts;
};
const bool = (value) => ({ type: 'bool', default: value, client_sync: true });
export const palettes = [
  [255, 72, 35, 255],
  [25, 145, 255, 255],
];
export const child = (id, blue) => id + (blue ? '_sky' : '_sun');
export function spells(s) {
  return palettes.map((input, i) => {
    const spell = choice({ id: s.id, input, cast: s.cast });
    if (s.cast === null) delete spell.do_casting;
    spell.filters = { test: 'bool_property', subject: 'self', domain: 'tabor:blue', value: Boolean(i) };
    spell.sequence[0].base_delay = 3;
    spell.sequence[0].entity_type = 'tabor:' + child(s.id, i);
    return spell;
  });
}
export function caster(s, demo = false) {
  const set = (blue) => ({ set_property: { 'tabor:blue': blue } });
  return entity(
    s.id,
    'caster',
    { 'tabor:blue': bool(s.blue) },
    {
      ...findTarget(),
      'minecraft:behavior.summon_entity': { priority: 2, summon_choices: spells(s) },
      ...(demo ? timer(90, 'remove') : {}),
    },
    {
      'tabor:sun': set(false),
      'tabor:sky': set(true),
      'tabor:switch': set(!s.blue),
      'tabor:reset': set(s.blue),
    },
  );
}

export const jumpRows = [
  ['direct', false],
  ['prepare', true],
  ['dry', true, true],
].map(([id, delay, dry = false]) => ({ id, delay, dry }));

export const warp = {
  'minecraft:teleport': {
    random_teleports: false,
    teleports_on_projectile_hit: false,
    target_distance: 5,
    target_teleport_chance: 1,
    target_teleport_distance: { min: 6, max: 6 },
    target_teleport_offset: [0, 0, 0],
  },
};
export function jumper(s, demo = false) {
  const events = {
    'tabor:acquired': s.delay
      ? { add: group('windup'), set_property: { 'tabor:ready': true } }
      : { set_property: { 'tabor:window': true } },
    'tabor:escape': {
      remove: { component_groups: ['tabor:windup', 'tabor:active'] },
      set_property: { 'tabor:ready': false, 'tabor:window': false },
    },
    'tabor:try': {
      remove: group('windup'),
      add: group('active'),
      set_property: { 'tabor:ready': false, 'tabor:window': true },
    },
    'tabor:done': { remove: group('active'), set_property: { 'tabor:window': false } },
  };
  return entity(
    s.id,
    'jumper',
    { 'tabor:ready': bool(false), 'tabor:window': bool(false) },
    {
      ...findTarget(),
      'minecraft:on_target_acquired': self('acquired'),
      'minecraft:on_target_escape': self('escape'),
      ...(!s.delay ? warp : {}),
    },
    events,
    {
      'tabor:windup': timer(3, 'try'),
      'tabor:active': { ...(!s.dry ? warp : {}), ...timer(2, 'done') },
    },
  );
}
