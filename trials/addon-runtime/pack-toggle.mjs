import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const version = '1.0.0';
const uuid = i => '4374fc1d-fe5f-495c-8b84-eb546c6c0c' + String(i).padStart(2, '0');
const json = data => Buffer.from(JSON.stringify(data, null, 2) + '\n');
const code = file => Buffer.from(readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
const identifier = 'aw:toggle_board';
const format_version = '1.21.130';
const glyphs = {
  B: [30, 17, 17, 30, 17, 17, 30], R: [30, 17, 17, 30, 20, 18, 17],
  P: [30, 17, 17, 30, 16, 16, 16], O: [14, 17, 17, 17, 17, 17, 14],
  N: [17, 25, 25, 21, 19, 19, 17], F: [31, 16, 16, 30, 16, 16, 16],
};
function panel(x, y, rp, on) {
  const color = on ? [81, 241, 190] : [255, 167, 98];
  const word = (rp ? 'RP' : 'BP') + (on ? ' ON' : ' OFF');
  const dx = x - 18;
  if (dx >= 0 && y >= 4 && y <= 10 && dx % 6 < 5) {
    const row = glyphs[word[Math.floor(dx / 6)]]?.[y - 4];
    if (row & (16 >> (dx % 6))) return dx < 12 ? [244, 250, 255] : color;
  }
  const lamp = (x - 10) ** 2 + (y - 7) ** 2;
  if (lamp <= 10 && (on || lamp >= 5)) return color;
  return y === 0 || y === 15 ? [61, 80, 104] : [20, 32, 52];
}

function icon(rp) {
  return png(128, 128, (u, v) => {
    const x = Math.floor(u / 4), y = Math.floor(v / 4);
    const color = rp ? [81, 241, 190] : [255, 167, 98];
    const dark = [20, 32, 52];
    if (Math.min(x, y, 31 - x, 31 - y) < 2) return color;
    const lamp = (x - 15.5) ** 2 + (y - 10) ** 2;
    if (lamp <= 27) return color;
    const dx = x - 10;
    const ch = dx < 6 ? (rp ? 'R' : 'B') : 'P';
    if (dx >= 0 && dx < 11 && dx !== 5 && y >= 19 && y <= 25 && (glyphs[ch][y - 19] & (16 >> (dx % 6)))) {
      return [247, 253, 255];
    }
    return dark;
  });
}

function pack(name, n, rp, setting) {
  const type = rp ? 'resources' : 'data';
  const i = n + (rp ? 3 : 0);
  return {
    format_version: 3,
    header: {
      name: name + (rp ? ' RP' : ' BP'), description: rp ? 'Change the display light.' : 'Change the world light.',
      uuid: uuid(i), version, min_engine_version: '1.26.70',
    },
    modules: [{ type, uuid: uuid(i + 1), version }],
    metadata: { authors: ['MCBE Dev Wiki'] },
    settings: [{ type: 'toggle', name: setting, text: rp ? 'Display light' : 'World light', default: !rp }],
  };
}

function particle() {
  return {
    'manifest.json': { ...pack('Pocket Light', 10, true, 'aw:display'), capabilities: ['pbr'] },
    'particles/pocket_light.particle.json': {
      format_version: '1.10.0',
      particle_effect: {
        description: {
          identifier: 'aw:pocket_light',
          basic_render_parameters: { material: 'particles_alpha', texture: 'textures/particle/aw_pocket_light' },
        },
        components: {
          'minecraft:emitter_rate_instant': { num_particles: 1 },
          'minecraft:emitter_lifetime_once': { active_time: 1 },
          'minecraft:emitter_shape_point': {},
          'minecraft:particle_lifetime_expression': { max_lifetime: 180 },
          'minecraft:particle_initial_speed': 0,
          'minecraft:particle_appearance_billboard': {
            size: [1.25, 0.3125], facing_camera_mode: 'lookat_xyz',
            uv: { texture_width: 64, texture_height: 32,
              uv: [0, "16 * q.is_pack_setting_enabled('aw:display')"], uv_size: [64, 16] },
          },
        },
      },
    },
    'textures/particle/aw_pocket_light.png': png(64, 32, (x, y) => panel(x, y % 16, true, y >= 16)),
  };
}

function pair(name, n, kind) {
  const lab = kind !== 'duet';
  const direct = kind === 'missing';
  const rpKey = kind === 'twins' ? 'aw:beacon' : 'aw:display';
  const queryKey = direct ? 'aw:beacon' : rpKey;
  const query = "q.is_pack_setting_enabled('" + queryKey + "')";
  const manifest = pack(name, n, false, 'aw:beacon');
  manifest.modules.push({ type: 'script', language: 'javascript', uuid: uuid(n + 2), version, entry: 'scripts/main.js' });
  manifest.dependencies = [{ uuid: uuid(n + 3), version }, { module_name: '@minecraft/server', version: '2.12.0' }];
  const bp = {
    'manifest.json': manifest,
    'scripts/main.js': lab ? Buffer.concat([code('pack-toggle.js'), Buffer.from("import './probe.js';\n")]) : code('pack-toggle.js'),
    'entities/toggle_board.json': {
      format_version,
      'minecraft:entity': {
        description: {
          identifier, is_spawnable: false, is_summonable: true, is_experimental: false,
          properties: {
            'aw:relay': { type: 'bool', default: false, client_sync: true },
            ...(lab ? { 'aw:direct': { type: 'bool', default: false } } : {}),
          },
        },
        components: {
          'minecraft:physics': { has_gravity: false, has_collision: false },
          'minecraft:collision_box': { width: 0.1, height: 0.1 },
          'minecraft:persistent': {},
        },
        ...(lab ? { events: { 'aw:sample': { set_property: { 'aw:direct': direct ? query : true } } } } : {}),
      },
    },
  };
  if (lab) bp['scripts/probe.js'] = code('pack-toggle-probe.js');
  const names = ['off_off', 'on_off', 'off_on', 'on_on'];
  const faces = Object.fromEntries(['north', 'south', 'west', 'east', 'up', 'down'].map(face =>
    [face, { uv: [0, 0], uv_size: [64, 32] }]));
  const rp = {
    'manifest.json': { ...pack(name, n, true, rpKey), capabilities: ['pbr'] },
    'entity/toggle_board.entity.json': {
      format_version,
      'minecraft:client_entity': { description: {
        identifier, materials: { default: 'entity_alphatest' }, geometry: { default: 'geometry.aw_toggle_board' },
        textures: Object.fromEntries(names.map(key => [key, 'textures/entity/aw_toggle_board/' + key])),
        render_controllers: ['controller.render.aw_toggle_board'],
      } },
    },
    'models/entity/toggle_board.geo.json': {
      format_version: '1.12.0',
      'minecraft:geometry': [{
        description: { identifier: 'geometry.aw_toggle_board', texture_width: 64, texture_height: 32,
          visible_bounds_width: 4, visible_bounds_height: 4, visible_bounds_offset: [0, 1.5, 0] },
        bones: [{ name: 'panel', pivot: [0, 0, 0], cubes: [{ origin: [-20, 14, -1], size: [40, 20, 2], uv: faces }] }],
      }],
    },
    'render_controllers/toggle_board.render_controllers.json': {
      format_version,
      render_controllers: {
        'controller.render.aw_toggle_board': {
          arrays: { textures: { 'Array.states': names.map(k => 'Texture.' + k) } },
          geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }],
          textures: ["Array.states[" + query + " + 2 * q.property('aw:relay')]"],
        },
      },
    },
  };
  names.forEach((key, i) => {
    rp['textures/entity/aw_toggle_board/' + key + '.png'] = png(64, 32, (x, y) =>
      panel(x, y % 16, y < 16, Boolean(i & (y < 16 ? 1 : 2))));
  });
  return { behavior_packs: bp, resource_packs: rp };
}

