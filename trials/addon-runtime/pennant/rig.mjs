import { cube, geometry } from '../vane/art.mjs';
import { paint } from './art.mjs';
import { effect } from './effects.mjs';

export const modes = [
  { mode: 'lookat_xyz' },
  { mode: 'emitter_transform_xy' },
  { mode: 'direction_z', vector: [0, 0, 1] },
  { mode: 'direction_x', vector: [1, 0, 0] },
  { mode: 'direction_y', vector: [0, 1, 0] },
  { mode: 'emitter_transform_yz' },
  { mode: 'emitter_transform_xz' },
];

export function rig(bp, rp) {
  const [bones, pose] = [[], {}];
  const events = {}, properties = {};
  for (const [name, on, off] of [['active', 'start', 'stop'], ['roll', 'roll', 'flat'],
    ['turn', 'turn', 'front'], ['pitch', 'pitch', 'level']]) {
    properties['pennant:' + name] = { type: 'bool', default: false, client_sync: true };
    for (const [event, value] of [[on, true], [off, false]]) {
      events['pennant:' + event] = { set_property: { ['pennant:' + name]: value } };
    }
  }
  const axis = name => "90 * q.property('pennant:" + name + "')";
  for (const i of modes.keys()) {
    const y = (3 - i) * 16.8, name = 'bar' + i;
    bones.push({ name, pivot: [0, y, 0], locators: { ['tip' + i]: [0, y, 0] },
      cubes: [cube([-4, y - 8, -0.5], [8, 1, 1]), cube([-4, y - 7, -0.5], [1, 1, 1])] });
    pose[name] = { rotation: ['pitch', 'turn', 'roll'].map(axis) };
  }
  const model = geometry('rig', bones);
  model['minecraft:geometry'][0].description.identifier = 'geometry.pennant.rig';
  rp('models/entity/rig.geo.json', model);
  rp('textures/entity/pennant_rig.png', paint());
  rp('animations/rig.animation.json', { format_version: '1.8.0', animations: {
    'animation.pennant.pose': { loop: true, animation_length: 1, bones: pose },
  } });
  const controllers = {};
  for (const key of 'abcd') {
    const identifier = 'pennant:rig_' + key, gate = 'controller.animation.pennant.' + key;
    const bind = key === 'a' ? {} : { local: key === 'b' ? { position: true } :
      { position: true, rotation: true } };
    const particle_effects = {}, lights = [];
    for (const [i, layout] of modes.entries()) {
      const alias = 'mark_' + key + (i + 1);
      const spec = { ...layout, ...bind, ...(key === 'd' && { rotation: axis('roll') }) };
      rp('particles/' + alias + '.particle.json', effect(alias, 'particles_blend', spec));
      particle_effects[alias] = 'pennant:' + alias;
      lights.push({ effect: alias, locator: 'tip' + i });
    }
    bp('entities/rig_' + key + '.json', { format_version: '1.26.70', 'minecraft:entity': {
      description: { identifier, is_spawnable: false, is_summonable: true, properties },
      components: {
        'minecraft:type_family': { family: ['pennant_rig'] }, 'minecraft:persistent': {},
        'minecraft:physics': { has_collision: false, has_gravity: false },
        'minecraft:collision_box': { width: 0.1, height: 0.1 },
      }, events,
    } });
    rp('entity/rig_' + key + '.entity.json', { format_version: '1.10.0', 'minecraft:client_entity': {
      description: {
        identifier, materials: { default: 'entity_alphatest' }, textures: { default: 'textures/entity/pennant_rig' },
        geometry: { default: 'geometry.pennant.rig' }, render_controllers: ['controller.render.default'],
        animations: { pose: 'animation.pennant.pose', gate }, scripts: { animate: ['pose', 'gate'] }, particle_effects,
      },
    } });
    controllers[gate] = { initial_state: 'off', states: {
      off: { transitions: [{ on: "q.property('pennant:active')" }] },
      on: { particle_effects: lights, transitions: [{ off: "!q.property('pennant:active')" }] },
    } };
  }
  rp('animation_controllers/rig.json', { format_version: '1.10.0', animation_controllers: controllers });
}
