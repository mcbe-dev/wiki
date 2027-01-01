import { png } from '../lumen/art.mjs';
import { cube, geometry } from '../vane/art.mjs';
import { particle } from '../gleam/art.mjs';

const inks = [
  [31, 46, 68],
  [132, 65, 34],
  [240, 153, 63],
  [255, 225, 137],
  [255, 98, 50],
  [26, 161, 236],
  [115, 246, 255],
  [250, 251, 218],
];
function tile(i, origin, size) {
  const c = cube(origin, size, 1, 1);
  for (const face of Object.values(c.uv)) face.uv = [i, 2];
  return c;
}
const slab = (i, w, y, h, d = w) => tile(i, [-w / 2, y, -d / 2], [w, h, d]);
const hub = [
  slab(1, 9, 21, 12),
  slab(2, 12, 23.5, 7),
  slab(3, 7, 20, 14),
  slab(7, 7, 23.5, 7, 13),
  slab(7, 13, 23.5, 7, 7),
  slab(0, 5, 34, 1),
  slab(3, 3, 35, 2),
];
function fins(side) {
  const start = (x, w) => (side === 1 ? x : -x - w);
  const beam = (i, x, y, w, h, d) => tile(i, [start(x, w), y, -d / 2], [w, h, d]);
  return {
    name: side === 1 ? 'left' : 'right',
    parent: 'hub',
    pivot: [side * 5, 27, 0],
    cubes: [
      beam(0, 5, 25, 9, 4, 3),
      beam(2, 6, 26, 8, 2, 4),
      beam(3, 12, 24, 2, 6, 2),
      beam(side === 1 ? 4 : 5, 14, 22, 2, 10, 3),
      beam(side === 1 ? 3 : 6, 16, 25, 2, 5, 2),
    ],
  };
}
const dial = [
  {
    name: 'base',
    pivot: [0, 0, 0],
    locators: { state: [0, 91, 0], spell: [0, 106, 0] },
    cubes: [
      slab(0, 18, 0, 2),
      slab(1, 16, 2, 2),
      slab(2, 14, 4, 2),
      slab(0, 10, 6, 5),
      slab(5, 11, 7, 1),
      slab(2, 13, 11, 2),
      slab(3, 9, 13, 2),
    ],
  },
  { name: 'hub', pivot: [0, 27, 0], cubes: hub },
  fins(1),
  fins(-1),
];
export function mesh(rp, id, bones) {
  const g = geometry(id, bones);
  g['minecraft:geometry'][0].description.identifier = 'geometry.tabor.' + id;
  rp('models/entity/' + id + '.geo.json', g);
}
export function client(rp, id, mesh, more = {}) {
  rp('entity/' + id + '.entity.json', {
    format_version: '1.26.70',
    'minecraft:client_entity': {
      description: {
        identifier: 'tabor:' + id,
        materials: { default: 'entity_alphatest' },
        textures: { default: 'textures/entity/tabor' },
        geometry: { default: 'geometry.tabor.' + mesh },
        render_controllers: ['controller.render.default'],
        ...more,
      },
    },
  });
}
const lift = (height, angle, speed) => ({
  loop: true,
  animation_length: 1.2,
  bones: {
    hub: {
      position: [0, height + ' + 1.5 * math.sin(q.anim_time * 300)', 0],
      rotation: [0, speed + ' * math.sin(q.anim_time * 300)', 0],
    },
    left: { rotation: [0, 0, angle + ' + 11 * math.sin(q.anim_time * 300)'] },
    right: { rotation: [0, 0, -angle + ' - 11 * math.sin(q.anim_time * 300)'] },
  },
});
export const clips = {
  'animation.tabor.casting': lift(22, 48, 14),
  'animation.tabor.flare': lift(22, 48, 14),
  'animation.tabor.crescent': lift(44, -49, -21),
  'animation.tabor.fold': lift(22, 75, 39),
  'animation.tabor.open': lift(44, 0, 0),
};
export const steps = [
  { flare: 'q.is_casting && q.spellcolor.r > q.spellcolor.b' },
  { crescent: 'q.is_casting && q.spellcolor.b > q.spellcolor.r' },
];
const aliases = { flare: 'animation.tabor.flare', crescent: 'animation.tabor.crescent' };
const blue = "q.property('tabor:blue')";
export function routing(link) {
  if (link === 'unused' || link === 'name')
    return {
      animations: { casting: 'animation.tabor.casting' },
      animate: link === 'name' ? [{ casting: 'q.is_casting' }] : [],
    };
  if (link === 'target') return { animations: aliases, animate: [{ flare: 'q.has_target' }] };
  if (link === 'property')
    return {
      animations: aliases,
      animate: [{ flare: 'q.is_casting && !' + blue }, { crescent: 'q.is_casting && ' + blue }],
    };
  if (link === 'jump')
    return {
      animations: { fold: 'animation.tabor.fold', open: 'animation.tabor.open' },
      animate: [{ fold: "q.property('tabor:ready')" }, { open: "q.property('tabor:window')" }],
    };
  return { animations: aliases, animate: steps };
}
export function install(rp) {
  rp(
    'textures/entity/tabor.png',
    png(8, (x) => [...inks[x], 255]),
  );
  mesh(rp, 'dial', dial);
  mesh(rp, 'small', [{ name: 'body', pivot: [0, 0, 0], cubes: [slab(6, 4, 0, 4)] }]);
  mesh(rp, 'dummy', [
    {
      name: 'body',
      pivot: [0, 0, 0],
      cubes: [
        slab(0, 11, 0, 2),
        slab(2, 8, 2, 2),
        slab(1, 4, 4, 7),
        slab(3, 9, 11, 2),
        slab(5, 7, 13, 4),
        slab(6, 4, 17, 2),
      ],
    },
  ]);
  rp('animations/tabor.animation.json', { format_version: '1.8.0', animations: clips });
  client(rp, 'dummy', 'dummy');
}
export function motion(rp, { id, link }, panel = false) {
  const { animations, animate } = routing(link);
  const debug = link === 'jump' ? 'route' : 'cast';
  client(rp, id, 'dial', {
    animations: { ...animations, ...(panel && { lights: 'controller.animation.tabor.lights' }) },
    scripts: { animate: [...animate, ...(panel ? ['lights'] : [])] },
    ...(panel && { particle_effects: { state: 'tabor:state', spell: 'tabor:' + debug } }),
  });
}
const patterns = ['25755', '65656', '34443', '65556', '74647', '74644', '34553', '55755'];
export function labels(rp) {
  for (const [i, row] of patterns.entries()) {
    const tag = 'tag_' + i;
    rp(
      'textures/particle/' + tag + '.png',
      png(16, (x, y) => {
        const a = (x - 5) >> 1,
          b = (y - 3) >> 1;
        return a >= 0 && a < 3 && b >= 0 && b < 5 && +row[b] & (4 >> a)
          ? [255, 218, 135, 255]
          : [20, 35, 57, 255];
      }),
    );
    const p = particle({ id: tag, color: [1, 1, 1, 1] }, 0.35).particle_effect;
    p.description.identifier = 'tabor:' + tag;
    p.description.basic_render_parameters.texture = 'textures/particle/' + tag;
    delete p.components['minecraft:emitter_local_space'];
    p.components['minecraft:particle_lifetime_expression'] = { max_lifetime: 300 };
    rp('particles/' + tag + '.particle.json', { format_version: '1.10.0', particle_effect: p });
  }
}
export function meters(rp, jump) {
  rp(
    'textures/particle/tabor.png',
    png(16, (x, y) => [255, 255, 255, (x - 7.5) ** 2 + (y - 7.5) ** 2 < 54 ? 255 : 0]),
  );
  const samples = {
    state: ['q.is_casting ? 0.12 : 0.2', 'q.is_casting ? 0.96 : 0.25', 'q.has_target ? 1 : 0.34', 1],
    ...(jump
      ? {
          route: [
            "q.is_alive && q.property('tabor:ready') ? 1 : 0.2",
            "q.is_alive && q.property('tabor:window') ? 1 : 0.25",
            0.34,
            1,
          ],
        }
      : { cast: ['q.spellcolor.r', 'q.spellcolor.g', 'q.spellcolor.b', 1] }),
  };
  for (const [id, color] of Object.entries(samples)) {
    const fx = particle({ id, color }, 0.32);
    fx.particle_effect.description.identifier = 'tabor:' + id;
    fx.particle_effect.description.basic_render_parameters.texture = 'textures/particle/tabor';
    rp('particles/' + id + '.particle.json', fx);
  }
  rp('animation_controllers/lights.json', {
    format_version: '1.10.0',
    animation_controllers: {
      'controller.animation.tabor.lights': {
        initial_state: 'idle',
        states: {
          idle: { transitions: [{ active: '1.0' }] },
          active: {
            particle_effects: [
              { effect: 'state', locator: 'state' },
              { effect: 'spell', locator: 'spell' },
            ],
          },
        },
      },
    },
  });
}
