const text = '#form_button_text';
const path = '#form_button_texture';
const title = 'quarry_icons';
const checks = 'quarry_checks';
const collection = (binding_name, binding_name_override = binding_name) => ({
  binding_type: 'collection', binding_collection_name: 'form_buttons',
  binding_name, binding_name_override, binding_condition: 'always',
});
const view = (source_property_name, target_property_name) => ({
  binding_type: 'view', source_property_name, target_property_name, binding_condition: 'always',
});
const left = (x, y = 0) => ({ anchor_from: 'left_middle', anchor_to: 'left_middle', offset: [x, y] });
const picture = (name, size) => ({
  type: 'image', texture: 'textures/ui/quarry/' + name, size, keep_ratio: false,
});
const label = (value, x, width, y = 0, color = [0.89, 0.94, 1]) => ({
  type: 'label', localize: false, text: value, color, font_scale_factor: 0.8,
  layer: 4, ...left(x, y), size: [width, 'default'],
});

// One literal per known item. Only the matching control becomes visible in each cell.
export function namedControl(id) {
  if (!/^[a-z0-9_]+:[a-z0-9_.-]+$/.test(id)) throw Error('Use an item ID');
  return {
    type: 'custom', renderer: 'inventory_item_renderer', size: [16, 16],
    property_bag: { '#item_name': id, '#item_id_aux': 0 },
    bindings: [collection(text), view("(#form_button_text = '" + id + "')", '#visible')],
  };
}

function layout(rows, control) {
  const known = rows.filter(r => r.id !== 'quarry:missing');
  const model = known.map(({ id }, i) => {
    const item = namedControl(id);
    if (control) delete item.property_bag['#item_id_aux'];
    return { ['fixed_' + i]: { ...item, ...left(209), layer: 4 } };
  });
  const late = {
    type: 'custom', renderer: 'inventory_item_renderer', size: [16, 16], layer: 4, ...left(263),
    property_bag: { '#item_name': control ? 'minecraft:apple' : '', '#item_id_aux': 0 },
    bindings: [collection(text, '#item_name')],
  };
  const row = {
    type: 'panel', size: [292, 20],
    controls: [
      { 'button@common.button': {
        size: [292, 19], '$pressed_button_name': 'button.form_button_click', '$focus_enabled': false,
        bindings: [{ binding_type: 'collection_details', binding_collection_name: 'form_buttons', binding_condition: 'always' }],
        controls: ['default', 'hover', 'pressed'].map(name => ({ [name]: picture(name, [292, 19]) })),
      } },
      { flat: {
        type: 'image', size: [16, 16], layer: 4, ...left(155), bindings: [collection(path, '#texture')],
      } },
      ...model, { late },
      { id: { ...label('#item_name', 7, 124), bindings: control
        ? [{ ...view('#item_name', '#item_name'), source_control_name: 'late', resolve_sibling_scope: true }]
        : [collection(text, '#item_name')] } },
    ],
  };
  const header = [0.45, 0.94, 0.84];
  const h = 20 * rows.length;
  return {
    row,
    menu: {
      ...picture('base', [304, h + 28]), layer: 45,
      controls: [
        { name: label(control ? 'READBACK' : 'ITEM ID', 13, 100, -h / 2 - 2, header) },
        { flat: label(control ? 'ALT' : 'PATH', 158, 35, -h / 2 - 2, header) },
        { preview: label(control ? 'NO AUX' : 'FIXED', 211, 38, -h / 2 - 2, header) },
        { late: label(control ? 'SEED' : 'BOUND', 263, 40, -h / 2 - 2, header) },
        { icons: {
          type: 'grid', size: [292, h], offset: [0, 8], grid_dimensions: [1, rows.length],
          grid_item_template: control ? 'quarry.checkrow' : 'quarry.row', collection_name: 'form_buttons', layer: 1,
        } },
      ],
    },
  };
}

export function board(rows) {
  const controls = layout(rows, true);
  return {
    namespace: 'quarry', ...layout(rows, false), checkrow: controls.row, checks: controls.menu,
    router: {
      type: 'collection_panel', size: ['100%', '100%'],
      factory: { name: 'quarry_menu', control_ids: { icons: '@quarry.menu', checks: '@quarry.checks' } },
      property_bag: { ['#menu_' + title]: ['icons'], ['#menu_' + checks]: ['checks'] },
      bindings: [{ binding_name: '#title_text' }, view("('#menu_' + #title_text)", '#collection_length')],
    },
  };
}

const hide = [{ binding_name: '#title_text', binding_condition: 'always' },
  view("(not ((#title_text = '" + title + "') or (#title_text = '" + checks + "')))", '#visible')];
const append = (array_name, value) => ({ modifications: [{ operation: 'insert_back', array_name, value }] });
export const serverForm = {
  namespace: 'server_form',
  main_screen_content: { size: ['100%', '100%'], ...append('controls', [{ 'quarry_router@quarry.router': {} }]) },
  long_form: append('bindings', hide),
  'long_form_scrolling_content/wrapping_panel': { visible: false, bindings: hide },
  long_form_dynamic_buttons_panel: { bindings: [
    { binding_name: '#form_button_contents', binding_name_override: '#collection_length', binding_condition: 'visible' },
  ] },
};
