const mint = [0.12, 0.9, 0.69], gold = [1, 0.65, 0.12], blue = [0.20, 0.47, 0.92];
const full = ['100%', '100%'];
const rectangle = (size, color, layer = 1) => ({ type: 'image', texture: 'textures/ui/White', size, color, layer });
const label = (text, width = 78) => ({
  type: 'label', size: [width, 11], text, localize: false, color: [0.92, 0.95, 1], font_scale_factor: 0.88, layer: 6
});
const at = (name, x, y, control) => ({
  [name]: { anchor_from: 'top_left', anchor_to: 'top_left', offset: [x, y], ...control }
});
const view = (source_control_name, target_property_name, source_property_name = '#toggle_state') => ({
  binding_type: 'view', source_control_name, source_property_name, target_property_name
});
function toggle(id) {
  return {
    type: 'toggle', size: [40, 18], layer: 4, toggle_name: 'ap_switch_' + id, focus_enabled: true,
    toggle_on_button: 'toggle.toggle_on', toggle_off_button: 'toggle.toggle_off',
    button_mappings: [
      { from_button_id: 'button.menu_select', to_button_id: 'button.menu_select', mapping_type: 'pressed' },
      { from_button_id: 'button.menu_ok', to_button_id: 'button.menu_ok', mapping_type: 'focused' }
    ],
    unchecked_control: 'off', unchecked_hover_control: 'off', unchecked_locked_control: 'off', unchecked_locked_hover_control: 'off',
    checked_control: 'on', checked_hover_control: 'on', checked_locked_control: 'on', checked_locked_hover_control: 'on',
    controls: [{ off: rectangle(full, mint) }, { on: rectangle(full, gold) }]
  };
}

export const alphaCases = [
  ['base', 'Normal', {}],
  ['zero', 'Alpha 0', { alpha: 0 }],
  ['pass', 'Pass alpha', { alpha: 0, propagate_alpha: true }],
  ['visible', 'Visible', { bindings: [view('ap_master', '#visible')] }],
  ['bound', 'Bind alpha', { bindings: [view('ap_master', '#alpha', '(#toggle_state * 1)')] }],
  ['sibling', 'Sibling', { bindings: [view('ap_master', '#visible')] }],
  ['camel', 'Camel case', { alpha: 0, bindings: [view('ap_master', '#propagateAlpha')] }],
  ['snake', 'Underscore', { alpha: 0, bindings: [view('ap_master', '#propagate_alpha')] }]
];

export function alphaChest() {
  const controls = [
    { ap_background: rectangle(full, [0.03, 0.06, 0.11]) },
    at('ap_title', 10, 10, label('IMAGE   /   CHILD INPUT', 144)),
    at('ap_title_switch', 222, 10, label('Switch', 48)),
    at('ap_master', 268, 6, toggle('master'))
  ];
  for (const [n, [id, text, props]] of alphaCases.entries()) {
    const x = 10 + n % 4 * 78, y = 45 + Math.floor(n / 4) * 67;
    controls.push(at('ap_tag_' + id, x, y - 13, label(text)));
    controls.push(at('ap_tile_' + id, x, y, rectangle([66, 36], [0.09, 0.16, 0.26], 2)));
    const button = { ['ap_key_' + id]: toggle(id) };
    const outer = { ...rectangle([58, 28], blue, 3), ...props };
    if (id === 'sibling') controls.push(at('ap_outer_' + id, x + 4, y + 4, outer), at('ap_key_' + id, x + 13, y + 9, toggle(id)));
    else controls.push(at('ap_outer_' + id, x + 4, y + 4, { ...outer, controls: [button] }));
    controls.push(at('ap_read_' + id, x, y + 39, {
      ...rectangle([66, 3], gold, 7), bindings: [view('ap_key_' + id, '#visible')]
    }));
  }
  const board = { type: 'panel', layer: 91, size: [320, 178], controls };
  return { namespace: 'chest', small_chest_panel: { modifications: [{
    array_name: 'controls', operation: 'insert_back', value: [{ ap_board: board }]
  }] } };
}
