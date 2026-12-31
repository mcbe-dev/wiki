// Two separate controls for research. Never add these to ServerShortcut.mcpack.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { zipSync, strToU8 } from 'fflate';

const ids = {
  StartGrids: ['fb79097e-45e7-4c8c-b488-7801bd29a138', '86160adc-6001-44eb-8fee-d6d142265e2c'],
  OverlayButtons: ['8ec55e49-a2de-42f7-9942-9df69f412ec9', '430b98e0-c65e-4225-9f9d-d14bfb7e6657'],
};
const origin = { anchor_from: 'top_left', anchor_to: 'top_left' };
const append = control => ({
  modifications: [{ array_name: 'controls', operation: 'insert_back', value: [control] }],
});

function addGrids(start) {
  const controls = [];
  const cases = [
    ['fixed', null],
    ['local_worlds', '#local_world_item_grid_dimension'],
    ['servers_network_worlds', '#servers_network_world_item_grid_dimension'],
    ['dev_new_play_screen_radio', '#dev_new_play_screen_radio_dimension'],
    ['dev_new_main_menu_screen_radio', '#dev_new_main_menu_screen_radio_dimension'],
  ];
  for (const [i, [name, dim]] of cases.entries()) {
    start['probe_cell_' + i] = {
      type: 'label', size: [24, 12], text: 'CELL', localize: false, color: [0, 1, 0],
    };
    const grid = {
      type: 'grid', size: [72, 14], grid_item_template: 'start.probe_cell_' + i,
      ...origin, offset: [164, i * 16], grid_rescaling_type: 'none',
    };
    if (dim) {
      grid.collection_name = name;
      grid.grid_dimension_binding = dim;
      grid.bindings = [{ binding_name: dim, binding_condition: 'visible' }];
    } else grid.grid_dimensions = [2, 1];
    controls.push({ ['tag_' + i]: {
      type: 'label', text: name, localize: false, size: [162, 13], ...origin, offset: [1, i * 16],
    } }, { ['probe_' + i]: grid });
  }
  start.start_screen_content = append({ lab_sheet: {
    type: 'image', texture: 'textures/ui/Black', color: [0, 0, 0], size: [242, 82],
    ...origin, offset: [4, 4], layer: 100, controls,
  } });
}

export function diagnostic(name) {
  if (!Object.hasOwn(ids, name)) throw Error('Unknown probe');
  const [uuid, moduleId] = ids[name];
  const manifest = JSON.parse(readFileSync(new URL('rp/manifest.json', import.meta.url)));
  Object.assign(manifest.header, {
    uuid, name: 'Play menu probe - ' + name,
    description: 'Diagnostic only. Enable alone, restart, then disable after testing.',
  });
  manifest.modules[0].uuid = moduleId;
  const start = JSON.parse(readFileSync(new URL('rp/ui/start_screen.json', import.meta.url)));
  const files = { 'manifest.json': manifest, 'ui/start_screen.json': start };
  if (name === 'StartGrids') addGrids(start);
  else {
    for (const [ns, key, label, x] of [
      ['toast_screen', 'toast_screen_content', 'TOAST', 36],
      ['debug_screen', 'content_panel', 'DEBUG', 121],
    ]) {
      files['ui/' + ns + '.json'] = {
        namespace: ns,
        [key]: append({ ['probe_' + label + '@common_buttons.light_text_button']: {
          ...origin, offset: [x, 1], size: [77, 20], layer: 65,
          $pressed_button_name: 'button.menu_servers', $button_text: label + ' GO', focus_enabled: false,
        } }),
      };
    }
  }
  // Keep the exact same positive-control start button and translations as the trial.
  const packed = Object.fromEntries(Object.entries(files).map(([path, value]) =>
    [path, strToU8(JSON.stringify(value, null, 2))]));
  for (const file of ['en_US.lang', 'ko_KR.lang', 'languages.json']) {
    packed['texts/' + file] = readFileSync(new URL('rp/texts/' + file, import.meta.url));
  }
  return zipSync(packed, { level: 9, mtime: new Date(2026, 0, 1) });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  mkdirSync(new URL('build/', import.meta.url), { recursive: true });
  for (const name of Object.keys(ids)) {
    writeFileSync(new URL('build/' + name + '.mcpack', import.meta.url), diagnostic(name));
  }
}
