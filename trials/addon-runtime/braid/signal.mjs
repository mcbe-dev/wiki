import { cube, geometry, dot, marker } from '../vane/art.mjs';
import { heights } from './chart.mjs';

const prop = "(q.property('braid:positive') ? 1 : -1)";
const bus = '(v.movement_sign ?? 0)';
const relay = '(v.side ?? 0)';
const live = 'q.is_alive ? ' + prop + ' : 0';
const on = "q.property('braid:active')";

export function spray(id, side, tint) {
  return {
    format_version: '1.10.0',
    particle_effect: {
      description: {
        identifier: 'braid:' + id,
        basic_render_parameters: { material: 'particles_alpha', texture: 'textures/particle/braid_drop' },
      },
      components: {
        'minecraft:emitter_lifetime_looping': { active_time: 30 },
        'minecraft:emitter_rate_steady': { spawn_rate: 16, max_particles: 24 },
        'minecraft:emitter_shape_point': { offset: [0, 0, 0], direction: [0, -1, side] },
        'minecraft:particle_initial_speed': 0.88,
        'minecraft:particle_motion_dynamic': { linear_acceleration: [0, 0, 0] },
        'minecraft:particle_lifetime_expression': { max_lifetime: 1 },
        'minecraft:particle_appearance_billboard': {
          size: [0.056, 0.056],
          facing_camera_mode: 'lookat_xyz',
          uv: { texture_width: 16, texture_height: 16, uv: [0, 0], uv_size: [16, 16] },
        },
        'minecraft:particle_appearance_tinting': { color: [...tint, 1] },
      },
    },
  };
}

const key = (effect, locator, pre_effect_script) => ({
  effect,
  locator,
  ...(pre_effect_script && { pre_effect_script }),
});
export function stateSwitch(lamp) {
  const route = (value) => [
    key('bus', 'out5', 'v.movement_sign = ' + value + ';'),
    ...(!lamp ? [key(value === 1 ? 'pos' : 'neg', 'out6')] : []),
  ];
  const positive = { positive: 'v.movement_sign > 0' };
  const negative = { negative: 'v.movement_sign < 0' };
  const stop = lamp ? [] : [{ off: '!' + on }];
  const wait = lamp
    ? [positive, negative]
    : [{ positive: on + ' && v.movement_sign > 0' }, { negative: on + ' && v.movement_sign < 0' }];
  return {
    initial_state: 'off',
    states: {
      off: { transitions: wait },
      positive: { particle_effects: route(1), transitions: [...stop, negative] },
      negative: { particle_effects: route(-1), transitions: [...stop, positive] },
    },
  };
}

function actor(bp, rp, id, lamp, effects, scalar) {
  const identifier = 'braid:' + id;
  const enabled = {};
  const events = { 'braid:remove': { add: { component_groups: ['braid:removed'] } } };
  if (!lamp)
    for (const [name, yes, no] of [
      ['active', 'on', 'off'],
      ['positive', 'positive', 'negative'],
    ]) {
      const property = 'braid:' + name;
      enabled[property] = { type: 'bool', default: false, client_sync: true };
      for (const [key, value] of [
        [yes, true],
        [no, false],
      ])
        events['braid:' + key] = { set_property: { [property]: value } };
    }
  bp('entities/' + id + '.json', {
    format_version: '1.26.70',
    'minecraft:entity': {
      description: {
        identifier,
        is_spawnable: false,
        is_summonable: true,
        ...(!lamp && { properties: enabled }),
      },
      component_groups: { 'braid:removed': { 'minecraft:instant_despawn': {} } },
      components: {
        'minecraft:physics': { has_gravity: false, has_collision: false },
        'minecraft:collision_box': { width: 0.1, height: 0.1 },
        'minecraft:type_family': { family: ['braid'] },
        ...(lamp
          ? {
              'minecraft:timer': {
                looping: false,
                time: scalar ? 48 : { min: 48, max: 48 },
                time_down_event: { event: 'braid:remove', target: 'self' },
              },
            }
          : { 'minecraft:persistent': {} }),
      },
      events,
    },
  });
  const variable = lamp ? 'math.mod(q.life_time, 8) < 4 ? 1 : -1' : prop;
  rp('entity/' + id + '.entity.json', {
    format_version: '1.26.70',
    'minecraft:client_entity': {
      description: {
        identifier,
        materials: { default: 'entity_alphatest' },
        textures: { default: 'textures/entity/braid_body' },
        geometry: { default: 'geometry.braid.body' },
        render_controllers: ['controller.render.default'],
        particle_effects: effects,
        animations: {
          handle: 'animation.braid.handle',
          switcher: 'controller.animation.braid.switcher',
          ...(!lamp && { emit: 'animation.braid.emit', gate: 'controller.animation.braid.gate' }),
        },
        scripts: {
          ...(id === 'open' && { variables: { 'variable.movement_sign': 'public' } }),
          initialize: ['v.movement_sign = -1;'],
          pre_animation: ['v.movement_sign = ' + variable + ';'],
          animate: ['handle', 'switcher', ...(!lamp ? ['gate'] : [])],
        },
      },
    },
  });
}

