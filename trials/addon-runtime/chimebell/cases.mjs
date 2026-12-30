const first = [[5, 'start']];
const again = (k, t = 25) => [...first, [t, k]];
export const matrix = [
  { id: 'idle', readd: true },
  { id: 'spawn', spawn: true },
  { id: 'base', base: true },
  { id: 'base_loop', base: true, loop: true },
  { id: 'base_once', base: true, loop: false },
  { id: 'late', plan: [[55, 'start']] },

  { id: 'default', plan: first },
  { id: 'loop', plan: first, loop: true },
  { id: 'once', plan: first, loop: false },
  { id: 'self', plan: first, readd: true },
  { id: 'self_loop', plan: first, readd: true, loop: true },
  { id: 'self_once', plan: first, readd: true, loop: false },

  { id: 'double', plan: again('start'), loop: false },
  { id: 'double_loop', plan: again('start'), loop: true },
  { id: 'cancel', plan: again('stop'), loop: false },
  { id: 'separate', plan: [...again('stop'), [29, 'start']], loop: false },
  { id: 'same_event', plan: again('reset'), loop: false },
  { id: 'again', plan: again('start', 55), loop: false },

  { id: 'replace', plan: again('other'), loop: true },
  { id: 'drop_other', plan: [...again('other'), [55, 'clear']], loop: true },
  { id: 'restore', plan: [...again('other'), [55, 'clear'], [70, 'start']], loop: true },
  { id: 'drop_first', plan: [...again('other'), [55, 'stop']], loop: true },
  {
    id: 'base_other',
    plan: [
      [25, 'other'],
      [55, 'clear'],
    ],
    base: true,
    loop: true,
  },
  { id: 'both', plan: [[5, 'both']], loop: true },
];

export const formats = [
  '1.21.0',
  '1.21.80',
  '1.21.130',
  '1.26.0',
  '1.26.10',
  '1.26.20',
  '1.26.30',
  '1.26.40',
  '1.26.50',
  '1.26.60',
  '1.26.70',
];
const shapes = {
  number: 2,
  range: { min: 2, max: 2 },
  array: [2, 2],
  legacy: { range_min: 2, range_max: 2 },
};
function compare(keys) {
  return formats.flatMap((version, i) =>
    keys.map((k) => ({ id: k + '_' + i, version, time: shapes[k], plan: first })),
  );
}
export const schema = compare(['number', 'range']);
export const legacy = compare(['array', 'legacy']);

const flag = 'cooldown';
export const command = 'tag @s remove ' + flag;
const add = (...groups) => ({ add: { component_groups: groups.map((id) => 'chime:' + id) } });
const remove = (...groups) => ({ remove: { component_groups: groups.map((id) => 'chime:' + id) } });
const timer = (id, seconds, loop, target = false) => ({
  time: { min: seconds, max: seconds },
  ...(loop !== undefined && { looping: loop }),
  time_down_event: { event: 'chime:' + id, ...(target && { target: 'self' }) },
});
const group = (...args) => ({ 'minecraft:timer': timer(...args) });

function entity(id, properties, components, groups, events, version = '1.26.70') {
  return {
    format_version: version,
    'minecraft:entity': {
      description: { identifier: 'chime:' + id, is_spawnable: false, is_summonable: true, properties },
      component_groups: { ...groups, 'chime:removed': { 'minecraft:instant_despawn': {} } },
      components: {
        'minecraft:physics': { has_gravity: false, has_collision: false },
        'minecraft:collision_box': { width: 0.2, height: 0.2 },
        'minecraft:type_family': { family: ['chime'] },
        ...components,
      },
      events: { ...events, 'chime:remove': add('removed') },
    },
  };
}

function singleTimer({ id, version, time }) {
  const timer = { 'minecraft:timer': { time, time_down_event: { event: 'chime:a' } } };
  return entity(
    id,
    { 'chime:n': { type: 'int', range: [0, 9], default: 0, client_sync: true } },
    {},
    { 'chime:primary': timer },
    {
      'chime:start': add('primary'),
      'chime:a': { queue_command: { command: [command] }, ...add('primary') },
    },
    version,
  );
}

export function probe(spec) {
  if (spec.version) return singleTimer(spec);
  const { id, loop, readd, base, spawn } = spec;
  const a = group('a', 2, loop),
    b = group('b', 1, true);
  const down = { queue_command: { command: [command] } };
  return entity(
    id,
    { 'chime:n': { type: 'int', range: [0, 9], default: 0, client_sync: true } },
    base ? a : {},
    {
      ...(!base && { 'chime:primary': a }),
      'chime:secondary': b,
    },
    {
      ...(spawn && { 'minecraft:entity_spawned': add('primary') }),
      ...(!base && {
        'chime:start': add('primary'),
        'chime:stop': remove('primary'),
        'chime:reset': { sequence: [remove('primary'), add('primary')] },
        'chime:both': add('primary', 'secondary'),
      }),
      'chime:other': add('secondary'),
      'chime:clear': remove('secondary'),
      'chime:a': { ...down, ...(readd && add('primary')) },
      'chime:b': down,
    },
  );
}

export function bell(id) {
  const periodic = id === 'watch';
  const delay = group('release', 2, periodic, true);
  const set = (busy) => ({ set_property: { 'chime:busy': busy } });
  return entity(
    id,
    { 'chime:busy': { type: 'bool', default: false, client_sync: true } },
    periodic ? delay : {},
    periodic ? {} : { 'chime:delay': delay },
    {
      'chime:use': {
        filters: { test: 'bool_property', subject: 'self', domain: 'chime:busy', value: false },
        ...set(true),
        queue_command: { command: ['tag @s add cooldown'] },
        ...(!periodic && add('delay')),
      },
      'chime:release': {
        ...set(false),
        ...(!periodic && remove('delay')),
        queue_command: { command: ['tag @s remove cooldown'] },
      },
    },
  );
}
