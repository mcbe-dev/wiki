import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const now = '#item_durability_current_amount';
const max = '#item_durability_total_amount';
const corner = { anchor_from: 'top_left', anchor_to: 'top_left' };
const stack = 'container_items';
const detail = { binding_type: 'collection_details', binding_collection_name: stack };
const cell = binding_name => ({
  binding_type: 'collection', binding_collection_name: stack, binding_name, binding_condition: 'always',
});
const view = (source_property_name, target_property_name) => ({
  binding_type: 'view', source_property_name, target_property_name, binding_condition: 'always',
});

// Recover a non-negative integral durability in 15 comparisons. The float only occurs in a comparison.
export function readAmount(source, stem) {
  const bindings = [];
  let previous = '0';
  for (let bit = 14; bit >= 0; bit--) {
    const weight = 2 ** bit;
    const next = '#' + stem + bit;
    // A deeply nested sum discarded the previous stage on the measured client.
    const test = '(' + source + ' > ' + previous + ' + ' + (weight - 1) + ')';
    bindings.push(view('(' + previous + ' + ' + weight + ' * ' + test + ')', next));
    previous = next;
  }
  return bindings;
}

const stages = [...readAmount(now, 'br_current'), ...readAmount(max, 'br_total')];
const show = view('(' + max + ' > 0)', '#visible');
const labels = (text, y, color, bindings = []) => ({
  type: 'label', text, size: [92, 10], offset: [0, y], ...corner,
  layer: 7, color, localize: false, text_alignment: 'center', shadow: false, bindings,
});
const image = (name, size, offset, layer) => ({
  type: 'image', texture: 'textures/aw_brass/' + name, size, offset, ...corner, keep_ratio: false, layer,
});

export const readout = {
  ...labels('#text', 23, [1, 0.95, 0.8], [
    cell(now), cell(max), ...stages,
    view("('§r' + #br_current0 + ' / ' + #br_total0)", '#text'), show,
  ]),
  property_bag: Object.fromEntries(stages.map(b => [b.target_property_name, 0])),
};

export function panel(slot, compare = false) {
  if (!Number.isInteger(slot) || slot < 0 || slot > 26) throw Error('Choose slot 0 to 26');
  const parts = [
    { plate: image('plate', [92, 48], [0, 0], 3) },
    { caption: labels('SLOT ' + (slot + 1), 7, [0.98, 0.79, 0.43]) },
    { amount: readout },
    { no_wear: labels('-- / --', 23, [0.75, 0.8, 0.83], [
      cell(max), view('(not (' + max + ' > 0))', '#visible'),
    ]) },
    { bar: {
      ...image('bar', [72, 4], [10, 36], 6),
      clip_direction: 'left', clip_pixelperfect: false, property_bag: { '#br_limit': 1 },
      bindings: [
        cell(now), cell(max), show,
        view('(' + max + ' + (' + max + ' = 0))', '#br_limit'),
        view('(1 - ' + now + ' / #br_limit)', '#clip_ratio'),
      ],
    } },
  ];
  if (compare) parts.push(
    { backing: image('plate', [92, 48], [0, 50], 3) },
    { raw: labels('#text', 56, [1, 0.89, 0.59], [
      cell(now), cell(max), view("('Raw ' + " + now + " + ' / ' + " + max + ")", '#text'),
    ]) },
    { test: labels('#text', 68, [1, 1, 1], [
      cell(now), view("('Bit ' + (128 * (" + now + " > 127)))", '#text'),
    ]) },
    { sample: labels('#text', 80, [1, 1, 1], [
      cell(now), view("('Tests ' + (0 + (" + now + " > 0) + (" + now + " > 100)))", '#text'),
    ]) },
  );
  return {
    type: 'collection_panel', size: [92, compare ? 98 : 48], offset: [180, 0], ...corner,
    collection_name: stack, controls: [
      { brass_slot: {
        type: 'panel', size: ['100%', '100%'], ...corner, collection_index: slot,
        bindings: [detail], controls: parts,
      } },
    ],
  };
}

