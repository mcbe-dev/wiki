import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';

const version = [1, 0, 0];
const labels = ['Custom', 'Jump', 'Sneak', 'Slot 8', 'Slot 5', 'Bag'];
const ids = ['aw_hold', 'jump', 'sneak', 'slot_8', 'slot_5', 'hotbar_inventory_button'];
const json = obj => Buffer.from(JSON.stringify(obj, null, 2) + '\n');
const source = name => readFileSync(new URL(name, import.meta.url));
const uuid = n => '225d018f-bece-48f2-9cb7-0e0528c2' + n.toString(16).padStart(4, '0');
const header = (name, description, n) => ({
  name, description, uuid: uuid(n), version, min_engine_version: [1, 26, 70],
});

function behavior(n) {
  const files = {};
  const lab = n !== 0;
  const name = lab ? 'Hold Tag Lab ' + n : 'Hold Tag';
  files['manifest.json'] = json({
    format_version: 2,
    header: header(name, 'Watch Jump and Sneak tags in the action bar.', n),
    modules: [
      { type: 'data', uuid: uuid(n + 1), version },
      { type: 'script', language: 'javascript', entry: 'scripts/main.js', uuid: uuid(n + 2), version },
    ],
    dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }],
  });
  const filesToLoad = lab ? ['holdtag-probe.js', 'holdtag.js', 'holdtag-meter.js'] : ['holdtag.js', 'holdtag-meter.js'];
  if (n >= 30) filesToLoad.unshift('holdtag-first.js');
  for (const file of filesToLoad) files['scripts/' + file] = source(file);
  files['scripts/main.js'] = Buffer.from(filesToLoad.map(file => `import "./${file}";\n`).join(''));
  return files;
}

function resource(n, name) {
  const full = ['100%', '100%'];
  const image = color => ({ type: 'image', texture: 'textures/ui/White', size: full, color });
  const ui = { namespace: 'holdtag' };
  const controls = ids.map((id, i) => {
    ui['seen' + i] = { anim_type: 'alpha', from: 1, to: 1, duration: 2, play_event: 'button.' + id };
    return { ['test_' + id]: {
      type: 'button', size: [46, 24], offset: [(i - 2.5) * 48, 0],
      default_control: 'idle', hover_control: 'over', pressed_control: 'down', prevent_touch_input: true,
      button_mappings: [{ from_button_id: 'button.menu_select', to_button_id: 'button.' + id, mapping_type: 'pressed' }],
      controls: [
        { idle: image([0.06, 0.14, 0.23]) }, { over: image([0.51, 0.35, 0.04]) }, { down: image([0.01, 0.26, 0.56]) },
        { pulse: { ...image([0.05, 0.5, 0.37]), size: ['100%', 4], offset: [0, 9], layer: 2, alpha: 0, anims: ['@holdtag.seen' + i] } },
        { title: { type: 'label', text: `${i + 1} ${labels[i]}`, localize: false, font_scale_factor: 0.8, layer: 3 } },
      ],
    } };
  });
  ui.pad = { type: 'panel', size: [288, 28], anchor_from: 'top_middle', anchor_to: 'top_middle',
    offset: [0, n >= 30 ? 68 : 22], layer: 40, controls };
  const screen = {
    namespace: 'hud',
    hud_screen: {
      always_accepts_input: true,
      ...(name === 'pointer' || name === 'menu' ? { should_steal_mouse: false } : {}),
      ...(name === 'menu' ? { is_showing_menu: true, absorbs_input: true } : {}),
      button_mappings: ids.map((id, i) => ({
        from_button_id: 'button.slot' + (i + 1), to_button_id: 'button.' + id, mapping_type: 'global',
      })),
    },
    root_panel: { modifications: [
      { array_name: 'controls', operation: 'insert_back', value: [{ 'holdtag_panel@holdtag.pad': {} }] },
    ] },
  };
  return {
    'manifest.json': json({ format_version: 2,
      header: header('Hold Tag HUD ' + n, 'Disposable HUD mapping test. Changes number keys.', n + 3),
      modules: [{ type: 'resources', uuid: uuid(n + 4), version }],
    }),
    'ui/_ui_defs.json': json({ ui_defs: ['ui/holdtag.json'] }),
    'ui/holdtag.json': json(ui),
    'ui/hud_screen.json': json(screen),
  };
}

export function build(output) {
  mkdirSync(output);
  writeFileSync(join(output, 'HoldTag.mcpack'), zipSync(behavior(0)), { flag: 'wx' });
  for (const [name, n] of [['starter', 0], ['hud', 10], ['pointer', 20], ['early', 30], ['menu', 40]]) {
    const root = join(output, name);
    mkdirSync(root);
    const place = (type, files) => {
      const ids = [];
      if (files) {
        const { header } = JSON.parse(files['manifest.json']);
        ids.push({ pack_id: header.uuid, version: header.version });
        const dir = join(root, type, 'holdtag');
        mkdirSync(join(dir, type === 'behavior_packs' ? 'scripts' : 'ui'), { recursive: true });
        for (const [file, data] of Object.entries(files)) writeFileSync(join(dir, file), data, { flag: 'wx' });
      }
      writeFileSync(join(root, 'world_' + type + '.json'), json(ids), { flag: 'wx' });
    };
    place('behavior_packs', behavior(n));
    place('resource_packs', n ? resource(n, name) : null);
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2] || process.argv.length !== 3) throw Error('Usage: node holdtag.mjs <new-output-folder>');
  build(process.argv[2]);
}
