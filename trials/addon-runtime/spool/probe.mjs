import { geometry, cube, marker } from '../vane/art.mjs';
import { arrow, badge } from '../pennant/art.mjs';
import { effect } from '../pennant/effects.mjs';

export const heights = [3.15, 2.1, 1.05, 0, -1.05, -2.1, -3.15];
export const queryNames = { a: null, b: 'geometry.spool.reader', c: 'default', d: 'geometry.default' };
const pose = "q.property('spool:pose')";
const ticket = "q.property('spool:read')";
const active = "q.property('spool:active')";

export function markerParticle(id, config = {}) {
  const { plate, spin, rotation, label, life } = config;
  const spec = effect(id, 'particles_blend', {
    mode: plate ? 'emitter_transform_xy' : 'lookat_xyz',
    ...(!label && { local: { position: true } }),
    rotation,
    life: life ?? 180,
    badge: label,
  });
  let p = spec.particle_effect;
  p.description.identifier = 'spool:' + id;
  p.description.basic_render_parameters.texture = 'textures/particle/spool_' + (label || 'arrow');
  if (!label) p.components['minecraft:particle_appearance_billboard'].size = [0.43, 0.43];
  if (spin != null) p.components['minecraft:particle_initial_spin'] = { rotation: spin };
  return spec;
}
export function placement(bp, rp, ids) {
  const lines = [
    'tp @s 0.5 82 0.5 0 0',
    'fill -13 81 -13 13 107 13 black_concrete hollow',
    'fill -7 90 10 7 98 10 sea_lantern',
    'hud @s hide all',
    'camera @s set minecraft:free pos 0.5 94 9.5 rot 0 180',
  ];
  for (const t of 'abcd1234567') {
    const id = 'label_' + t;
    rp('textures/particle/spool_' + id + '.png', badge(t.toUpperCase()));
    rp('particles/' + id + '.particle.json', markerParticle(id, { label: id }));
  }
  const emit = (t, x, y) =>
    lines.push('particle spool:label_' + t + ' ' + (x + 0.5).toFixed(3) + ' ' + (y + 94).toFixed(3) + ' 0.5');
  for (const [i, id] of ids.entries()) {
    const x = (i - 1.5) * 3.45;
    lines.push('summon spool:' + id + ' ' + (x + 0.5).toFixed(3) + ' 94.0 0.5 0 0');
    emit('abcd'[i], x, 3.93);
  }
  for (const [r, h] of heights.entries()) for (const x of [-7.4, 7.4]) emit(r + 1, x, h);
  bp('functions/spool/board.mcfunction', lines.join('\n') + '\n');
}

export function actor(bp, alias) {
  const events = {},
    properties = {};
  properties['spool:pose'] = { type: 'int', range: [-180, 180], default: 0, client_sync: true };
  for (const [id, angle] of Object.entries({
    left: -90,
    minus: -30,
    flat: 0,
    small: 30,
    tilt: 60,
    right: 90,
    over: 120,
    reverse: 180,
  })) {
    events['spool:' + id] = { set_property: { 'spool:pose': angle } };
  }
  properties['spool:active'] = { type: 'bool', default: false, client_sync: true };
  properties['spool:read'] = { type: 'bool', default: false, client_sync: true };
  events['spool:sample'] = { set_property: { 'spool:read': '!' + ticket } };
  events['spool:on'] = { set_property: { 'spool:active': true } };
  events['spool:off'] = { set_property: { 'spool:active': false } };
  events['spool:remove'] = { add: { component_groups: ['spool:removed'] } };
  bp('entities/' + alias + '.json', {
    format_version: '1.26.70',
    'minecraft:entity': {
      description: { identifier: 'spool:' + alias, is_spawnable: false, is_summonable: true, properties },
      component_groups: { 'spool:removed': { 'minecraft:instant_despawn': {} } },
      components: {
        'minecraft:physics': { has_gravity: false, has_collision: false },
        'minecraft:collision_box': { width: 0.1, height: 0.1 },
        'minecraft:type_family': { family: ['spool'] },
        'minecraft:persistent': {},
      },
      events,
    },
  });
}

