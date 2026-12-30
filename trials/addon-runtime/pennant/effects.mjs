export const stock = ['particles_alpha', 'particles_blend', 'particles_add'];
export const custom = {
  'pennant_double:particles_alpha': { '+states': ['DisableCulling'] },
  'pennant_single:particles_blend': { '-states': ['DisableCulling'] },
  'pennant_glow:particles_add': { '-states': ['DisableCulling'] },
  'pennant_soft:particles_alpha': { '+states': ['Blending', 'DisableDepthWrite'], '-defines': ['ALPHA_TEST'] },
};
export const materials = [...stock, ...Object.keys(custom).map(s => s.split(':')[0])];

export const rooms = {
  xy: { center: [0.5, 94, 0.5], side: [1, 0, 0], up: [0, 1, 0], normal: [0, 0, 1] },
  yz: { center: [32.5, 94, 0.5], side: [0, 0, -1], up: [0, 1, 0], normal: [1, 0, 0] },
  xz: { center: [-31.5, 94, 0.5], side: [1, 0, 0], up: [0, 0, -1], normal: [0, 1, 0] },
  rack: { center: [0.5, 94, 32.5], side: [1, 0, 0], up: [0, 1, 0], normal: [0, 0, 1] },
};

export function layouts(plane) {
  const { side, normal } = rooms[plane];
  const aligned = 'emitter_transform_' + plane;
  return [
    { mode: 'lookat_xyz' },
    { mode: aligned },
    { mode: 'direction_z', vector: normal },
    { mode: 'direction_z', vector: normal.map(v => -v) },
    { mode: 'direction_x', vector: side },
    { mode: aligned, flipUV: true },
    { mode: aligned, flipWidth: true },
  ];
}

export function effect(id, material, spec) {
  const { mode, vector, flipUV, flipWidth, local, rotation, badge, life = 300 } = spec;
  const n = badge ? 16 : 32;
  const texture = 'textures/particle/pennant_' + (badge || 'arrow');
  return { format_version: '1.10.0', particle_effect: {
    description: { identifier: 'pennant:' + id, basic_render_parameters: { material, texture } },
    components: {
      ...(local && { 'minecraft:emitter_local_space': local }),
      'minecraft:emitter_rate_instant': { num_particles: 1 },
      'minecraft:emitter_lifetime_once': { active_time: life },
      'minecraft:emitter_shape_point': { offset: [0, 0, 0] },
      'minecraft:particle_lifetime_expression': { max_lifetime: life },
      ...(rotation && { 'minecraft:particle_motion_parametric': { relative_position: [0, 0, 0], rotation } }),
      'minecraft:particle_appearance_billboard': {
        size: badge ? [0.36, 0.36] : [flipWidth ? -0.53 : 0.53, 0.48], facing_camera_mode: mode,
        ...(vector && { direction: { mode: 'custom', custom_direction: vector } }),
        uv: { texture_width: n, texture_height: n, uv: [flipUV ? n : 0, 0], uv_size: [flipUV ? -n : n, n] },
      },
    },
  } };
}

export const axes = { xy: [0, 180, 0, 0], yz: [0, 90, 0, -90], xz: [90, 180, -90, 180], rack: [0, 180, 0, 0] };
const point = p => p.map(x => x.toFixed(2)).join(' ');

export function camera(plane, sign) {
  const { center, normal } = rooms[plane];
  const eye = center.map((p, k) => p + sign * 9 * normal[k]);
  const at = sign > 0 ? 0 : 2;
  return 'camera @s set minecraft:free pos ' + point(eye) + ' rot ' + axes[plane].slice(at, at + 2).join(' ');
}

// Degrees away from +/-Y. Columns D and E straddle acos(0.999).
export const tilts = [0, 1, 2.5, 2.562, 2.563, 2.6, 8];

export function tilt(col, row) {
  const angle = tilts[col] * Math.PI / 180;
  const k = row === 6 ? 6 : 1;
  const y = k * Math.cos(angle) * ([2, 3, 5].includes(row) ? -1 : 1);
  const d = k * Math.sin(angle);
  const vector = [1, 3, 4, 6].includes(row) ? [d, y, 0] : [0, y, d];
  const material = row === 4 || row === 5 ? 'particles_blend' : 'particles_alpha';
  return { mode: 'direction_z', vector, material };
}

export function setup(plane, rp, tilted = false) {
  const { center, side, up } = rooms[plane];
  const offset = (u, v) => point(center.map((p, k) => p + u * side[k] + v * up[k]));
  const [x, y, z] = center.map(Math.floor);
  const corner = d => [x + d, y + d, z + d].join(' ');
  const lines = [
    'tp @s ' + point([x + 0.5, y - 12, z + 0.5]) + ' 0 0',
    'fill ' + corner(-13) + ' ' + corner(13) + ' black_concrete hollow',
    'hud @s hide all',
    camera(plane, 1),
  ];
  const isRack = plane === 'rack';
  const cols = isRack ? 4 : materials.length, rows = 7;
  for (let col = 0; col < cols; col++) {
    const u = (col - (cols - 1) / 2) * 1.9;
    const key = 'abcdefg'[col];
    lines.push('particle pennant:label_' + key + ' ' + offset(u, 4.0));
    if (isRack) {
      lines.push('summon pennant:rig_' + key + ' ' + offset(u, 0) + ' 0 0');
      continue;
    }
    for (const [i, layout] of layouts(plane).entries()) {
      const id = plane + '_' + key + (i + 1);
      const spec = tilted ? tilt(col, i) : layout;
      rp('particles/' + id + '.particle.json', effect(id, spec.material ?? materials[col], spec));
      lines.push('particle pennant:' + id + ' ' + offset(u, (3 - i) * 1.05));
    }
  }
  for (let r = 1; r <= rows; r++) for (const sign of [-1, 1]) {
    lines.push('particle pennant:label_' + r + ' ' + offset(sign * (isRack ? 4.4 : 7.1), (4 - r) * 1.05));
  }
  return lines.join('\n') + '\n';
}
