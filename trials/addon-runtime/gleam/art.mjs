import { png } from '../lumen/art.mjs';
import { cube, geometry, marker } from '../vane/art.mjs';

const digits = {
  1: '26227',
  2: '71747',
  3: '71717',
  4: '55711',
  5: '74717',
  6: '74757',
  7: '71111',
  8: '75757',
  A: '25755',
  B: '65656',
  C: '34443',
  D: '65556',
  E: '74647',
  F: '74644',
  G: '34553',
  H: '55755',
  I: '72227',
  J: '11152',
  K: '55655',
  L: '44447',
};
function label(sign) {
  return png(32, (x, y) => {
    const i = Math.floor((x - 10) / 4),
      j = Math.floor((y - 6) / 4);
    if (i >= 0 && i < 3 && j >= 0 && j < 5 && +digits[sign][j] & (4 >> i)) return [255, 221, 129, 255];
    return [18, 35, 52, 255];
  });
}
export function particle(
  { id, color, freeze, steady, material = 'particles_alpha', texture = 'white' },
  size = 0.32,
) {
  return {
    format_version: '1.10.0',
    particle_effect: {
      description: {
        identifier: 'gleam:' + id,
        basic_render_parameters: { material, texture: 'textures/particle/gleam_' + texture },
      },
      components: {
        'minecraft:emitter_lifetime_once': { active_time: 110 },
        ...(steady
          ? { 'minecraft:emitter_rate_steady': { spawn_rate: 12, max_particles: 1 } }
          : { 'minecraft:emitter_rate_instant': { num_particles: 1 } }),
        ...(freeze && { 'minecraft:emitter_initialization': { creation_expression: freeze } }),
        'minecraft:emitter_shape_point': { offset: [0, 0, 0] },
        'minecraft:emitter_local_space': { position: true },
        'minecraft:particle_lifetime_expression': {
          max_lifetime: steady ? 0.34 : 108,
          expiration_expression: '!q.is_alive',
        },
        'minecraft:particle_appearance_billboard': {
          size: [size, size],
          facing_camera_mode: 'rotate_xyz',
          uv: { texture_width: 16, texture_height: 16, uv: [0, 0], uv_size: [16, 16] },
        },
        'minecraft:particle_appearance_tinting': { color },
      },
    },
  };
}
export function geometryFor(rp, id, bones) {
  const g = geometry(id, bones);
  g['minecraft:geometry'][0].description.identifier = 'geometry.gleam.' + id;
  rp('models/entity/' + id + '.geo.json', g);
}
export function client(rp, id, mesh, description = {}) {
  rp('entity/' + id + '.entity.json', {
    format_version: '1.26.70',
    'minecraft:client_entity': {
      description: {
        identifier: 'gleam:' + id,
        materials: { default: 'entity_alphatest' },
        textures: { default: 'textures/entity/gleam_body' },
        geometry: { default: 'geometry.gleam.' + mesh },
        render_controllers: ['controller.render.default'],
        ...description,
      },
    },
  });
}

export function put(rp, spec) {
  const id = spec.particle_effect.description.identifier.split(':')[1];
  rp('particles/' + id + '.particle.json', spec);
}

export function support(rp) {
  rp('textures/entity/gleam_body.png', marker());
  rp(
    'textures/particle/gleam_white.png',
    png(16, () => [255, 255, 255, 255]),
  );
  geometryFor(rp, 'small', [{ name: 'body', pivot: [0, 0, 0], cubes: [cube([-1, 0, -1], [2, 2, 2])] }]);
}

export const heights = [8.44, 7.44, 6.44, 5.44, 4.44, 3.44, 2.44, 1.44];
export function board(bp, rp, actors, rows, background) {
  const commands = [
    'tp @s 0.5 83 0.5 0 0',
    'fill -14 81 -9 15 105 14 black_concrete hollow',
    'fill -12 89 -6 13 89 6 black_concrete',
    'fill -10 103 4 11 103 6 sea_lantern',
    'hud @s hide all',
    'camera @s set minecraft:free pos 0.5 95.8 11.5 rot 0 180',
  ];
  const tag = (name, x, y) =>
    commands.push(
      'particle gleam:sign_' + name.toLowerCase() + ' ' + x.toFixed(3) + ' ' + y.toFixed(3) + ' 0.5',
    );
  for (const sign of '12345678ABCDEFGHIJKL') {
    const name = 'sign_' + sign.toLowerCase();
    rp('textures/particle/gleam_' + name + '.png', label(sign));
    const spec = particle({ id: name, texture: name, color: [1, 1, 1, 1] }, 0.32);
    const c = spec.particle_effect.components;
    delete c['minecraft:emitter_local_space'];
    c['minecraft:particle_lifetime_expression'] = { max_lifetime: 190 };
    put(rp, spec);
  }
  const locators = {};
  for (const [i, y] of heights.entries()) {
    locators['tip' + i] = [0, y * 16, 0];
    tag(String(i + 1), -9.16, 90 + y);
    tag(String(i + 1), 10.16, 90 + y);
  }
  geometryFor(rp, 'board', [
    { name: 'body', pivot: [0, 0, 0], locators, cubes: [cube([-1, 0, -1], [2, 1, 2])] },
  ]);
  const written = new Set();
  const animations = { chart: 'controller.animation.gleam.chart' };
  const all = heights.map((_, i) => ({ effect: 'test' + i, locator: 'tip' + i }));
  rp('animation_controllers/chart.json', {
    format_version: '1.10.0',
    animation_controllers: {
      [animations.chart]: {
        initial_state: 'idle',
        states: { idle: { transitions: [{ active: '1.0' }] }, active: { particle_effects: all } },
      },
    },
  });
  for (const [i, s] of actors.entries()) {
    tag('ABCDEFGHIJKL'[i], s.x, 90.42);
    const effects = {};
    for (const [j, row] of rows(s).entries()) {
      if (!written.has(row.id)) {
        put(rp, particle(row));
        written.add(row.id);
      }
      effects['test' + j] = 'gleam:' + row.id;
    }
    client(rp, s.id, 'board', { animations, scripts: { animate: ['chart'] }, particle_effects: effects });
  }
  if (background) background(rp, commands);
  bp('functions/gleam/board.mcfunction', commands.join('\n') + '\n');
}
