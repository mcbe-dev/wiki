import { palette, swatch } from './rows.mjs';

const short = (seconds) => ({
  'minecraft:timer': {
    time: { min: seconds, max: seconds },
    looping: false,
    time_down_event: { event: 'gleam:remove', target: 'self' },
  },
});
export const clear = {
  component_groups: { 'gleam:gone': { 'minecraft:instant_despawn': {} } },
  events: { 'gleam:remove': { add: { component_groups: ['gleam:gone'] } } },
};
export function entity(id, family, properties, components, events = {}, groups = {}) {
  return {
    format_version: '1.26.70',
    'minecraft:entity': {
      description: {
        identifier: 'gleam:' + id,
        is_spawnable: false,
        is_summonable: true,
        ...(Object.keys(properties).length && { properties }),
      },
      component_groups: { ...clear.component_groups, ...groups },
      components: {
        'minecraft:type_family': { family: ['gleam', 'gleam_' + family, 'mob'] },
        'minecraft:health': { value: 12, max: 12 },
        'minecraft:collision_box': { width: 0.25, height: 0.62 },
        'minecraft:physics': { has_gravity: false, has_collision: false },
        'minecraft:persistent': {},
        ...components,
      },
      events: { ...clear.events, ...events },
    },
  };
}
export function target(demo = false) {
  return entity('dummy', 'dummy', {}, demo ? short(90) : {});
}
export function echo(id) {
  return entity('echo_' + id, 'echo', {}, short(1));
}
export function choice(s) {
  return {
    weight: 1,
    cast_duration: 5,
    cooldown_time: 3,
    min_activation_range: 0.1,
    max_activation_range: 24,
    particle_color: s.input,
    do_casting: s.cast ?? true,
    sequence: [
      {
        shape: 'circle',
        target: 'self',
        size: 1,
        base_delay: 2,
        entity_lifespan: 2,
        num_entities_spawned: 1,
        entity_type: 'gleam:echo_' + s.id,
      },
    ],
  };
}
export function aim(interval = 10) {
  return {
    'minecraft:follow_range': { value: 30, max: 30 },
    'minecraft:movement': { value: 0 },
    'minecraft:movement.basic': {},
    'minecraft:navigation.walk': {},
    'minecraft:behavior.nearest_attackable_target': {
      priority: 1,
      scan_interval: interval,
      must_see: false,
      must_reach: false,
      entity_types: [
        { filters: { test: 'is_family', subject: 'other', value: 'gleam_dummy' }, max_dist: 24 },
      ],
    },
  };
}
export function caster(s, demo = false) {
  const prop = palette(s.rgb);
  const change = (rgb) => ({ set_property: swatch(rgb) });
  const events = {
    'gleam:rose': change([227, 53, 149]),
    'gleam:mint': change([26, 231, 155]),
    'gleam:reset': change(s.rgb),
  };
  return entity(
    s.id,
    'caster',
    prop,
    {
      ...aim(s.interval),
      'minecraft:behavior.summon_entity': { priority: 2, summon_choices: [choice(s)] },
      ...(demo ? short(90) : {}),
    },
    events,
  );
}
