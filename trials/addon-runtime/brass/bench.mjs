import { cube, geometry, marker } from '../vane/art.mjs';
import { off, rows, jet, colors, labels, writeParticle, observe, witness } from './effects.mjs';

export const yOffsets = [3.15, 2.1, 1.05, 0, -1.05, -2.1, -3.15];
export const stations = { manual: -5.5, tagged: 1.5 };
export const flag = 3.95;

function trigger(enabled) {
  return {
    filters: {
      all_of: [
        { test: 'has_tag', subject: 'self', operator: enabled ? '==' : '!=', value: 'off' },
        { test: 'bool_property', subject: 'self', domain: 'brass:off', value: !enabled },
      ],
    },
    event: enabled ? 'brass:off' : 'brass:on',
  };
}

export function actor(bp, id, demo = false) {
  const events = {
    'brass:off': { set_property: { 'brass:off': true } },
    'brass:on': { set_property: { 'brass:off': false } },
    'brass:remove': { add: { component_groups: ['brass:removed'] } },
  };
  const components = {
    'minecraft:physics': { has_gravity: false, has_collision: false },
    'minecraft:collision_box': { width: 0.1, height: 0.1 },
    'minecraft:type_family': { family: ['brass'] },
    ...(id === 'tagged' && { 'minecraft:environment_sensor': { triggers: [trigger(true), trigger(false)] } }),
    ...(demo
      ? {
          'minecraft:timer': {
            time: { min: 90, max: 90 },
            looping: false,
            time_down_event: { event: 'brass:remove', target: 'self' },
          },
        }
      : { 'minecraft:persistent': {} }),
  };
  bp('entities/' + id + '.json', {
    format_version: '1.26.70',
    'minecraft:entity': {
      description: {
        identifier: 'brass:' + id,
        is_spawnable: false,
        is_summonable: true,
        properties: { 'brass:off': { type: 'bool', default: false, client_sync: true } },
      },
      component_groups: { 'brass:removed': { 'minecraft:instant_despawn': {} } },
      components,
      events,
    },
  });
}

export function client(rp, id, effects, animations) {
  rp('entity/' + id + '.entity.json', {
    format_version: '1.26.70',
    'minecraft:client_entity': {
      description: {
        identifier: 'brass:' + id,
        materials: { default: 'entity_alphatest' },
        textures: { default: 'textures/entity/brass_body' },
        geometry: { default: 'geometry.brass.body' },
        render_controllers: ['controller.render.default'],
        animations,
        scripts: { animate: Object.keys(animations) },
        particle_effects: effects,
      },
    },
  });
}
export function body(rp, bones) {
  const g = geometry('body', bones);
  g['minecraft:geometry'][0].description.identifier = 'geometry.brass.body';
  rp('models/entity/body.geo.json', g);
  rp('textures/entity/brass_body.png', marker());
}

export function state(effects, gate) {
  const start = gate ? '!' + off : '1.0';
  return {
    initial_state: 'idle',
    states: {
      idle: { transitions: [{ active: start }] },
      active: { particle_effects: effects, ...(gate && { transitions: [{ idle: off }] }) },
    },
  };
}
export function draw(rp, bones, controllers) {
  rp('animations/body.animation.json', {
    format_version: '1.8.0',
    animations: { 'animation.brass.pose': { loop: true, animation_length: 1, bones } },
  });
  rp('animation_controllers/body.json', { format_version: '1.10.0', animation_controllers: controllers });
}

export function bench(bp, rp, stage) {
  const show = ['witness', 'world', 'bound', 'long'].includes(stage);
  const board = [
    'tp @s 0.5 82 0.5 0 0',
    'fill -13 81 -13 13 107 13 black_concrete hollow',
    'fill -12 87 -9 -12 101 9 sea_lantern',
    ...(show ? ['fill -3 100 -7 1 100 7 sea_lantern', 'fill -3 88 -7 1 88 7 sea_lantern'] : []),
    'hud @s hide all',
    'camera @s set minecraft:free pos -10.5 95.2 0.5 rot 0 -90',
  ];
  const emit = (id, y, z) =>
    board.push('particle brass:label_' + id + ' 0.5 ' + (y + 94).toFixed(3) + ' ' + (z + 0.5).toFixed(3));
  labels(rp);
  if (show) witness(rp, stage);
  const effects = {},
    groups = [[], []],
    locators = {},
    cubes = [];
  for (const [r, spec] of rows.entries()) {
    const h = yOffsets[r] * 16;
    const locator = 'tip' + (r + 1);
    locators[locator] = [0, h, 0];
    cubes.push(cube([-1, h - 1, -4], [2, 2, 3]));
    const particle = jet(spec, colors[r], stage !== 'bench' && stage !== 'world');
    writeParticle(rp, show ? observe(particle, stage) : particle);
    effects[spec.id] = 'brass:' + spec.id;
    groups[spec.state ? 1 : 0].push({ effect: spec.id, locator });
    for (const z of [-7.35, 7.35]) emit(r + 1, yOffsets[r], z);
  }
  const h = flag * 16;
  body(rp, [
    { name: 'body', pivot: [0, 0, 0], locators, cubes },
    { name: 'flag', pivot: [0, h, 0], cubes: [cube([-2, h - 2, -2], [4, 4, 4])] },
  ]);
  const animations = {
    pose: 'animation.brass.pose',
    constant: 'controller.animation.brass.constant',
    switch: 'controller.animation.brass.switch',
  };
  draw(
    rp,
    { flag: { position: [0, 0, off + ' ? 9 : -9'] } },
    {
      [animations.constant]: state(groups[0], false),
      [animations.switch]: state(groups[1], true),
    },
  );
  for (const [id, z] of Object.entries(stations)) {
    actor(bp, id);
    client(rp, id, effects, animations);
    board.push('summon brass:' + id + ' 0.5 94.0 ' + (z + 0.5).toFixed(3) + ' 0 0');
    emit(id === 'manual' ? 'a' : 'b', flag, z);
  }
  bp('functions/brass/board.mcfunction', board.join('\n') + '\n');
}
