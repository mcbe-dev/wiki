import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const top = { anchor_from: 'top_left', anchor_to: 'top_left' };
const chalk = [0.96, 0.98, 1], dim = [0.66, 0.78, 0.86];
const amber = [1, 0.71, 0.31], aqua = [0.33, 0.94, 0.84];
const fill = (x, y, w, h, color, alpha = 1) => ({
  type: 'image', texture: 'textures/ui/White', size: [w, h], offset: [x, y],
  ...top, color, alpha, layer: 1,
});
const text = (value, x, y, width, color = chalk, bindings = []) => ({
  type: 'label', text: value, size: [width, 10], offset: [x, y], ...top,
  text_alignment: 'left', color, layer: 5, localize: false, bindings,
});
const view = (source_property_name, target_property_name, source_control_name) => ({
  binding_type: 'view', source_property_name, target_property_name,
  ...(source_control_name ? { source_control_name } : {}),
});
const title = (binding_name_override, binding_condition = 'always') => ({
  binding_name: '#hud_title_text_string', binding_name_override, binding_condition,
});

export const remember = {
  type: 'panel', size: [0, 0], property_bag: { '#saved': '' },
  bindings: [
    title('#now'),
    title('#saved', 'visibility_changed'),
    view("((('%.3s' * #now) = 'WP:') and not (#now = #saved))", '#visible'),
  ],
};
const add = (...value) => ({
  modifications: [{ array_name: 'controls', operation: 'insert_back', value }],
});

function board(name, x, tint) {
  const channel = 'aw_' + name + '_latch';
  const rows = [
    ['LIVE', title('#text')],
    ['EDGE', title('#text', 'visibility_changed')],
    ['PIN', view('#saved', '#text', channel)],
  ];
  const entries = rows.flatMap(([key, binding], i) => [
    { ['key_' + key]: text(key, 8, 17 + 11 * i, 30, dim) },
    { ['aw_' + name + '_' + key]: text('#text', 45, 17 + 11 * i, 82, i === 2 ? tint : chalk, [binding]) },
  ]);
  return {
    type: 'panel', size: [130, 52], offset: [x, 3], layer: 35,
    anchor_from: 'top_middle', anchor_to: 'top_middle',
    controls: [
      { bg: fill(0, 0, 130, 52, [0.025, 0.067, 0.11], 0.94) },
      { edge: fill(0, 0, 130, 2, tint) },
      { name: text(name === 'root' ? 'root_panel' : 'hud_content', 8, 5, 113, tint) },
      { rule: fill(8, 15, 114, 1, [0.14, 0.22, 0.3]) },
      { [channel]: remember },
      ...entries,
    ],
  };
}

export const observe = {
  namespace: 'hud',
  root_panel: add({ aw_root_box: board('root', -70, amber) }),
  hud_content: add(
    { aw_content_box: board('content', 70, aqua) },
    { aw_follow: {
      type: 'panel', size: [130, 14], offset: [-70, 57], layer: 35,
      anchor_from: 'top_middle', anchor_to: 'top_middle',
      bindings: [{ binding_name: '#hud_visible', binding_name_override: '#visible' }],
      controls: [
        { bg: fill(0, 0, 130, 14, [0.05, 0.11, 0.16]) },
        { caption: text('Copy', 8, 3, 30, dim) },
        { aw_follow_pin: text('#text', 45, 3, 82, aqua, [view('#saved', '#text', 'aw_content_latch')]) },
      ],
    } },
    { aw_echo: {
      type: 'panel', size: [130, 14], offset: [70, 57], layer: 35,
      anchor_from: 'top_middle', anchor_to: 'top_middle',
      controls: [
        { bg: fill(0, 0, 130, 14, [0.05, 0.11, 0.16]) },
        { caption: text('Root', 8, 3, 30, dim) },
        { aw_echo_pin: text('#text', 45, 3, 82, amber, [view('#saved', '#text', 'aw_root_latch')]) },
      ],
    } },
  ),
};