export function make(bp, rp, stage) {
  const lamp = stage === 'lamp' || stage === 'scalar';
  const aliases = {};
  const add = (id, side, tint) => {
    aliases[id] = 'braid:' + id;
    rp('particles/' + id + '.particle.json', spray(id, side, tint));
  };
  rp('textures/entity/braid_body.png', marker());
  rp('textures/particle/braid_drop.png', dot());
  const anim = {
    'animation.braid.handle': {
      loop: true,
      animation_length: 1,
      bones: { indicator: { position: [0, 0, 'v.movement_sign * 8'] } },
    },
  };
  const ac = { 'controller.animation.braid.switcher': stateSwitch(lamp) };
  const locators = {},
    cubes = [];
  const h = lamp ? 22 : 55;
  add('bus', bus, [0.23, 1, 0.55]);
  if (lamp) {
    locators.out5 = [0, 22, 0];
    cubes.push(cube([-2, 0, -2], [4, 1, 4]), cube([-1, 1, -1], [2, 21, 2]), cube([-2, 22, -4], [4, 2, 8]));
  } else {
    for (const [i, y] of heights.entries()) {
      locators['out' + (i + 1)] = [0, y * 16, 0];
      cubes.push(cube([-1, y * 16, -2], [2, 1, 4]));
    }
    add('plain', stage === 'strict' ? 'v.movement_sign' : bus, [1, 0.66, 0.19]);
    add('copy', relay, [1, 0.66, 0.19]);
    add('frozen', relay, [0.98, 0.4, 0.67]);
    add('live', live, [0.2, 0.81, 1]);
    add('pos', 1, [0.8, 0.62, 1]);
    add('neg', -1, [0.8, 0.62, 1]);
    anim['animation.braid.emit'] = {
      animation_length: 180,
      particle_effects: {
        0.2: [
          key('plain', 'out1'),
          key(
            'copy',
            'out2',
            stage === 'strict' ? 'v.side = v.movement_sign;' : 'v.side = v.movement_sign ?? 0;',
          ),
          key('frozen', 'out3', 'v.side = ' + prop + ';'),
          key('live', 'out4'),
        ],
      },
    };
    ac['controller.animation.braid.gate'] = {
      initial_state: 'off',
      states: {
        off: { transitions: [{ on }] },
        on: { animations: ['emit'], transitions: [{ off: '!' + on }] },
      },
    };
  }
  const model = geometry('body', [
    { name: 'body', pivot: [0, 0, 0], locators, cubes },
    { name: 'indicator', pivot: [0, h, 0], cubes: [cube([-1, h - 1.25, -1.25], [2, 2.5, 2.5])] },
  ]);
  model['minecraft:geometry'][0].description.identifier = 'geometry.braid.body';
  rp('models/entity/body.geo.json', model);
  rp('animations/body.animation.json', { format_version: '1.8.0', animations: anim });
  rp('animation_controllers/body.json', { format_version: '1.10.0', animation_controllers: ac });
  for (const id of lamp ? ['lamp'] : ['plain', 'open']) actor(bp, rp, id, lamp, aliases, stage === 'scalar');
}
