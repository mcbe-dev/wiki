export const cases = {
  watch: {},
  close: { max: 16 },
  short: { follow: 16 },
  base: { follow: null },
  radius: { follow: null, radius: 96 },
  narrow: { radius: 16 },
  uncapped: { omitCap: true },
  exact: { max: 90 },
  hover: { max: 90, airborne: true },
  fence: { follow: 90 },
  steady: { visibility: 1 },
  blind: { see: false },
  path: { reach: true },
  chase: { melee: true },
  sprint: { melee: true, follow: 16 },
  patrol: { melee: true, follow: null, radius: 96 },
  wait: { delay: 3 },
};

export function behavior({ max = 96, follow = 96, radius, omitCap, see = true, reach = false, melee, visibility } = {}) {
  const components = {};
  if (follow !== null) components['minecraft:follow_range'] = { value: follow, ...(omitCap ? {} : { max: follow }) };
  components['minecraft:behavior.nearest_attackable_target'] = {
    priority: 1, scan_interval: 10, must_see: see, must_reach: reach,
    ...(visibility === undefined ? {} : { target_sneak_visibility_multiplier: visibility }),
    ...(radius === undefined ? {} : { within_radius: radius }),
    entity_types: [{ filters: { test: 'is_family', subject: 'other', value: 'player' }, max_dist: max }],
  };
  if (melee) components['minecraft:behavior.melee_attack'] = { priority: 2, speed_multiplier: 1, track_target: true };
  return components;
}

export function subject(name, settings, lab) {
  const flags = value => ({
    filters: { all_of: [
      { test: 'has_target', subject: 'self', operator: value ? '==' : '!=' },
      { test: 'bool_property', domain: 'sight:lock', value: !value },
    ] },
    event: value ? 'sight:on' : 'sight:off',
  });
  const ready = behavior(settings);
  const components = {
    'minecraft:type_family': { family: ['sight', 'mob'] },
    'minecraft:health': { value: 16, max: 16 },
    'minecraft:collision_box': { width: 0.85, height: 1.6 },
    'minecraft:movement': { value: 0.3 },
    'minecraft:movement.basic': {},
    'minecraft:navigation.walk': { avoid_water: true },
    'minecraft:jump.static': {},
    'minecraft:physics': settings.airborne ? { has_gravity: false } : {},
    'minecraft:persistent': {},
    'minecraft:attack': { damage: 1 },
    'minecraft:environment_sensor': { triggers: [flags(true), flags(false)] },
    ...(settings.delay ? {} : ready),
  };
  const properties = { 'sight:lock': { type: 'bool', default: false, client_sync: true } };
  const events = {
    'sight:on': { set_property: { 'sight:lock': true } },
    'sight:off': { set_property: { 'sight:lock': false } },
  };
  if (lab) {
    properties['sight:awake'] = { type: 'bool', default: false };
    properties['sight:seen'] = { type: 'bool', default: false };
    events['sight:on'].set_property['sight:seen'] = true;
    const seconds = settings.delay ?? 0.5;
    components['minecraft:timer'] = { time: { min: seconds, max: seconds }, looping: false,
      time_down_event: { event: 'sight:wake', target: 'self' } };
    events['sight:wake'] = { set_property: { 'sight:awake': true } };
    if (settings.delay) events['sight:wake'].add = { component_groups: ['sight:active'] };
  }
  return { format_version: '1.26.70', 'minecraft:entity': {
    description: { identifier: 'sight:' + name, is_spawnable: false, is_summonable: true, properties },
    ...(settings.delay ? { component_groups: { 'sight:active': ready } } : {}),
    components, events,
  } };
}