const match = "(('%.3s' * #saved) = 'WP:')";
const show = '(' + match + " and not (#saved = 'WP:OFF') and not (#saved = 'WP:'))";
const card = {
  type: 'panel', size: [124, 32], offset: [-8, 10], layer: 34,
  anchor_from: 'top_right', anchor_to: 'top_right',
  bindings: [view(show, '#visible', 'aw_way_latch')],
  controls: [
    { bg: fill(0, 0, 124, 32, [0.025, 0.071, 0.122], 0.94) },
    { rail: fill(0, 0, 2, 32, aqua) },
    { badge: {
      type: 'image', texture: 'textures/aw_way/star', size: [24, 24], offset: [6, 4], ...top, layer: 3,
    } },
    { label: text('WAYPOINT', 36, 5, 84, aqua) },
    { aw_way_place: text('#text', 36, 18, 84, chalk, [view("(#saved - 'WP:')", '#text', 'aw_way_latch')]) },
  ],
};

export const guide = {
  namespace: 'hud',
  hud_content: add({ aw_way_latch: remember }, { aw_way_card: card }),
  hud_title_text: {
    modifications: [{ array_name: 'bindings', operation: 'insert_back', value: [
      title('#incoming'), view("(not (('%.3s' * #incoming) = 'WP:'))", '#visible'),
    ] }],
  },
};

function compass(x, y) {
  const a = Math.abs(x - 11.5), b = Math.abs(y - 11.5);
  const radius = a * a + b * b;
  if (a + b * 0.25 <= 3) return y < 12 ? [255, 191, 87] : [131, 205, 226];
  if (b + a * 0.25 <= 3) return x < 12 ? [85, 233, 217] : [252, 250, 224];
  if (a === b && a < 7) return [74, 140, 159];
  if (radius <= 89 && radius >= 70) return [59, 142, 161];
  if (radius < 70) return [16, 55, 76];
  return [0, 0, 0, 0];
}

const version = [1, 0, 0];
const uuid = n => '023010c7-8af0-41ec-a79a-f7138267e04' + n;
const encode = file => Buffer.isBuffer(file) ? file : Buffer.from(
  typeof file === 'string' ? file : JSON.stringify(file, null, 2) + '\n',
);

function packs(probe) {
  const header = n => ({
    name: probe ? 'Waypoint • HUD lab' : 'Waypoint',
    description: probe ? 'Compare two title receivers.' : 'Show /title @s title WP:HOME or clear with WP:OFF.',
    uuid: uuid(n), version, min_engine_version: [1, 26, 70],
  });
  const icon = png(96, 96, (x, y) => {
    const rgba = compass(x >> 2, y >> 2);
    return rgba[3] === 0 ? [7, 22, 36] : rgba;
  });
  const rp = {
    'manifest.json': {
      format_version: 2, header: header(probe ? 2 : 0),
      modules: [{ type: 'resources', uuid: uuid(probe ? 3 : 1), version }],
      capabilities: ['pbr'],
    },
    'ui/hud_screen.json': probe ? observe : guide,
    'pack_icon.png': icon,
  };
  if (!probe) rp['textures/aw_way/star.png'] = png(24, 24, compass);
  const bp = probe ? {
    'manifest.json': {
      format_version: 2, header: header(4),
      modules: [
        { type: 'data', uuid: uuid(5), version },
        { type: 'script', language: 'javascript', uuid: uuid(6), version, entry: 'scripts/observe.js' },
      ],
      dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }, { uuid: uuid(2), version }],
    },
    'scripts/observe.js': readFileSync(new URL('waypoint-probe.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n'),
    'pack_icon.png': icon,
  } : undefined;
  return { behavior_packs: bp, resource_packs: rp };
}

export function build(out) {
  mkdirSync(out);
  for (const folder of ['way', 'relay']) {
    mkdirSync(join(out, folder));
    const release = {};
    for (const [type, tree] of Object.entries(packs(folder === 'relay'))) {
      for (const [file, body] of Object.entries(tree ?? {})) {
        const path = join(out, folder, type, folder, file);
        const bytes = encode(body);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, bytes, { flag: 'wx' });
        if (folder === 'way') release[file] = bytes;
      }
      const list = tree ? [{ pack_id: tree['manifest.json'].header.uuid, version }] : [];
      writeFileSync(join(out, folder, 'world_' + type + '.json'), encode(list), { flag: 'wx' });
    }
    if (folder === 'way') writeFileSync(join(out, 'Waypoint.mcpack'), zipSync(release), { flag: 'wx' });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 3) throw Error('Usage: node waypoint.mjs <new-folder>');
  build(process.argv[2]);
}
