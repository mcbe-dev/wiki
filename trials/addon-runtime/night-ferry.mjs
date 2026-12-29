import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const version = [1, 0, 0];
const uuid = n => 'e71cfa61-82d6-46f0-8390-b1f11b6b82' + String(n).padStart(2, '0');
const json = data => Buffer.from(JSON.stringify(data, null, 2) + '\n');
const src = path => Buffer.from(readFileSync(new URL(path, import.meta.url), 'utf8').replaceAll('\r\n', '\n'));
const sea = [16, 33, 61];
const gold = [252, 188, 91];
const white = [235, 245, 255];
const aqua = [97, 220, 208];
const slate = [38, 66, 94];

function ferry(x, y) {
  if (y > 25) return (x + (y - 26) * 3) % 8 < 4 && y % 3 === 0 ? aqua : slate;
  if (y >= 20 && y <= 25 && x > y - 18 && x < 51 - y) return y === 20 ? gold : white;
  if (x > 8 && x < 23 && y >= 15 && y < 20) return (x - 10) % 4 < 2 && y >= 16 && y < 19 ? gold : slate;
  if (x >= 8 && x <= 23 && y === 14) return aqua;
  if (x === 13 && y >= 7 && y < 14) return white;
  if (x >= 14 && x <= 18 && y >= 7 && y <= 9) return gold;
  const moon = (x - 24) ** 2 + (y - 7) ** 2;
  if (moon < 16 && (x - 26) ** 2 + (y - 6) ** 2 > 10) return white;
  return (x * 137 + y * 71) % 113 === 0 && y < 14 ? gold : sea;
}
const rgb = c => c.map(v => Number((v / 255).toFixed(3)));
const fill = (color, size, offset = [0, 0], layer = 1) => ({
  type: 'image', texture: 'textures/ui/White', color: rgb(color), size, offset, layer,
});
const label = (text, offset, color, scale = 1) => ({
  type: 'label', text, localize: false, anchor_from: 'left_middle', anchor_to: 'left_middle',
  offset, color: rgb(color), layer: 5, font_scale_factor: scale,
});

export function hud() {
  const visible = '(#hud_title_text_string = \'Night Ferry\')';
  const when = expr => [
    { binding_type: 'global', binding_name: '#hud_title_text_string' },
    { binding_type: 'view', source_property_name: expr, target_property_name: '#visible' },
  ];
  const insert = (array_name, value) => ({ modifications: [{ array_name, operation: 'insert_back', value }] });
  const ui = {
    namespace: 'night_ferry',
    arrive: { anim_type: 'offset', easing: 'out_cubic', from: [155, 0], to: [0, 0], duration: 1.45,
      next: '@night_ferry.moored' },
    moored: { anim_type: 'wait', duration: 1.62, next: '@night_ferry.sail' },
    sail: { anim_type: 'offset', easing: 'in_cubic', from: [0, 0], to: [-155, 0], duration: 0.48,
      destroy_at_end: 'hud_title_text' },
    holder: {
      type: 'panel', anchor_from: 'bottom_middle', anchor_to: 'bottom_middle',
      size: [282, 64], offset: [0, -83], layer: 90,
      controls: [{ cabin: {
        type: 'panel', size: ['100%', '100%'], anims: ['@night_ferry.arrive'], bindings: when(visible),
        controls: [
          { frame: fill(slate, [282, 64]) }, { cabin_bg: fill(sea, [280, 62], [0, 0], 2) },
          { rail: fill(gold, [2, 46], [-73, 0], 3) },
          { ship: { type: 'image', texture: 'textures/ui/night_ferry', size: [50, 50], offset: [-107, 0], layer: 4 } },
          { heading: label('NIGHT FERRY', [81, -19], gold) },
          { prompt: label('Two lights ahead. Which way?', [81, -2], white) },
          { cancel: label('Sneak to cancel before boarding', [81, 17], aqua, 0.88) },
        ],
      } }],
    },
  };
  return {
    'ui/_ui_defs.json': { ui_defs: ['ui/night_ferry.json'] },
    'ui/night_ferry.json': ui,
    'ui/hud_screen.json': {
      namespace: 'hud',
      hud_title_text: insert('bindings', when('(not ' + visible + ')')),
      root_panel: insert('controls', [{ ferry_source: {
        type: 'panel', size: ['100%', '100%'],
        factory: { name: 'hud_title_text_factory', control_ids: { hud_title_text: 'hud_title_text@night_ferry.holder' } },
      } }]),
    },
    'textures/ui/night_ferry.png': png(32, 32, ferry),
  };
}

function packs(name, n, lab) {
  const header = i => ({ name, description: 'Run /scriptevent aw:ferry open to choose a route.',
    version, min_engine_version: [1, 26, 70], uuid: uuid(i) });
  const icon = png(128, 128, (x, y) => ferry(x >> 2, y >> 2));
  const bp = {
    'pack_icon.png': icon,
    'manifest.json': {
      format_version: 2, header: header(n),
      modules: [
        { type: 'data', version, uuid: uuid(n + 1) },
        { type: 'script', version, uuid: uuid(n + 2), language: 'javascript', entry: 'scripts/main.js' },
      ],
      dependencies: [
        { module_name: '@minecraft/server', version: '2.12.0' },
        { module_name: '@minecraft/server-ui', version: '2.4.0' },
        { uuid: uuid(n + 3), version },
      ],
    },
    'scripts/night-ferry.js': src('night-ferry.js'),
    'scripts/main.js': lab ? src('night-ferry-probe.js') : Buffer.from("import { install } from './night-ferry.js';\ninstall();\n"),
  };
  const rp = {
    'pack_icon.png': icon,
    'manifest.json': {
      format_version: 2, header: header(n + 3),
      modules: [{ type: 'resources', version, uuid: uuid(n + 4) }],
      capabilities: ['pbr'],
    },
    ...hud(),
  };
  return { behavior_packs: bp, resource_packs: rp };
}

export function build(output) {
  mkdirSync(output);
  for (const [key, name, number] of [['ferry', 'Night Ferry', 10], ['decklab', 'Night Ferry Lab', 20]]) {
    const archive = {};
    for (const [type, pack] of Object.entries(packs(name, number, key === 'decklab'))) {
      for (const [file, data] of Object.entries(pack)) {
        const target = join(output, key, type, key, file);
        mkdirSync(dirname(target), { recursive: true });
        const bytes = Buffer.isBuffer(data) ? data : json(data);
        writeFileSync(target, bytes, { flag: 'wx' });
        archive[(type === 'behavior_packs' ? 'FerryBP/' : 'FerryRP/') + file] = bytes;
      }
      writeFileSync(join(output, key, 'world_' + type + '.json'), json([
        { pack_id: pack['manifest.json'].header.uuid, version },
      ]), { flag: 'wx' });
    }
    if (key === 'ferry') writeFileSync(join(output, 'NightFerry.mcaddon'), zipSync(archive), { flag: 'wx' });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 3) throw Error('Usage: node night-ferry.mjs <new-output-folder>');
  build(process.argv[2]);
}