const chestOnly = { ignored: '(not $brass_active)' };

export function layout(slot = 0, compare = false, scoped = true) {
  return {
    namespace: 'chest',
    ...(scoped ? {
      small_chest_screen: { '$brass_active': true },
      shulker_box_screen: { '$brass_active': false },
      barrel_screen: { '$brass_active': false },
    } : {}),
    small_chest_panel_top_half: {
      ...(scoped ? { '$brass_active|default': false } : {}),
      modifications: [{ array_name: 'controls', operation: 'insert_back', value: [
        { brass_readout: { ...panel(slot, compare), ...(scoped ? chestOnly : {}) } },
      ] }],
    },
  };
}

// Use the gap between the two titles. The Pocket grid can resize and scroll.
export function pocketLayout(slot = 0) {
  const classic = panel(slot);
  const row = classic.controls[0].brass_slot;
  const [, { caption }, { amount }, { no_wear }, { bar }] = row.controls;
  const label = source => ({ ...source, size: [78, 10], offset: [26, 4] });
  const pocket = {
    ...classic, size: [108, 20], offset: [0, 3], anchor_from: 'top_middle', anchor_to: 'top_middle',
    controls: [{ brass_slot: {
      ...row, controls: [
        { plate: image('strip', [108, 20], [0, 0], 3) },
        { caption: { ...caption, text: 'S' + (slot + 1), size: [24, 10], offset: [1, 6] } },
        { amount: label(amount) },
        { no_wear: label(no_wear) },
        { bar: { ...bar, size: [72, 2], offset: [29, 15] } },
      ],
    } }],
  };
  return {
    namespace: 'pocket_containers',
    // Modifying controls on small_chest_panel@panel hides the inherited grids (MOD-04).
    header_area: {
      '$brass_active|default': false,
      modifications: [{ array_name: 'controls', operation: 'insert_back', value: [
        { brass_readout: { ...pocket, ...chestOnly } },
      ] }],
    },
  };
}

const version = [1, 0, 0];
const encode = body => Buffer.isBuffer(body) ? body : Buffer.from(
  typeof body === 'string' ? body : JSON.stringify(body, null, 2) + '\n',
);

function artwork() {
  const gold = [229, 180, 85], light = [255, 220, 145], ink = [17, 26, 33], edge = [81, 65, 44];
  const shelf = [33, 47, 53], sea = [55, 203, 177];
  const icon = png(96, 96, (x, y) => {
    x = Math.floor(x / 4);
    y = Math.floor(y / 4);
    const ax = Math.abs(12 - x), ay = Math.abs(12 - y);
    if (ax === 10 && ay <= 7 || ay === 7 && ax <= 10) return gold;
    if (ax < 8 && y >= 13 && y <= 15) return x < 15 ? sea : edge;
    if (ax < 9 && y >= 8 && y <= 10 && x % 4 === 0) return light;
    return ink;
  });
  const plate = png(92, 48, (x, y) => {
    const a = Math.min(x, 91 - x), b = Math.min(y, 47 - y);
    if (a < 2 || b < 2) return ink;
    if (a === 2 || b === 2) return edge;
    if ((a === 5 || a === 6) && (b === 5 || b === 6)) return gold;
    if (y === 18 && a >= 9) return edge;
    if (y >= 35 && y <= 40 && a >= 9) return ink;
    if (y >= 9 && y <= 12 && a >= 13 && a < 20 && a % 3 < 2) return gold;
    return shelf;
  });
  const bar = png(72, 4, (x, y) => y === 0 ? [153, 244, 214] : x % 12 === 11 ? [29, 137, 121] : sea);
  const strip = png(108, 20, (x, y) => {
    const a = Math.min(x, 107 - x), b = Math.min(y, 19 - y);
    if (a < 1 || b < 1 || y >= 14 && y <= 17 && x >= 28 && x <= 101) return ink;
    if (a === 1 || b === 1 || x === 25) return edge;
    return shelf;
  });
  return { icon, plate, bar, strip };
}

