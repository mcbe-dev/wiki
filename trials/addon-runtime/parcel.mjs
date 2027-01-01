import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const top = { anchor_from: 'top_left', anchor_to: 'top_left' };
const ink = [0.046, 0.09, 0.15], slate = [0.27, 0.36, 0.47], mint = [0.17, 0.85, 0.68];
const sheet = (color, size, offset = [0, 0], alpha = 1) => ({
  type: 'image', texture: 'textures/ui/White', color, size, offset, alpha, ...top,
});
const label = (text, w, x, y, color = [1, 1, 1]) => ({
  type: 'label', text, size: [w, 10], offset: [x, y], ...top,
  color, localize: false, text_alignment: 'center', layer: 4,
});

function face(on, hover) {
  const color = on ? mint : slate;
  return {
    type: 'panel', size: [112, 18], controls: [
      { border: sheet(hover ? [1, 1, 1] : color, [112, 18]) },
      { bg: { ...sheet(ink, [110, 16], [1, 1]), layer: 1 } },
      { indicator: { ...sheet(color, [27, 12], [82, 3]), layer: 2 } },
      { title: label('Quick move', 77, 3, 4, on ? mint : [0.88, 0.93, 1]) },
      { value: label(on ? 'ON' : 'OFF', 27, 82, 4, on ? ink : [1, 1, 1]) },
    ],
  };
}
const select = (to_button_id, from_button_id = 'button.menu_select') => ({
  from_button_id, to_button_id, mapping_type: 'pressed',
});

export const toggle = {
  type: 'toggle', size: [112, 18], layer: 15, toggle_name: 'aw_parcel_mode', toggle_default_state: false,
  anchor_from: 'bottom_middle', anchor_to: 'top_middle', offset: [0, 4],
  focus_enabled: false, toggle_on_button: 'toggle.toggle_on', toggle_off_button: 'toggle.toggle_off',
  button_mappings: [select('button.menu_select')],
  unchecked_control: 'off', unchecked_hover_control: 'over_off',
  checked_control: 'on', checked_hover_control: 'over_on',
  unchecked_locked_control: 'off', checked_locked_control: 'on',
  controls: [
    { off: face(false, false) }, { over_off: face(false, true) },
    { on: face(true, false) }, { over_on: face(true, true) },
  ],
};

const track = {
  binding_type: 'view', source_control_name: 'aw_parcel_switch',
  source_property_name: '#toggle_state', target_property_name: '#quick',
};
const view = (source_property_name, target_property_name) => ({
  binding_type: 'view', source_property_name, target_property_name,
});
const hand = { binding_name: '#inventory_selected_item', binding_condition: 'always' };

export function cell(collection, i) {
  const auto = 'button.container_auto_place';
  return {
    type: 'button', collection_index: i, size: [18, 18], ...top,
    offset: [18 * (i % 9), 18 * Math.floor(i / 9)],
    bindings: [{ binding_type: 'collection_details', binding_collection_name: collection }],
    button_mappings: [
      select(auto),
      select(auto, 'button.menu_auto_place'),
      select('button.container_take_half_place_one', 'button.menu_secondary_select'),
      { to_button_id: 'button.container_slot_hovered', mapping_type: 'pressed' },
    ],
    default_control: 'still', hover_control: 'over', pressed_control: 'click',
    controls: [
      { still: sheet(mint, [7, 1], [1, 16], 0.85) },
      { over: sheet(mint, [16, 16], [1, 1], 0.45) },
      { click: sheet(mint, [16, 16], [1, 1], 0.65) },
    ],
  };
}

function strip(group, rows, dy) {
  const collection = group + '_items';
  return {
    type: 'collection_panel', collection_name: collection, layer: 13,
    size: [162, 18 * rows], offset: [0, dy], anchor_from: 'bottom_middle', anchor_to: 'bottom_middle',
    bindings: [track, hand, view('(#quick and (#inventory_selected_item = -1))', '#visible')],
    controls: Array.from({ length: 9 * rows }, (_, i) => ({
      ['aw_' + group + '_' + i]: cell(collection, i),
    })),
  };
}

