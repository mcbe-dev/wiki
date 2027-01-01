import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { bundle, png } from '../shaftline/bundle.mjs';

const values = [
  ['Water', 0x5ad9ff, ['...X...', '...X...', '..XXX..', '.XXXXX.', '.XXXXX.', 'XXXXXXX', 'XX.XXXX', '.XX.XX.', '..XXX..']],
  ['Power', 0xffca57, ['...XXX.', '..XXX..', '..XXX..', '.XXX...', 'XXXXXXX', '...XXX.', '..XXX..', '..XX...', '.X.....']],
  ['Food', 0x8ae686, ['.....XX', '...XXXX', '..XXXXX', '.XXX.XX', '.XX.XX.', '.X.XXX.', '..XXX..', '.X.....', 'X......']],
];
const ranks = [0, 1, 2];
const top = { anchor_from: 'top_left', anchor_to: 'top_left' };
const binding = binding_name => ({ binding_name, binding_condition: 'always' });
const view = (source_property_name, target_property_name, source_control_name) => ({
  binding_type: 'view', source_property_name, target_property_name,
  ...(source_control_name && { source_control_name }),
});
const visible = view('#outpost_match', '#visible', 'outpost_state');
const append = (array_name, value) => ({ modifications: [{ array_name, operation: 'insert_back', value }] });
const texture = name => 'textures/ui/aw_outpost/' + name;

function columns(prefix, collection_name, field) {
  return { type: 'collection_panel', size: [0, 0], collection_name,
    controls: ranks.map(i => ({ ['op_' + prefix + i]: {
      type: 'panel', size: [0, 0], collection_index: i,
      bindings: [{ binding_type: 'collection', binding_collection_name: collection_name, ...binding(field) }],
    } })),
  };
}

function state() {
  const bindings = [binding('#objective_sidebar_name'), binding('#scoreboard_sidebar_size')];
  for (const i of ranks) {
    bindings.push(view('#player_name_sidebar', '#name' + i, 'op_name' + i),
      view('(#player_score_sidebar - 0)', '#score' + i, 'op_score' + i));
  }
  for (const [name] of values) {
    const key = '#' + name.toLowerCase();
    const match = i => "(#name" + i + " = '+" + name + "')";
    bindings.push(view('((' + match(0) + ' or ' + match(1) + ') or ' + match(2) + ')', key + '_present'));
    for (const i of ranks) bindings.push(view('(#score' + i + ' * ' + match(i) + ')', key + i));
    bindings.push(view('((' + key + '0 + ' + key + '1) + ' + key + '2)', key));
  }
  bindings.push(view("((#objective_sidebar_name = 'Outpost') and (#scoreboard_sidebar_size = 3))", '#outpost_shape'),
    view('((#outpost_shape and #water_present) and (#power_present and #food_present))', '#outpost_match'));
  return { type: 'panel', size: [0, 0], bindings };
}

function label(text, offset, width, color, bindings = []) {
  return { type: 'label', ...top, layer: 3, size: [width, 10], offset, color, localize: false,
    text_alignment: bindings.length ? 'right' : 'left', text, bindings };
}

function card() {
  const controls = [{ heading: label('OUTPOST', [8, 5], 100, [0.89, 0.97, 1]) }];
  values.forEach(([name], i) => {
    const key = name.toLowerCase(), y = 20 + i * 19;
    controls.push(
      { [key + '_label']: label(name, [20, y], 64, [0.87, 0.92, 0.97]) },
      { [key + '_value']: label('#text', [88, y], 32, [1, 1, 1],
        [view("('§r' + #" + key + ")", '#text', 'outpost_state')]) },
      { [key + '_fill']: { type: 'image', ...top, offset: [20, y + 11], size: [100, 4], layer: 2,
        texture: texture(key), clip_direction: 'left', clip_pixelperfect: false,
        bindings: [view('(1 - (#' + key + ' * .01))', '#clip_ratio', 'outpost_state')] } });
  });
  return { type: 'image', texture: texture('panel'), size: [128, 78], layer: 3,
    anchor_from: 'right_middle', anchor_to: 'right_middle', offset: [-3, 0], bindings: [visible], controls };
}

export function sidebar() {
  const stock = () => append('bindings', [view('(not #outpost_match)', '#visible', 'outpost_state')]);
  return {
    namespace: 'scoreboard',
    scoreboard_sidebar: append('controls', [
      { op_names: columns('name', 'scoreboard_players', '#player_name_sidebar') },
      { op_scores: columns('score', 'scoreboard_scores', '#player_score_sidebar') },
      { outpost_state: state() },
      { outpost_mount: { type: 'panel', size: [0, 0], anchor_from: 'right_middle', anchor_to: 'right_middle',
        controls: [{ outpost_card: card() }] } },
    ]),
    'scoreboard_sidebar/main': stock(),
    'scoreboard_sidebar/displayed_objective_background': stock(),
  };
}

function panel(x, y) {
  const dx = Math.min(x, 127 - x), dy = Math.min(y, 77 - y);
  if (dx + dy < 3) return undefined;
  if (!dx || !dy || dx + dy === 3) return 0x11202c;
  if (dx === 1 || dy === 1 || dx + dy === 4) return 0x456173;
  if (y < 17) {
    if (x >= 108 && x < 120 && (x - 108) % 5 < 2 && y <= 11 && y >= 9 - 2 * Math.floor((x - 108) / 5)) return 0x72e4c5;
    return 0x213d50;
  }
  const i = Math.floor((y - 20) / 19), line = (y - 20) % 19;
  if (values[i]) {
    const [, color, glyph] = values[i];
    if (glyph[line]?.[x - 7] === 'X') return color;
    if (line >= 11 && line < 15 && x >= 20 && x < 120) return 0x334959;
  }
  return 0x152534;
}

export function generate(out, mode = 'release') {
  if (!['release', 'stock'].includes(mode)) throw Error('Use release or stock');
  const bp = { 'scripts/main.js': readFileSync(new URL('./main.js', import.meta.url)) };
  const rp = {};
  if (mode === 'release') {
    rp['ui/scoreboards.json'] = sidebar();
    rp[texture('panel') + '.png'] = png(128, 78, panel);
    for (const [name, color] of values) rp[texture(name.toLowerCase()) + '.png'] = png(100, 4, () => color);
  }
  bundle({ name: 'Outpost', description: 'Shared supplies on an unused sidebar', bp, rp, out });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [out, flag, ...extra] = process.argv.slice(2);
  if (!out || extra.length || (flag && flag !== '--stock')) throw Error('Use a fresh directory and optional --stock');
  generate(out, flag ? 'stock' : 'release');
}
