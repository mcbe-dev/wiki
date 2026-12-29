import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

const uuid = n => '8a384a4f-f933-477c-8ff3-d84b8e0327d' + n;
const version = [1, 0, 0];
const full = ['100%', '100%'];
const image = color => ({ type: 'image', texture: 'textures/ui/White', size: full, color });
const label = text => ({ type: 'label', text, localize: false, layer: 5, font_scale_factor: 0.86 });
const mappings = [
  ['Mode', 'button.graphics_mode'],
  ['Switch', 'button.graphics_mode_switch'],
  ['Renderer', 'button.toggle_renderer'],
  ['Settings', 'button.menu_settings'],
  ['Slot 8', 'button.slot_8'],
];

const add = name => ({ modifications: [
  { array_name: 'controls', operation: 'insert_back', value: [{ ['probe@gfxprobe.' + name]: {} }] },
] });

function radio(mode, text, x) {
  const key = '#graphics_mode_radio_' + mode;
  return {
    ['choose_' + mode]: {
      type: 'toggle', size: [77, 21], offset: [x, 0], toggle_name: key, radio_toggle_group: true,
      checked_control: 'on', unchecked_control: 'off', checked_hover_control: 'onHover', unchecked_hover_control: 'offHover',
      bindings: [{ binding_type: 'global', binding_name: key, binding_name_override: '#toggle_state' }],
      button_mappings: [
        { from_button_id: 'button.menu_select', to_button_id: 'button.menu_select', mapping_type: 'pressed' },
        { from_button_id: 'button.menu_ok', to_button_id: 'button.menu_ok', mapping_type: 'focused' },
      ],
      controls: [
        { on: image([0.02, 0.44, 0.31]) }, { off: image([0.12, 0.19, 0.3]) },
        { onHover: image([0.06, 0.54, 0.39]) }, { offHover: image([0.52, 0.32, 0.02]) },
        { title: label(text) },
      ],
    },
  };
}

export function files(pbr) {
  const n = pbr ? 1 : 3;
  const anchor = { anchor_from: 'top_middle', anchor_to: 'top_middle', layer: 200 };
  const ui = { namespace: 'gfxprobe' };
  const controls = mappings.map(([text, id], i) => {
    ui['seen' + i] = { anim_type: 'alpha', from: 1, to: 1, duration: 2, play_event: id };
    return { ['action_' + i]: {
      type: 'button', size: [58, 22], offset: [(i - 2) * 60, 0],
      default_control: 'idle', hover_control: 'hover', pressed_control: 'press',
      button_mappings: [{ from_button_id: 'button.menu_select', to_button_id: id, mapping_type: 'pressed' }],
      controls: [
        { idle: image([0.06, 0.13, 0.23]) }, { hover: image([0.5, 0.32, 0.02]) },
        { press: image([0.01, 0.28, 0.58]) },
        { line: { ...image([0.04, 0.75, 0.53]), size: ['100%', 3], offset: [0, 9], layer: 3, alpha: 0,
          anims: ['@gfxprobe.seen' + i] } },
        { title: label((i + 1) + ' ' + text) },
      ],
    } };
  });
  ui.hud = { type: 'panel', ...anchor, size: [300, 24], offset: [0, 18], controls };
  ui.pad = { type: 'panel', ...anchor, size: [300, 56], offset: [0, 5], controls: [
    { background: { ...image([0.025, 0.06, 0.1]), size: [307, 56], layer: -1 } },
    { actions: { type: 'panel', offset: [0, -12], size: [300, 22], controls } },
    { choices: { type: 'panel', offset: [0, 13], size: [300, 21], controls: [
      radio('simple', 'Simple', -40), radio('deferred', 'Vibrant Visuals', 40),
      { name: { ...label(pbr ? 'PBR' : 'No PBR'), offset: [-113, 0] } },
      { tag: { ...label('$place'), offset: [113, 0] } },
    ] } },
  ] };
  const pad = place => {
    const obj = add('pad');
    obj.modifications[0].value[0]['probe@gfxprobe.pad'].$place = place;
    return obj;
  };
  return {
    'manifest.json': {
      format_version: 2,
      header: { name: 'Graphics Switch Lab ' + n, description: 'Disposable menu and HUD probes. Changes number keys.',
        uuid: uuid(n), version, min_engine_version: [1, 26, 70] },
      modules: [{ type: 'resources', uuid: uuid(n + 1), version }],
      ...(pbr ? { capabilities: ['pbr'] } : {}),
    },
    'ui/_ui_defs.json': { ui_defs: ['ui/graphics_switch.json'] },
    'ui/graphics_switch.json': ui,
    'ui/hud_screen.json': {
      namespace: 'hud',
      hud_screen: {
        always_accepts_input: true,
        button_mappings: mappings.map(([, id], i) => ({
          from_button_id: 'button.slot' + (i + 1), to_button_id: id, mapping_type: 'global',
        })),
      },
      root_panel: add('hud'),
    },
    'ui/pause_screen.json': { namespace: 'pause', pause_screen_content: pad('Pause') },
    'ui/settings_sections/settings_common.json': { namespace: 'settings_common', settings_content: pad('Legacy') },
  };
}

export function build(output) {
  mkdirSync(output);
  for (const name of ['plain', 'pbr', 'bare']) {
    const root = join(output, name);
    const write = (file, data) => {
      const dest = join(root, file);
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
    };
    const resources = [];
    if (name !== 'plain') {
      const pack = files(name === 'pbr');
      for (const [file, data] of Object.entries(pack)) write('resource_packs/gfxprobe/' + file, data);
      resources.push({ pack_id: pack['manifest.json'].header.uuid, version });
    }
    write('world_behavior_packs.json', []);
    write('world_resource_packs.json', resources);
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2] || process.argv.length !== 3) throw Error('Usage: node graphics-switch.mjs <new-output-folder>');
  build(process.argv[2]);
}