export const layer = {
  type: 'panel', size: ['100%', '100%'], layer: 3,
  bindings: [{ binding_name: '#is_creative_mode' }, view('(not #is_creative_mode)', '#visible')],
  controls: [
    { aw_parcel_switch: toggle },
    { aw_parcel_bag: strip('inventory', 3, -26) },
    { aw_parcel_bar: strip('hotbar', 1, -5) },
  ],
};

export const inventory = {
  namespace: 'crafting',
  player_inventory: {
    modifications: [{ array_name: 'controls', operation: 'insert_back', value: [{ aw_parcel: layer }] }],
  },
};

const version = [1, 0, 0];
const uuid = index => '4bd3c9d8-c637-43f6-b592-80833ab4ea3' + index;
const encode = value => Buffer.isBuffer(value) ? value : Buffer.from(
  typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n',
);

function packs(tag) {
  const test = tag !== 'parcel';
  const base = tag === 'plain' ? 7 : 2;
  const header = id => ({
    name: test ? 'Parcel • ' + tag : 'Parcel',
    description: 'Quick move toggle for the Classic player inventory. Start with an empty cursor.',
    uuid: uuid(id), version, min_engine_version: [1, 26, 70],
  });
  const icon = png(96, 96, (x, y) => {
    const a = x >> 2, b = y >> 2;
    const xx = b >= 12 ? 23 - a : a;
    const yy = b >= 12 ? 23 - b : b;
    const shaft = xx >= 4 && xx < 16 && yy >= 6 && yy <= 8;
    const tip = xx >= 14 && xx <= 19 && Math.abs(yy - 7) <= 19 - xx;
    if (shaft || tip) return b >= 12 ? [239, 196, 101] : [45, 216, 174];
    return [12, 23, 38];
  });
  const rp = tag === 'plain' ? undefined : {
    'manifest.json': {
      format_version: 2, header: header(test ? 2 : 0),
      modules: [{ type: 'resources', uuid: uuid(test ? 3 : 1), version }],
      capabilities: ['pbr'],
    },
    'ui/inventory_screen.json': inventory,
    'pack_icon.png': icon,
  };
  const bp = !test ? undefined : {
    'manifest.json': {
      format_version: 2, header: header(base + (rp ? 2 : 0)),
      modules: [
        { type: 'data', uuid: uuid(base + (rp ? 3 : 1)), version },
        { type: 'script', language: 'javascript', uuid: uuid(base + (rp ? 4 : 2)), version, entry: 'scripts/observe.js' },
      ],
      dependencies: [
        { module_name: '@minecraft/server', version: '2.12.0' },
        ...(rp ? [{ uuid: uuid(2), version }] : []),
      ],
    },
    'scripts/observe.js': readFileSync(new URL('parcel-probe.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n'),
    'pack_icon.png': icon,
  };
  return { behavior_packs: bp, resource_packs: rp };
}

export function build(out) {
  mkdirSync(out);
  for (const folder of ['parcel', 'observe', 'plain']) {
    mkdirSync(join(out, folder));
    const release = {};
    for (const [type, tree] of Object.entries(packs(folder))) {
      for (const [file, body] of Object.entries(tree ?? {})) {
        const path = join(out, folder, type, folder, file);
        const bytes = encode(body);
        mkdirSync(dirname(path), { recursive: true });
        writeFileSync(path, bytes, { flag: 'wx' });
        if (folder === 'parcel') release[file] = bytes;
      }
      const list = tree ? [{ pack_id: tree['manifest.json'].header.uuid, version }] : [];
      writeFileSync(join(out, folder, 'world_' + type + '.json'), encode(list), { flag: 'wx' });
    }
    if (folder === 'parcel') writeFileSync(join(out, 'Parcel.mcpack'), zipSync(release), { flag: 'wx' });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 3) throw Error('Usage: node parcel.mjs <new-folder>');
  build(process.argv[2]);
}
