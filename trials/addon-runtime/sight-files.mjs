// A camera-relative, scaled marker. All three tiers belong to one actor.
export function sightFiles() {
  const id = 'aw:sightmark', rp = {};
  const real = (a, b, v) => ({ type: 'float', range: [a, b], default: v, client_sync: true });
  const bp = { 'sight.json': { format_version: '1.21.90', 'minecraft:entity': {
    description: { identifier: id, is_spawnable: false, is_summonable: true, properties: {
      'aw:tx': real(-30000000, 30000000, 0), 'aw:ty': real(-2048, 2048, 0),
      'aw:tz': real(-30000000, 30000000, 0), 'aw:depth': real(4, 192, 16),
      'aw:span': real(0.5, 1024, 4),
      'aw:bands': { type: 'int', range: [0, 7], default: 0, client_sync: true },
      'aw:viewer': { type: 'bool', default: false, client_sync: true }
    } },
    components: {
      'minecraft:physics': { has_gravity: false, has_collision: false },
      'minecraft:collision_box': { width: 0.01, height: 0.01 },
      'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false },
      'minecraft:damage_sensor': { triggers: [{ cause: 'all', deals_damage: 'no' }] },
      'minecraft:transient': {}
    }
  } } };
  const bones = [{ name: 'root', pivot: [0, 0, 0] }], animated = {
    root: {
      position: ['16 * (v.cx + v.factor * v.ex)', '16 * (v.cy + v.factor * v.ey)', '-16 * (v.cz + v.factor * v.ez)'],
      scale: 'v.factor * v.span'
    }
  };
  // Cube units are sixteenths of the pitch between adjacent samples.
  const box = (x, y, z, w, h, d, color) => ({
    origin: [x - w / 2, y - h / 2, z - d / 2], size: [w, h, d],
    uv: Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map(face =>
      [face, { uv: [3, color * 32 + 3], uv_size: [4, 4] }]))
  });
  for (let i = 0; i < 3; i++) {
    const name = ['tail', 'eye', 'crown'][i], y = (i - 1) * 16, cubes = [];
    const layer = (h, w, size, c) => cubes.push(box(0, y + h, 0, w, size, w, c));
    if (i === 0) {
      for (let j = 0; j < 5; j++) layer(5 - j * 2.6, 17 - j * 3.5, 2.6, [1, 2, 4, 2, 6][j]);
    } else if (i === 1) {
      layer(-6, 16, 2, 1);
      layer(0, 19, 10, 7);
      layer(6, 16, 2, 1);
      for (const k of [-1, 1]) {
        for (const [w, h, c, offset] of [[15, 10, 1, 9.6], [10, 7, 5, 9.9], [4, 7, 1, 10.2], [2, 2, 6, 10.5]]) {
          cubes.push(box(0, y, k * offset, w, h, 0.4, c), box(k * offset, y, 0, 0.4, h, w, c));
        }
      }
    } else {
      for (const [at, w, size, c] of [[-6, 15, 2, 2], [-3, 19, 4, 4], [0, 14, 2, 1],
        [2, 9, 2, 4], [4, 5, 2, 2], [6, 2, 2, 6]]) layer(at, w, size, c);
    }
    bones.push({ name, parent: 'root', pivot: [0, y, 0], cubes });
    animated[name] = { scale: 'math.mod(math.floor(v.mask / ' + (1 << i) + '), 2)' };
  }
  const pre = [
    'v.d = q.distance_from_camera; v.p = q.rotation_to_camera(0); v.yaw = q.rotation_to_camera(1);',
    'v.cx = -v.d * math.sin(v.yaw) * math.cos(v.p); v.cy = -v.d * math.sin(v.p); v.cz = v.d * math.cos(v.yaw) * math.cos(v.p);',
    "v.ex = q.property('aw:tx') - q.position(0) - v.cx; v.ey = q.property('aw:ty') - q.position(1) - v.cy;",
    "v.ez = q.property('aw:tz') - q.position(2) - v.cz; v.span = q.property('aw:span'); v.mask = q.property('aw:bands');",
    "v.factor = math.min(1, q.property('aw:depth') / math.max(1, math.sqrt(v.ex * v.ex + v.ey * v.ey + v.ez * v.ez)));"
  ];
  rp['entity/sight.entity.json'] = { format_version: '1.10.0', 'minecraft:client_entity': {
    description: { identifier: id, materials: { default: 'entity_alphatest' },
      textures: { default: 'textures/aw_sight' }, geometry: { default: 'geometry.aw_sight' },
      animations: { project: 'animation.aw.sight' }, scripts: { pre_animation: pre, animate: ['project'] },
      render_controllers: [{ 'controller.render.default': "q.property('aw:viewer')" }] }
  } };
  rp['models/entity/sight.geo.json'] = { format_version: '1.12.0', 'minecraft:geometry': [{
    description: { identifier: 'geometry.aw_sight', texture_width: 128, texture_height: 256,
      visible_bounds_width: 160, visible_bounds_height: 160, visible_bounds_offset: [0, 0, 0] }, bones
  }] };
  rp['animations/sight.animation.json'] = { format_version: '1.8.0', animations: {
    'animation.aw.sight': { loop: true, animation_length: 1, bones: animated }
  } };
  return { bp, rp };
}