export function build(output) {
  mkdirSync(output);
  const cases = {
    lamp: { resource_packs: particle() },
    duet: pair('Twin Lights', 20, 'duet'),
    duetlab: pair('Light Lab', 30, 'duetlab'),
    twins: pair('Shared Name Lab', 40, 'twins'),
    missing: pair('Missing Key Lab', 50, 'missing'),
  };
  for (const [key, scene] of Object.entries(cases)) {
    const archive = {};
    for (const type of ['behavior_packs', 'resource_packs']) {
      const pkg = scene[type];
      if (pkg) pkg['pack_icon.png'] = icon(type === 'resource_packs');
      const root = join(output, key);
      mkdirSync(root, { recursive: true });
      const active = pkg ? [{ pack_id: pkg['manifest.json'].header.uuid, version: [1, 0, 0] }] : [];
      writeFileSync(join(root, 'world_' + type + '.json'), json(active), { flag: 'wx' });
      for (const [file, value] of Object.entries(pkg || {})) {
        const dest = join(root, type, key, file);
        mkdirSync(dirname(dest), { recursive: true });
        const data = Buffer.isBuffer(value) ? value : json(value);
        writeFileSync(dest, data, { flag: 'wx' });
        const prefix = key === 'lamp' ? '' : type === 'behavior_packs' ? 'LightBP/' : 'LightRP/';
        archive[prefix + file] = data;
      }
    }
    const filename = { lamp: 'PocketLight.mcpack', duet: 'TwinLights.mcaddon' }[key];
    if (filename) writeFileSync(join(output, filename), zipSync(archive), { flag: 'wx' });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 3) throw Error('Usage: node pack-toggle.mjs <new-output-folder>');
  build(process.argv[2]);
}