function packs(folder, slot) {
  const bare = folder === 'brass';
  const compare = folder === 'raw';
  const base = bare ? 0 : compare ? 10 : 20;
  const uuid = n => 'db303ef5-3f6b-42c4-90c7-92ce06beef' + (base + n).toString().padStart(2, '0');
  const header = n => ({
    name: 'Brass Gauge' + (bare ? '' : ' / ' + folder), version, min_engine_version: [1, 26, 70],
    uuid: uuid(n), description: 'Durability for small chest slot ' + (slot + 1) + ' in Classic UI.',
  });
  const { icon, plate, bar, strip } = artwork();
  const rp = {
    'manifest.json': {
      format_version: 2, header: header(3), modules: [{ type: 'resources', uuid: uuid(4), version }],
      capabilities: ['pbr'],
    },
    'pack_icon.png': icon,
    'ui/chest_screen.json': layout(slot, compare, bare),
    'textures/aw_brass/plate.png': plate,
    'textures/aw_brass/bar.png': bar,
  };
  if (bare) {
    rp['ui/pocket_containers.json'] = pocketLayout(slot);
    rp['textures/aw_brass/strip.png'] = strip;
    return { behavior_packs: undefined, resource_packs: rp };
  }
  const bp = {
    'manifest.json': {
      format_version: 2, header: header(0),
      modules: [
        { type: 'data', uuid: uuid(1), version },
        { type: 'script', language: 'javascript', uuid: uuid(2), version, entry: 'scripts/main.js' },
      ],
      dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }, { uuid: uuid(3), version }],
    },
    'pack_icon.png': icon,
    'scripts/main.js': readFileSync(new URL('./brass-gauge-probe.js', import.meta.url), 'utf8').replaceAll('\r\n', '\n'),
    'items/caliper.json': {
      format_version: '1.26.0',
      'minecraft:item': {
        description: { identifier: 'aw:caliper' },
        components: {
          'minecraft:icon': 'aw_brass_caliper',
          'minecraft:display_name': { value: 'Brass caliper' },
          'minecraft:max_stack_size': 1,
          'minecraft:durability': { max_durability: 32767 },
        },
      },
    },
  };
  rp['textures/item_texture.json'] = {
    resource_pack_name: 'aw_brass', texture_name: 'atlas.items',
    texture_data: { aw_brass_caliper: { textures: 'textures/aw_brass/caliper' } },
  };
  rp['textures/aw_brass/caliper.png'] = icon;
  return { behavior_packs: bp, resource_packs: rp };
}

export function build(out, slot = 0) {
  if (!Number.isInteger(slot) || slot < 0 || slot > 26) throw Error('Choose slot 0 to 26');
  mkdirSync(out);
  for (const folder of ['brass', 'raw', 'bench']) {
    mkdirSync(join(out, folder));
    const kit = {};
    // The script fixtures always target the first two slots. The optional index is for the RP.
    const slotIndex = folder === 'brass' ? slot : 0;
    for (const [type, pack] of Object.entries(packs(folder, slotIndex))) {
      for (const [path, body] of Object.entries(pack ?? {})) {
        const dest = join(out, folder, type, folder, path);
        mkdirSync(dirname(dest), { recursive: true });
        const bytes = encode(body);
        writeFileSync(dest, bytes, { flag: 'wx' });
        if (folder === 'brass') kit[path] = bytes;
      }
      const list = pack ? [{ pack_id: pack['manifest.json'].header.uuid, version }] : [];
      writeFileSync(join(out, folder, 'world_' + type + '.json'), encode(list), { flag: 'wx' });
    }
    if (folder === 'brass') writeFileSync(join(out, 'BrassGauge.mcpack'), zipSync(kit), { flag: 'wx' });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length < 3 || process.argv.length > 4) throw Error('Usage: node brass-gauge.mjs <new-folder> [slot]');
  build(process.argv[2], Number(process.argv[3] ?? 0));
}
