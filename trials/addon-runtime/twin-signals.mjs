import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const title = { binding_name: '#title_text', binding_name_override: '#tw_title', binding_condition: 'always' };
const submit = { binding_name: '#submit_text', binding_name_override: '#tw_submit', binding_condition: 'always' };
const match = "(((#tw_title + '|') + #tw_submit) = 'Twin Signals 7|Save both')";
const when = (source_property_name, target_property_name) => ({
  binding_type: 'view', source_property_name, target_property_name,
});

function label(binding_name) {
  return [{
    binding_name, binding_type: 'collection', binding_collection_name: 'custom_form',
    binding_condition: 'always',
  }];
}

// Index is the source input row. Its slider immediately follows in the form data.
function column(name, text, index, color, texture) {
  return {
    type: 'stack_panel', orientation: 'vertical', size: ['49%', '100%c'],
    collection_name: 'custom_form',
    controls: [
      { mast: {
        type: 'panel', size: ['100%', 20],
        controls: [
          { ribbon: { type: 'image', texture: 'textures/aw_twin/' + texture, size: ['100%', 18] } },
          { caption: { type: 'label', text, color, localize: false, layer: 2, shadow: false } },
        ],
      } },
      { [name + '_tag@server_form.custom_input']: {
        collection_index: index, $label_bindings: label('#custom_text'),
        $text_edit_box_binding_condition: 'always', $text_edit_box_placeholder_binding_condition: 'always',
      } },
      { [name + '_level@server_form.custom_slider']: {
        collection_index: index + 1, $label_bindings: label('#custom_slider_text'),
        $slider_binding_condition: 'always',
      } },
    ],
  };
}

export const fields = {
  type: 'stack_panel', orientation: 'horizontal', size: ['100%', '100%cm'],
  controls: [
    { blue_column: column('blue', 'BLUE', 5, [0.65, 0.95, 1], 'blue') },
    { gap: { type: 'panel', size: ['2%', 1] } },
    { amber_column: column('amber', 'AMBER', 1, [1, 0.91, 0.64], 'amber') },
  ],
};

export const ui = {
  namespace: 'server_form',
  tw_fields: fields,
  // A hidden fixed index can affect another form. Create only the matching panel.
  tw_gate: {
    type: 'stack_panel', orientation: 'vertical', size: ['100%', '100%c'],
    property_bag: { '#tw_title': '', '#tw_submit': '' },
    factory: { name: 'aw_twin_factory', control_name: 'server_form.tw_fields' },
    bindings: [title, submit, when('(' + match + ' * 1)', '#collection_length')],
  },
  custom_form_scrolling_content: {
    modifications: [{ array_name: 'controls', operation: 'insert_front', value: [{ 'tw_gate@server_form.tw_gate': {} }] }],
  },
  // Keep the stock row factory, including all row kinds, for other forms.
  generated_contents: {
    modifications: [{
      array_name: 'bindings', operation: 'insert_back',
      value: [title, submit, when('(not ' + match + ')', '#visible')],
    }],
  },
};

const version = [1, 0, 0];
const uuid = n => '787f536a-a749-4760-a3de-c79af668a5' + String(n).padStart(2, '0');
const encode = body => Buffer.isBuffer(body) ? body : Buffer.from(
  typeof body === 'string' ? body : JSON.stringify(body, null, 2) + '\n',
);

function ribbon(ink, edge) {
  return png(96, 18, (x, y) => {
    if (y < 2 || y > 15) return edge;
    const i = Math.min(x, 95 - x);
    if (i >= 5 && i < 14 && i % 3 < 2 && y > 12 - (i - 4) && y <= 12) return edge;
    return ink;
  });
}

function packs(folder) {
  const raw = folder === 'stock';
  const base = raw ? 20 : folder === 'scope' ? 10 : 0;
  const icon = png(96, 96, (x, y) => {
    x = Math.floor(x / 4);
    y = Math.floor(y / 4);
    const i = x < 12 ? x : 23 - x;
    if (i >= 3 && i < 11 && i % 3 < 2 && y > 17 - (i - 2) * 1.6 && y < 18) {
      return x < 12 ? [76, 211, 244] : [255, 175, 51];
    }
    return [16, 33, 52];
  });
  const header = step => ({
    name: 'Twin Signals' + (base ? ' / ' + folder : ''),
    description: 'Edit two channels with /scriptevent aw:twin open',
    uuid: uuid(base + step), version, min_engine_version: [1, 26, 70],
  });
  const behavior = {
    'manifest.json': {
      format_version: 2, header: header(0),
      modules: [
        { type: 'data', uuid: uuid(base + 1), version },
        { type: 'script', language: 'javascript', uuid: uuid(base + 2), version, entry: 'scripts/main.js' },
      ],
      dependencies: [
        { module_name: '@minecraft/server', version: '2.12.0' },
        { module_name: '@minecraft/server-ui', version: '2.4.0' },
        ...(!raw ? [{ uuid: uuid(base + 3), version }] : []),
      ],
    },
    'scripts/main.js': readFileSync(new URL('./twin-signals.js', import.meta.url), 'utf8')
      .replaceAll('\r\n', '\n').replace('const diagnostic = false;', 'const diagnostic = ' + Boolean(base) + ';'),
    'pack_icon.png': icon,
  };
  const resources = raw ? undefined : {
    'manifest.json': {
      format_version: 2, header: header(3), capabilities: ['pbr'],
      modules: [{ type: 'resources', uuid: uuid(base + 4), version }],
    },
    'pack_icon.png': icon,
    'ui/server_form.json': ui,
    'textures/aw_twin/blue.png': ribbon([12, 59, 83], [49, 177, 208]),
    'textures/aw_twin/amber.png': ribbon([92, 49, 18], [242, 157, 49]),
  };
  return { behavior_packs: behavior, resource_packs: resources };
}

export function build(out) {
  mkdirSync(out);
  for (const folder of ['twin', 'scope', 'stock']) {
    const kit = {};
    for (const [type, pack] of Object.entries(packs(folder))) {
      for (const [path, body] of Object.entries(pack ?? {})) {
        const dest = join(out, folder, type, folder, path);
        mkdirSync(dirname(dest), { recursive: true });
        const bytes = encode(body);
        writeFileSync(dest, bytes, { flag: 'wx' });
        kit[(type === 'behavior_packs' ? 'TwinBP/' : 'TwinRP/') + path] = bytes;
      }
      const list = pack ? [{ pack_id: pack['manifest.json'].header.uuid, version }] : [];
      writeFileSync(join(out, folder, 'world_' + type + '.json'), encode(list), { flag: 'wx' });
    }
    if (folder === 'twin') writeFileSync(join(out, 'TwinSignals.mcaddon'), zipSync(kit), { flag: 'wx' });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 3) throw Error('Usage: node twin-signals.mjs <new-folder>');
  build(process.argv[2]);
}
