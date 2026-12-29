import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const title = { binding_name: '#title_text', binding_name_override: '#ink_title', binding_condition: 'always' };
const submit = { binding_name: '#submit_text', binding_name_override: '#ink_submit', binding_condition: 'always' };
const when = (source_property_name, target_property_name) => ({
  binding_type: 'view', source_property_name, target_property_name,
});

// Only the actual edit_box receives text. The stack supplies the collection.
export function edit(index, options) {
  return {
    collection_index: index, size: ['100%', 30], max_length: 12,
    $text_box_name: 'custom_input', $text_edit_box_grid_collection_name: 'custom_form',
    $text_edit_box_content_binding_name: '#custom_input_text',
    $text_edit_box_content_binding_type: 'collection', $text_edit_box_binding_condition: 'always',
    $text_edit_box_placeholder_content_binding_name: '#custom_placeholder_text',
    $text_edit_box_placeholder_content_binding_type: 'collection',
    $text_edit_box_placeholder_binding_condition: 'always', $place_holder_text: '#custom_placeholder_text',
    $text_edit_box_enabled_binding_type: 'none', enabled: true, $focus_id: 'ink_entry_' + index,
    ...options,
  };
}

const ribbon = text => ({
  type: 'panel', size: ['100%', 21], controls: [
    { base: { type: 'image', texture: 'textures/aw_ink/strip', size: ['100%', 18] } },
    { name: { type: 'label', text, color: [0.8, 0.99, 0.97], localize: false, layer: 2, shadow: false } },
  ],
});

const key = "((#ink_title + '|') + #ink_submit)";
const first = "(" + key + " = 'First Ink|Check ink')";
const second = "(" + key + " = 'Two lines|Check ink')";
const match = '(' + first + ' or ' + second + ')';
const visible = expression => [title, submit, when(expression, '#visible')];

// Keep the listener in the initial control tree. Enable the edit box itself only on its own forms.
export const primary = edit(0, {
  always_listening: true,
  enabled: '#enabled',
  $text_edit_box_binding_condition: 'visible',
  $text_edit_box_placeholder_binding_condition: 'visible',
  bindings: [...visible(match), when(match, '#enabled')],
});

const line = {
  type: 'stack_panel', orientation: 'vertical', size: ['100%', '100%c'],
  collection_name: 'custom_form', bindings: visible(match),
  controls: [
    { hint: ribbon('INK') },
    { 'ink_line@common.text_edit_box': primary },
    { more: {
      type: 'stack_panel', orientation: 'vertical', size: ['100%', '100%c'],
      property_bag: { '#ink_title': '', '#ink_submit': '' },
      factory: { name: 'paper_factory', control_name: 'server_form.paper_field' },
      bindings: [title, submit, when('(' + second + ' * 1)', '#collection_length')],
    } },
  ],
};

export const ui = {
  namespace: 'server_form',
  paper_field: {
    type: 'stack_panel', orientation: 'vertical', size: ['100%', '100%c'],
    collection_name: 'custom_form',
    controls: [
      { hint: ribbon('PAPER') },
      { 'paper_line@common.text_edit_box': edit(1, {}) },
    ],
  },
  custom_form_scrolling_content: {
    modifications: [{
      array_name: 'controls', operation: 'insert_after', control_name: 'generated_form',
      value: [{ ink_entry: line }],
    }],
  },
  generated_contents: {
    modifications: [{
      array_name: 'bindings', operation: 'insert_back', value: visible('(not ' + match + ')'),
    }],
  },
};

const version = [1, 0, 0];
const uuid = n => '7a7a881c-5112-4247-88ff-16c6024b1b' + String(n).padStart(2, '0');
const encode = body => Buffer.isBuffer(body) ? body : Buffer.from(
  typeof body === 'string' ? body : JSON.stringify(body, null, 2) + '\n',
);

function strip(ink, edge) {
  return png(96, 18, (x, y) => {
    if (y < 2 || y > 15) return edge;
    const i = Math.min(x, 95 - x);
    if (i >= 5 && i < 14 && i % 3 < 2 && y > 12 - (i - 4) && y <= 12) return edge;
    return ink;
  });
}

function packs(folder) {
  const raw = folder === 'stock';
  const base = raw ? 20 : folder === 'trace' ? 10 : 0;
  const icon = png(96, 96, (x, y) => {
    x = Math.floor(x / 4);
    y = Math.floor(y / 4);
    const d = Math.abs(x - 12);
    if (y > 3 && y < 17 && d <= (y - 3) * 0.56 && d <= (20 - y) * 1.15) {
      return x < 12 ? [136, 236, 222] : [51, 180, 166];
    }
    if (y === 19 && d < 8) return [255, 200, 86];
    return [16, 33, 52];
  });
  const header = step => ({
    name: 'First Ink' + (base ? ' / ' + folder : ''),
    description: 'Try /scriptevent aw:ink open',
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
    'scripts/main.js': readFileSync(new URL('./first-ink.js', import.meta.url), 'utf8')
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
    'textures/aw_ink/strip.png': strip([15, 52, 64], [32, 174, 164]),
  };
  return { behavior_packs: behavior, resource_packs: resources };
}

export function build(out) {
  mkdirSync(out);
  for (const folder of ['ink', 'trace', 'stock']) {
    const kit = {};
    for (const [type, pack] of Object.entries(packs(folder))) {
      for (const [path, body] of Object.entries(pack ?? {})) {
        const dest = join(out, folder, type, folder, path);
        mkdirSync(dirname(dest), { recursive: true });
        const bytes = encode(body);
        writeFileSync(dest, bytes, { flag: 'wx' });
        kit[(type === 'behavior_packs' ? 'InkBP/' : 'InkRP/') + path] = bytes;
      }
      const list = pack ? [{ pack_id: pack['manifest.json'].header.uuid, version }] : [];
      writeFileSync(join(out, folder, 'world_' + type + '.json'), encode(list), { flag: 'wx' });
    }
    if (folder === 'ink') writeFileSync(join(out, 'FirstInk.mcaddon'), zipSync(kit), { flag: 'wx' });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 3) throw Error('Usage: node first-ink.mjs <new-folder>');
  build(process.argv[2]);
}