export function probe(bp, rp) {
  const bones = heights.map((y, i) => {
    const h = y * 16;
    return {
      name: ['leftarm', 'follower', 'bindpose', 'saved', 'readback', 'snapshot', 'continuous'][i],
      pivot: [0, h, 0],
      locators: { ['spot' + i]: [0, h, 0] },
      cubes: [cube([-1, h - 1, -1], [2, 2, 1])],
    };
  });
  const geo = geometry('reader', bones);
  geo['minecraft:geometry'][0].description.identifier = 'geometry.spool.reader';
  rp('models/entity/reader.geo.json', geo);
  rp('textures/entity/spool_marker.png', marker());
  rp('textures/particle/spool_arrow.png', arrow());
  const parts = [
    ['source', { plate: true }],
    ['copy', { plate: true }],
    ['base', { plate: true }],
    ['saved', { spin: '(v.angle ?? 0)' }, 'v.angle = v.sample ?? 0;'],
    [
      'readback',
      { spin: '(v.angle ?? 0)' },
      "v.sample_trs = q.bone_orientation_trs('leftarm'); v.angle = v.sample_trs.r.z;",
    ],
    ['snapshot', { spin: '(v.angle ?? 0)' }, 'v.angle = ' + pose + ';'],
    ['continuous', { rotation: 'q.is_alive ? ' + pose + ' : 0' }],
  ];
  const effects = {},
    keys = [];
  for (const [i, [id, spec, script]] of parts.entries()) {
    effects[id] = 'spool:' + id;
    keys.push({ effect: id, locator: 'spot' + i, ...(script && { pre_effect_script: script }) });
    rp('particles/' + id + '.particle.json', markerParticle(id, spec));
  }
  rp('animations/reader.animation.json', {
    format_version: '1.8.0',
    animations: {
      'animation.spool.pose': {
        loop: true,
        animation_length: 1,
        bones: {
          leftarm: { rotation: [0, 0, pose] },
          follower: { rotation: [0, 0, 'v.sample'] },
          bindpose: { rotation: [0, 0, 'v.base'] },
        },
      },
      'animation.spool.emit': { animation_length: 150, particle_effects: { 0.2: keys } },
    },
  });
  const gate = 'controller.animation.spool.run';
  rp('animation_controllers/reader.json', {
    format_version: '1.10.0',
    animation_controllers: {
      [gate]: {
        initial_state: 'off',
        states: { off: { transitions: [{ on: active }] }, on: { animations: ['emit'] } },
      },
    },
  });
  const ids = [];
  for (const [letter, queryable_geometry] of Object.entries(queryNames)) {
    const id = 'read_' + letter;
    ids.push(id);
    actor(bp, id);
    rp('entity/' + id + '.entity.json', {
      format_version: '1.26.70',
      'minecraft:client_entity': {
        description: {
          identifier: 'spool:' + id,
          materials: { default: 'entity_alphatest' },
          textures: { default: 'textures/entity/spool_marker' },
          geometry: { default: 'geometry.spool.reader' },
          ...(queryable_geometry && { queryable_geometry }),
          render_controllers: ['controller.render.default'],
          animations: { pose: 'animation.spool.pose', emit: 'animation.spool.emit', run: gate },
          scripts: {
            initialize: ['v.read = 0; v.sample = 0; v.base = 0;'],
            pre_animation: [
              ticket +
                ' != v.read ? { v.read = ' +
                ticket +
                "; v.trs = q.bone_orientation_trs('leftarm'); v.sample = v.trs.r.z; v.bind = q.bone_rotation('leftarm'); v.base = v.bind.z; };",
            ],
            animate: ['pose', 'run'],
          },
          particle_effects: effects,
        },
      },
    });
  }
  placement(bp, rp, ids);
}
