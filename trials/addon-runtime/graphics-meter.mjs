import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';
import { files } from './graphics-switch.mjs';

const identifier = 'aw:mode_meter';
const version = [1, 0, 0];
const uuid = n => '9e757caa-acdd-47a9-a2ad-b9300f3123' + String(n).padStart(2, '0');
const json = value => Buffer.isBuffer(value) ? value : Buffer.from(JSON.stringify(value, null, 2) + '\n');
const modes = ['other', 'simple', 'fancy', 'deferred'];
const letters = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30],
  C: [15, 16, 16, 16, 16, 16, 15], E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16], H: [17, 17, 17, 31, 17, 17, 17],
  I: [31, 4, 4, 4, 4, 4, 31], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 25, 21, 19, 19, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4], V: [17, 17, 17, 17, 17, 10, 4],
  Y: [17, 17, 10, 4, 4, 4, 4],
};
function sign(i) {
  const text = ['OTHER', 'SIMPLE', 'FANCY', 'VIBRANT'][i];
  const accent = [[204, 197, 192], [255, 175, 79], [149, 175, 255], [86, 255, 188]][i];
  return png(64, 16, (x, y) => {
    const q = x - (32 - text.length * 3);
    if (q >= 0 && q < text.length * 6 && y >= 4 && y <= 10 && q % 6 !== 5 &&
        (letters[text[Math.floor(q / 6)]][y - 4] & (16 >> (q % 6)))) return [255, 255, 255];
    return y < 2 || y >= 14 || (x >= 3 && x < 6 && y >= 5 && y < 10) ? accent : [20, 34, 61];
  });
}

function meter(name, n) {
  const pbr = name !== 'meterbare';
  const pack = type => ({
    format_version: 2,
    header: {
      name: name === 'meter' ? 'Mode Meter' : 'Mode Meter Lab ' + n,
      description: 'Summon aw:mode_meter to read the client graphics mode.',
      version, min_engine_version: [1, 26, 70], uuid: uuid(n + (type === 'data' ? 0 : 2)),
    },
    modules: [{ type, version, uuid: uuid(n + (type === 'data' ? 1 : 3)) }],
  });
  const bp = {
    'manifest.json': { ...pack('data'), dependencies: [{ uuid: uuid(n + 2), version }] },
    'entities/meter.json': {
      format_version: '1.21.90',
      'minecraft:entity': {
        description: { identifier, is_spawnable: false, is_summonable: true, is_experimental: false },
        components: {
          'minecraft:physics': { has_gravity: false, has_collision: false },
          'minecraft:collision_box': { width: 0.1, height: 0.1 },
          'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false },
          'minecraft:persistent': {},
        },
      },
    },
  };
  const faces = Object.fromEntries(['north', 'south', 'west', 'east', 'up', 'down'].map(face =>
    [face, { uv: [0, 0], uv_size: [64, 16] }]));
  const rp = {
    'manifest.json': { ...pack('resources'), ...(pbr ? { capabilities: ['pbr'] } : {}) },
    'entity/meter.entity.json': {
      format_version: '1.21.90',
      'minecraft:client_entity': { description: {
        identifier, materials: { default: 'entity_alphatest' },
        textures: Object.fromEntries(modes.map(key => [key, 'textures/entity/aw_meter/' + key])),
        geometry: { default: 'geometry.aw_mode_meter' }, render_controllers: ['controller.render.aw_mode_meter'],
      } },
    },
    'models/entity/meter.geo.json': {
      format_version: '1.12.0', 'minecraft:geometry': [{
        description: { identifier: 'geometry.aw_mode_meter', texture_width: 64, texture_height: 16,
          visible_bounds_width: 4, visible_bounds_height: 4, visible_bounds_offset: [0, 1.5, 0] },
        bones: [{ name: 'board', pivot: [0, 0, 0], cubes: [
          { origin: [-20, 12, -1], size: [40, 10, 2], uv: faces },
        ] }],
      }],
    },
    'render_controllers/meter.render_controllers.json': {
      format_version: '1.21.90',
      render_controllers: {
        'controller.render.aw_mode_meter': {
          arrays: { textures: { 'Array.modes': modes.map(k => 'Texture.' + k) } },
          geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }],
          textures: ["Array.modes[q.graphics_mode_is_any('simple') + 2 * q.graphics_mode_is_any('fancy') + 3 * q.graphics_mode_is_any('deferred')]"],
        },
      },
    },
  };
  modes.forEach((m, i) => { rp['textures/entity/aw_meter/' + m + '.png'] = sign(i); });
  if (name === 'meterpad') {
    const { 'manifest.json': unused, ...probes } = files(true);
    const { pad } = probes['ui/graphics_switch.json'];
    pad.offset = [0, 57]; // Clear the first-run tooltip in the top-right corner.
    const legacy = mode => ({ ['native_' + mode + '@settings_common.radio_with_label']: {
      $toggle_state_binding_name: '#graphics_mode_radio_' + mode,
      $radio_label_text: 'options.graphicsMode.' + mode,
      $option_enabled_binding_name: mode === 'deferred' ? '#graphics_mode_radio_deferred_enabled' : '',
    } });
    pad.controls.push({ fill: { type: 'image', texture: 'textures/ui/White', color: [0.17, 0.19, 0.22],
      size: [197, 39], offset: [0, 48], layer: -1 } });
    pad.controls.push({ legacy: {
      type: 'stack_panel', size: [190, 37], offset: [0, 48],
      controls: [legacy('simple'), legacy('deferred')],
    } });
    Object.assign(rp, probes);
  }
  return { behavior_packs: bp, resource_packs: rp };
}

export function build(output) {
  mkdirSync(output);
  for (const [name, n] of [['meter', 10], ['meterbare', 20], ['meterpad', 30]]) {
    const archive = {};
    for (const [type, content] of Object.entries(meter(name, n))) {
      const target = join(output, name, type, 'meter');
      for (const [file, value] of Object.entries(content)) {
        const dest = join(target, file);
        mkdirSync(dirname(dest), { recursive: true });
        const data = json(value);
        writeFileSync(dest, data, { flag: 'wx' });
        if (name === 'meter') archive[(type === 'behavior_packs' ? 'MeterBP/' : 'MeterRP/') + file] = data;
      }
      const pack_id = content['manifest.json'].header.uuid;
      writeFileSync(join(output, name, 'world_' + type + '.json'), json([{ pack_id, version }]), { flag: 'wx' });
    }
    if (name === 'meter') writeFileSync(join(output, 'ModeMeter.mcaddon'), zipSync(archive), { flag: 'wx' });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2] || process.argv.length !== 3) throw Error('Usage: node graphics-meter.mjs <new-output-folder>');
  build(process.argv[2]);
}
