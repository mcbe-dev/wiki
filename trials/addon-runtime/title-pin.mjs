const title = { binding_name: '#hud_title_text_string' };
const view = (source_property_name, target_property_name) => ({
  binding_type: 'view', source_property_name, target_property_name
});
const match = "(('%.3s' * #hud_title_text_string) = 'XY:')";
const x = "((('%.6s' * #hud_title_text_string) - 'XY:') - 0)";
const y = "((('%.9s' * #hud_title_text_string) - ('%.6s' * #hud_title_text_string)) - 0)";
const top = { anchor_from: 'top_left', anchor_to: 'top_left' };
const mint = [0.13, 0.97, 0.73], amber = [1, 0.66, 0.16];
const fill = (size, color, layer = 1) => ({ type: 'image', texture: 'textures/ui/White', color, size, layer });
const label = (text, size, color) => ({
  type: 'label', size, color, text, localize: false, font_scale_factor: 0.78, layer: 4
});
const at = (name, x, y, value) => ({ [name]: { ...top, offset: [x, y], ...value } });

function marker(id, wide = false) {
  const dot = { ...fill([8, 8], ['live', 'factory', 'mirror'].includes(id) ? mint : amber, 5), ...top };
  if (id === 'fixed') return {
    ...dot, offset: [5, 7], property_bag: { '#sample': [16, 40] }, bindings: [view('#sample', '#offset')]
  };
  if (id === 'text' || id === 'scalar') return {
    ...dot, offset: [5, 7], bindings: [title, view(id === 'text' ? '#hud_title_text_string' : x, '#offset')]
  };
  const corner = id === 'center' ? 'center' : id === 'mirror' ? 'top_right' : 'top_left';
  return {
    ...dot, anchor_from: corner, anchor_to: corner,
    use_anchored_offset: id !== 'off',
    bindings: [title,
      view('(' + x + (wide ? ' * .0078125)' : ' * .015625)'), '#anchored_offset_value_x'),
      view('(' + y + ' * .015625)', '#anchored_offset_value_y')]
  };
}

const slots = [
  ['live', 'Static HUD'], ['factory', 'Title factory'], ['mirror', 'Top right'], ['fixed', 'Array'],
  ['scalar', 'Number'], ['text', 'Title string'], ['center', 'Center'], ['off', 'Flag off']
];

export function pinScreen() {
  const board = [{ back: fill(['100%', '100%'], [0.025, 0.056, 0.1]) }];
  const dynamic = [];
  for (const [n, [id, name]] of slots.entries()) {
    const left = 10 + n % 4 * 74, upper = 16 + Math.floor(n / 4) * 80;
    board.push(at('tag_' + id, left, upper - 11, label(name, [67, 10], n < 3 ? mint : [0.89, 0.92, 1])));
    board.push(at('xy_tile_' + id, left, upper, fill([64, 64], [0.10, 0.17, 0.25], 2)));
    const panel = { type: 'panel', size: [64, 64], layer: 4, controls: [{ ['xy_mark_' + id]: marker(id) }] };
    (id === 'live' ? board : dynamic).push(at('plane_' + id, left, upper, panel));
  }
  board.push(at('status', 8, 163, label('TITLE    /    POSITION', [120, 10], [0.66, 0.75, 0.87])));
  dynamic.push(at('payload', 197, 163, {
    ...label('#text', [96, 10], mint), bindings: [title, view('#hud_title_text_string', '#text')]
  }));
  return {
    namespace: 'aw_pin',
    plate: { type: 'panel', size: [306, 178], layer: 80, controls: board },
    sample: { type: 'panel', size: [306, 178], layer: 100, bindings: [title, view(match, '#visible')], controls: dynamic }
  };
}

export const pinHud = {
  namespace: 'hud',
  hud_title_text: { modifications: [{ array_name: 'bindings', operation: 'insert_back',
    value: [title, view('(not ' + match + ')', '#visible')] }] },
  root_panel: { modifications: [{ array_name: 'controls', operation: 'insert_back', value: [
    { 'xy_board@aw_pin.plate': {} },
    { xy_host: { type: 'panel', size: [306, 178], layer: 81,
      factory: { name: 'hud_title_text_factory', control_ids: { hud_title_text: 'xy_sample@aw_pin.sample' } }
    } }
  ] }] }
};

// For the sender. This helper is not required by the resource pack.
export function xyTitle(x, y) {
  if (![x, y].every(Number.isFinite)) throw Error('Expected two finite coordinates');
  const field = (n, max) => String(Math.max(0, Math.min(max, Math.round(n)))).padStart(3, '0');
  return 'XY:' + field(x, 120) + field(y, 56);
}

export const xyHud = {
  namespace: 'hud',
  hud_title_text: pinHud.hud_title_text,
  root_panel: { modifications: [{ array_name: 'controls', operation: 'insert_back', value: [
    { xy_host: { type: 'panel', size: [128, 64], layer: 31, offset: [-10, 12],
      anchor_from: 'top_right', anchor_to: 'top_right',
      factory: { name: 'hud_title_text_factory', control_ids: { hud_title_text: 'xy_map@aw_pin.map' } }
    } }
  ] }] }
};

export const xyMap = {
  namespace: 'aw_pin',
  map: {
    type: 'panel', size: [128, 64], bindings: [title, view(match, '#visible')],
    controls: [
      { xy_tile_factory: { ...fill([128, 64], [0.044, 0.106, 0.189]), alpha: 0.9 } },
      { h: fill([128, 1], [0.16, 0.30, 0.45], 2) },
      { v: fill([1, 64], [0.16, 0.30, 0.45], 2) },
      { xy_mark_factory: marker('factory', true) }
    ]
  }
};
