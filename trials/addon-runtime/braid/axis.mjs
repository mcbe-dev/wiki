import { cube, geometry, marker, dot } from '../vane/art.mjs';
import { labels } from './chart.mjs';
import { spray } from './signal.mjs';

export const axisLevels = [2.98, 1.8, 0.62, -0.56, -1.74, -2.92];
const tints = [
  [1, 0.7, 0.22],
  [1, 0.45, 0.57],
  [0.15, 0.86, 1],
  [0.23, 1, 0.55],
  [0.81, 0.61, 1],
  [1, 0.89, 0.24],
];

export function axis(bp, rp) {
  const start = [
    'tp @s 0.5 82 0.5 0 0',
    'fill -13 81 -13 13 107 13 black_concrete hollow',
    'fill -10 88 -7 -10 100 7 sea_lantern',
    'hud @s hide all',
    'camera @s set minecraft:free pos -8.5 94 0.5 rot 0 -90',
  ];
  const rows = {};
  rp('textures/entity/braid_body.png', marker());
  rp('textures/particle/braid_drop.png', dot());
  const locators = {};
  const blocks = [cube([-1, 0, -1], [2, 1, 2])];
  for (let i = 2; i < 6; i++) {
    const y = 16 * (axisLevels[i] - axisLevels[1]);
    locators['tip' + i] = [0, y, 0];
    blocks.push(cube([-1, y, -1], [2, 1, 2]));
  }
  const model = geometry('axis', [{ name: 'body', pivot: [0, 0, 0], locators, cubes: blocks }]);
  model['minecraft:geometry'][0].description.identifier = 'geometry.braid.axis';
  rp('models/entity/axis.geo.json', model);
  for (const sign of [1, -1]) {
    const tag = sign === 1 ? 'up' : 'down';
    const effects = {},
      lights = [];
    for (let r = 0; r < 6; r++) {
      const id = 'axis_' + tag + r;
      const p = spray(id, sign, tints[r]);
      const c = p.particle_effect.components;
      c['minecraft:particle_lifetime_expression'].max_lifetime = 0.64;
      if (r === 3) c['minecraft:emitter_local_space'] = { position: true };
      if (r === 4) c['minecraft:emitter_local_space'] = { position: true, rotation: true };
      rp('particles/' + id + '.particle.json', p);
      if (r === 0) continue;
      effects[id] = 'braid:' + id;
      lights.push({
        effect: id,
        ...(r > 1 && { locator: 'tip' + r }),
        ...(r === 5 && { bind_to_actor: false }),
      });
    }
    const identifier = 'braid:axis_' + tag;
    bp('entities/axis_' + tag + '.json', {
      format_version: '1.26.70',
      'minecraft:entity': {
        description: {
          identifier,
          is_spawnable: false,
          is_summonable: true,
          properties: { 'braid:active': { type: 'bool', client_sync: true, default: false } },
        },
        components: {
          'minecraft:physics': { has_gravity: false, has_collision: false },
          'minecraft:collision_box': { width: 0.1, height: 0.1 },
          'minecraft:type_family': { family: ['braid'] },
          'minecraft:persistent': {},
        },
        events: {
          'braid:on': { set_property: { 'braid:active': true } },
          'braid:off': { set_property: { 'braid:active': false } },
        },
      },
    });
    const gate = 'controller.animation.braid.axis_' + tag;
    rp('entity/axis_' + tag + '.entity.json', {
      format_version: '1.26.70',
      'minecraft:client_entity': {
        description: {
          identifier,
          materials: { default: 'entity_alphatest' },
          textures: { default: 'textures/entity/braid_body' },
          geometry: { default: 'geometry.braid.axis' },
          render_controllers: ['controller.render.default'],
          particle_effects: effects,
          animations: { gate },
          scripts: { animate: ['gate'] },
        },
      },
    });
    rows[gate] = {
      initial_state: 'off',
      states: {
        off: { transitions: [{ on: "q.property('braid:active')" }] },
        on: { particle_effects: lights, transitions: [{ off: "!q.property('braid:active')" }] },
      },
    };
  }
  rp('animation_controllers/axis.json', { format_version: '1.10.0', animation_controllers: rows });
  labels(rp);
  const emit = (id, y, z) =>
    start.push('particle braid:' + id + ' 0.5 ' + (94 + y).toFixed(3) + ' ' + (z + 0.5).toFixed(3));
  const spin = [];
  for (let col = 0; col < 4; col++) {
    const z = (col - 1.5) * 3.45;
    const tag = col < 2 ? 'up' : 'down',
      yaw = col % 2 === 0 ? 0 : 180;
    const xyz = '0.5 ' + (94 + axisLevels[1]).toFixed(3) + ' ' + (z + 0.5).toFixed(3);
    start.push('summon braid:axis_' + tag + ' ' + xyz + ' ' + yaw + ' 0');
    emit('label_' + 'abcd'[col], 3.95, z);
    emit('axis_' + tag + '0', axisLevels[0], z);
    spin.push(
      'tp @e[family=braid,z=' +
        (z + 0.5).toFixed(3) +
        ',x=0.5,y=' +
        (94 + axisLevels[1]).toFixed(3) +
        ',r=0.8] ' +
        xyz +
        ' ' +
        (180 - yaw) +
        ' 0',
    );
  }
  for (let r = 0; r < 6; r++) for (const z of [-7.4, 7.4]) emit('label_' + (r + 1), axisLevels[r], z);
  for (const [name, commands] of Object.entries({
    axis: start,
    spin,
    on: ['event entity @e[family=braid] braid:on'],
    off: ['event entity @e[family=braid] braid:off'],
  })) {
    bp('functions/braid/' + name + '.mcfunction', commands.join('\n') + '\n');
  }
}
