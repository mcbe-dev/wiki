import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const version = [1, 0, 0];
const variants = ['guide', 'plain', 'badge', 'menu', 'walk', 'grab', 'bag', 'bars', 'quiet', 'below', 'both', 'dummy', 'pin', 'overlay'];
const uuid = n => '39aa0090-7652-46f7-a7b7-b13d015e9' + String(n).padStart(3, '0');
const script = file => readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const raw = value => Buffer.from(typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n');
const json = value => Buffer.isBuffer(value) ? value : raw(value);
const size = ['100%', '100%'];
const top = { anchor_from: 'top_left', anchor_to: 'top_left' };
const sky = [0.07, 0.17, 0.25], yellow = [0.98, 0.79, 0.36], mint = [0.42, 0.93, 0.79];
const block = (color, extra = {}) => ({ type: 'image', texture: 'textures/ui/White', color, size, ...extra });
const text = (value, color, extra = {}) => ({
  type: 'label', text: value, localize: false, color, layer: 5, font_scale_factor: 0.9, ...extra,
});
const insert = controls => ({ modifications: [{ array_name: 'controls', operation: 'insert_back', value: controls }] });
const map = (from, to, kind) => ({ from_button_id: 'button.' + from, to_button_id: 'button.' + to, mapping_type: kind });

function key(to, host, compact = false) {
  const send = to === 'form_button_click';
  const active = host === 'FORM';
  return {
    type: 'button', size: compact ? [86, 20] : [112, 28], layer: 20, focus_enabled: active,
    default_control: 'idle', pressed_control: 'pressed', hover_control: 'hover',
    button_mappings: [
      map('menu_select', to, 'pressed'), map('menu_ok', to, 'focused'),
      ...(send ? [map('scoreboard', to, 'global')] : []),
    ],
    ...(active ? { bindings: [{ binding_type: 'collection_details', binding_collection_name: 'form_buttons',
      binding_condition: 'always' }] } : {}),
    controls: [
      { idle: block(sky) }, { hover: block([0.06, 0.34, 0.46]) }, { pressed: block([0.46, 0.25, 0.07]) },
      { edge: block(send ? yellow : mint, { size: [2, compact ? 14 : 18], offset: [compact ? -40 : -52, 0], layer: 4 }) },
      { host: text(send ? (compact ? 'TAB' : host + '  /  TAB') : 'CONTROL', send ? yellow : mint, { offset: [1, compact ? -5 : -6] }) },
      { label: text(active ? '#text' : send ? 'Mark position' : to === 'menu_exit' ? 'Close bag' : 'Slot 8',
        [1, 1, 1], { offset: [1, compact ? 5 : 6], ...(active ? { bindings: [{
          binding_type: 'collection', binding_collection_name: 'form_buttons', binding_name: '#form_button_text',
          binding_name_override: '#text', binding_condition: 'always',
        }] } : {}) }) },
      { pulse: block(mint, { size: ['100%', 2], offset: [0, compact ? 9 : 13], layer: 8, alpha: 0,
        anims: ['@trail.seen_' + to] }) },
    ],
  };
}

function pair(host) {
  const right = key(host === 'BAG' ? 'menu_exit' : 'slot_8', host);
  return {
    type: 'panel', ...top, size: [228, 28], offset: [10, 10], layer: 60,
    controls: [
      { ['trail_' + host]: { ...key('form_button_click', host), offset: [-58, 0] } },
      { trail_control: { ...right, offset: [58, 0] } },
    ],
  };
}

export function screens(variant) {
  if (variant === 'overlay') return screens('both');
  const badge = variant === 'badge';
  const layered = variant === 'below' || variant === 'both';
  const pin = variant === 'pin';
  const compact = pin || layered;
  const persist = variant === 'bars' || variant === 'quiet';
  const hud = {
    namespace: 'hud',
    root_panel: insert([
      { trail_hud: { type: 'panel', anchor_from: 'top_right', anchor_to: 'top_right',
        size: [48, 15], offset: [-12, 10], layer: 64, controls: [{ tile: block(sky) }, { name: text('HUD', mint) }] } },
      ...(badge ? [{ badge: pair('HUD') }] : []),
    ]),
    ...(badge ? { hud_screen: {
      always_accepts_input: true, is_showing_menu: true, should_steal_mouse: false, absorbs_input: true,
    } } : {}),
    ...(persist ? { hud_screen: { render_only_when_topmost: false, '$screen_animations': [], '$background_animations': [],
      ...(variant === 'quiet' ? { '$use_loading_bars': false } : {}) } } : {}),
  };
  const ui = { namespace: 'trail' };
  for (const to of ['form_button_click', 'menu_exit', 'slot_8']) {
    ui['seen_' + to] = { anim_type: 'alpha', from: 1, to: 1, duration: 1.9, play_event: 'button.' + to };
  }
  const screen = {
    namespace: 'server_form',
    third_party_server_screen: {
      force_render_below: !persist, render_game_behind: true, absorbs_input: false,
      is_showing_menu: !['walk', 'grab', 'both', 'below', 'pin'].includes(variant),
      should_steal_mouse: variant === 'grab' || pin,
      ...(layered ? { render_only_when_topmost: false, always_accepts_input: variant === 'both',
        screen_draws_last: true } : {}),
      '$use_loading_bars': false, '$screen_background_alpha': 0, '$screen_animations': [], '$background_animations': [],
    },
    main_screen_content: {
      size,
      controls: [{
        trail_stack: {
          type: 'stack_panel', collection_name: 'form_buttons', size: compact ? [86, 20] : [112, 28], ...top,
          offset: compact ? [10, 2] : [10, 44], layer: 60,
          controls: [{ trail_submit: { collection_index: 0, ...key('form_button_click', 'FORM', compact) } }],
        },
      }],
    },
  };
  const inventory = {
    namespace: 'crafting', recipe_inventory_screen_content: insert([{ trail_inventory: pair('BAG') }]),
    ...(variant === 'bag' ? { inventory_screen: { is_showing_menu: false } } : {}),
  };
  const files = {
    'ui/_ui_defs.json': { ui_defs: ['ui/trail.json'] }, 'ui/trail.json': ui, 'ui/hud_screen.json': hud,
    'ui/inventory_screen.json': inventory, 'ui/server_form.json': screen,
  };
  if (layered || pin) {
    delete files['ui/inventory_screen.json'];
    delete files['ui/hud_screen.json'];
  }
  if (variant === 'dummy') {
    const child = { ...screen.main_screen_content.controls[0].trail_stack };
    child.offset = [10, 4];
    child.controls[0].trail_submit.controls[5].label = text('Mark position', [1, 1, 1], { offset: [1, 6] });
    files['ui/hud_screen.json'].root_panel = insert([{ static_form: child }]);
    files['ui/inventory_screen.json'].recipe_inventory_screen_content = insert([{ static_form: child }]);
  }
  return files;
}

function dial(i, j) {
  const x = i - 15, y = j - 15, r = x * x + y * y;
  if (r < 10) return [255, 234, 185];
  if (Math.abs(x + y * 0.5) <= 3 - Math.abs(y) * 0.25 && Math.abs(y) <= 11) {
    return y < 0 ? [255, 180, 66] : [89, 218, 204];
  }
  if (r >= 142 && r < 175) return [101, 173, 201];
  return r < 142 ? [12, 35, 57] : [23, 57, 81];
}

export function build(out) {
  mkdirSync(out);
  const icon = png(128, 128, (x, y) => dial(x >> 2, y >> 2));
  for (const [i, tag] of variants.entries()) {
    const n = 10 * i;
    const overlay = tag === 'overlay';
    const pin = tag === 'pin' || overlay;
    const starter = tag === 'guide', needsRP = !starter && tag !== 'plain';
    const header = index => ({
      name: overlay ? 'Trail Marker - inventory test' : pin ? 'Trail Marker - one-form test world' : starter ? 'Trail Note' : 'Trail test ' + tag,
      description: pin ? 'Use alone in a new world. /scriptevent aw:pin open' : starter ? 'Sneak with a clock for position or a compass for a menu.' : 'Isolated UI test.',
      version, min_engine_version: [1, 26, 70], uuid: uuid(index),
    });
    const bp = {
      'manifest.json': {
        format_version: 2, header: header(n),
        modules: [{ type: 'data', version, uuid: uuid(n + 1) },
          { type: 'script', version, language: 'javascript', entry: 'scripts/main.js', uuid: uuid(n + 2) }],
        dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' },
          { module_name: '@minecraft/server-ui', version: '2.4.0' }, ...(needsRP ? [{ uuid: uuid(n + 3), version }] : [])],
      },
      'pack_icon.png': icon, 'scripts/trail-note.js': script('trail-note.js'),
      'scripts/main.js': starter ? "import { install } from './trail-note.js';\ninstall();\n"
        : script('trail-note-probe.js').replace('TRIAL_VARIANT', tag),
    };
    if (pin) {
      delete bp['scripts/trail-note.js'];
      bp['scripts/main.js'] = script('trail-marker.js');
    }
    const kit = {};
    const rp = needsRP ? {
      'manifest.json': {
        format_version: 2, header: header(n + 3),
        modules: [{ type: 'resources', version, uuid: uuid(n + 4) }], capabilities: ['pbr'],
      },
      'pack_icon.png': icon, ...screens(tag),
    } : {};
    for (const [key, pack] of Object.entries({ behavior_packs: bp, resource_packs: rp })) {
      mkdirSync(join(out, tag, key), { recursive: true });
      const bytes = {};
      for (const [file, data] of Object.entries(pack)) {
        const path = join(out, tag, key, tag, file);
        mkdirSync(dirname(path), { recursive: true });
        bytes[file] = json(data);
        if (pin) kit[(key === 'behavior_packs' ? 'MarkerBP/' : 'MarkerRP/') + file] = bytes[file];
        writeFileSync(path, bytes[file], { flag: 'wx' });
      }
      const list = pack['manifest.json'] ? [{ pack_id: pack['manifest.json'].header.uuid, version }] : [];
      writeFileSync(join(out, tag, 'world_' + key + '.json'), raw(list), { flag: 'wx' });
      if (starter && key === 'behavior_packs') {
        writeFileSync(join(out, 'TrailNote.mcpack'), zipSync(bytes), { flag: 'wx' });
      }
    }
    if (pin) writeFileSync(join(out, overlay ? 'TrailOverlay.mcaddon' : 'TrailMarker.mcaddon'), zipSync(kit), { flag: 'wx' });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 3) throw Error('Usage: node trail-note.mjs <new-output-folder>');
  build(process.argv[2]);
}
