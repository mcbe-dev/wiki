import { geometry, cube, marker } from '../vane/art.mjs';
import { arrow } from '../pennant/art.mjs';
import { actor, heights, markerParticle, placement, queryNames } from './probe.mjs';

export const direct = [
  "q.bone_orientation_trs('leftarm').rotation.z",
  "q.bone_orientation_trs('leftarm').r.z",
  "v.t = q.bone_orientation_trs('leftarm'); return v.t.rotation.z;",
  "v.t = q.bone_orientation_trs('leftarm'); return v.t.r.z;",
  "q.bone_rotation('leftarm').z",
  "v.t = q.bone_rotation('leftarm'); return v.t.z;",
  "q.property('spool:pose')",
];

const value = "q.is_alive ? q.property('spool:pose') : 0";
export const planes = [
  { plate: true },
  { plate: true, invert: true },
  { rotation: value },
  { rotation: '-(' + value + ')' },
  { rotation: '-(' + value + ')', rotate: true },
  { plate: true, rotation: value },
  { plate: true, rotation: '-(' + value + ')' },
];

function texture(rp, bones) {
  const geo = geometry('rig', bones);
  geo['minecraft:geometry'][0].description.identifier = 'geometry.spool.rig';
  rp('models/entity/rig.geo.json', geo);
  rp('textures/entity/spool_marker.png', marker());
  rp('textures/particle/spool_arrow.png', arrow());
}

function client(rp, alias, effects, scripts, queryable_geometry) {
  rp('entity/' + alias + '.entity.json', {
    format_version: '1.26.70',
    'minecraft:client_entity': {
      description: {
        identifier: 'spool:' + alias,
        materials: { default: 'entity_alphatest' },
        textures: { default: 'textures/entity/spool_marker' },
        geometry: { default: 'geometry.spool.rig' },
        ...(queryable_geometry && { queryable_geometry }),
        render_controllers: ['controller.render.default'],
        animations: { pose: 'animation.spool.pose', run: 'controller.animation.spool.run' },
        scripts: { ...scripts, animate: ['pose', 'run'] },
        particle_effects: effects,
      },
    },
  });
}
function run(rp, bones, effects, on) {
  rp('animations/pose.animation.json', {
    format_version: '1.8.0',
    animations: { 'animation.spool.pose': { loop: true, animation_length: 1, bones } },
  });
  rp('animation_controllers/run.json', {
    format_version: '1.10.0',
    animation_controllers: {
      'controller.animation.spool.run': {
        initial_state: 'idle',
        states: { idle: { transitions: [{ draw: on }] }, draw: { particle_effects: effects } },
      },
    },
  });
}

export function compare(bp, rp, stage) {
  const syntax = stage === 'syntax';
  const config = syntax ? direct.map((spin) => ({ spin })) : planes;
  const bones = [],
    effects = {},
    rotations = {},
    attached = [];
  for (const [row, spec] of config.entries()) {
    const key = 'row' + (row + 1);
    const h = heights[row] * 16;
    const name = row === 0 ? 'leftarm' : key;
    bones.push({
      name,
      pivot: [0, h, 0],
      locators: { [key]: [0, h, 0] },
      cubes: [cube([-1, h - 1, -1], [2, 2, 1])],
    });
    rotations[name] = { rotation: [0, 0, "q.property('spool:pose')"] };
    const p = markerParticle(key, spec);
    const bb = p.particle_effect.components['minecraft:particle_appearance_billboard'];
    if (spec.invert) Object.assign(bb.uv, { uv: [0, 32], uv_size: [32, -32] });
    if (spec.rotate) bb.facing_camera_mode = 'rotate_xyz';
    rp('particles/' + key + '.particle.json', p);
    effects[key] = 'spool:' + key;
    attached.push({ effect: key, locator: key });
  }
  run(rp, rotations, attached, "q.property('spool:active')");
  texture(rp, bones);
  const ids = syntax ? ['parse'] : ['plane_a', 'plane_b', 'plane_c', 'plane_d'];
  for (const id of ids) {
    actor(bp, id);
    client(rp, id, effects, {});
  }
  placement(bp, rp, ids);
}

// A source arm, a second pivot one model-width away and the same attached effect on each.
// The follower only gets the sampled rotation. Neither effect evaluates a bone query.
function lever(bp, rp, id, stage, queryable) {
  bp('entities/' + id + '.json', {
    format_version: '1.26.70',
    'minecraft:entity': {
      description: { identifier: 'spool:' + id, is_spawnable: false, is_summonable: true },
      component_groups: { 'spool:removed': { 'minecraft:instant_despawn': {} } },
      components: {
        'minecraft:physics': { has_gravity: false, has_collision: false },
        'minecraft:collision_box': { width: 0.1, height: 0.1 },
        'minecraft:timer': {
          time: { min: 90, max: 90 },
          looping: false,
          time_down_event: { event: 'spool:remove', target: 'self' },
        },
      },
      events: { 'spool:remove': { add: { component_groups: ['spool:removed'] } } },
    },
  });
  const sample = "v.arm = q.bone_orientation_trs('leftarm'); v.angle = v.arm.r.z;";
  const scripts =
    stage === 'ready'
      ? {
          initialize: ['v.ready = 0; v.angle = 0;'],
          pre_animation: ['v.ready ? { ' + sample + ' }; v.ready = 1;'],
        }
      : { pre_animation: [sample] };
  client(rp, id, { arrow: 'spool:arrow' }, scripts, queryable);
}

export function arm(bp, rp, stage) {
  if (stage === 'early') {
    for (const [key, query] of Object.entries(queryNames))
      lever(bp, rp, 'early_' + key, stage, query?.replace('reader', 'rig'));
  } else lever(bp, rp, 'arm', stage);
  const markerY = 24;
  const parts = [
    ['leftarm', 27],
    ['follower', -27],
  ];
  const bones = parts.map(([name, x]) => ({
    name,
    pivot: [x, markerY, 0],
    cubes: [cube([x - 3, markerY - 3, -3], [6, 6, 6]), cube([x - 11, markerY - 1.5, -1], [10, 3, 2])],
    locators: { [name + '_tip']: [x - 17, markerY, 0] },
  }));
  texture(rp, bones);
  run(
    rp,
    {
      leftarm: { rotation: [0, 0, '92 * math.sin(q.life_time * 60)'] },
      follower: { rotation: [0, 0, 'v.angle'] },
    },
    parts.map(([name]) => ({ effect: 'arrow', locator: name + '_tip' })),
    '1.0',
  );
  const p = markerParticle('arrow', { plate: true, life: 90 });
  const bb = p.particle_effect.components['minecraft:particle_appearance_billboard'];
  Object.assign(bb.uv, { uv: [0, 32], uv_size: [32, -32] });
  rp('particles/arrow.particle.json', p);
}
