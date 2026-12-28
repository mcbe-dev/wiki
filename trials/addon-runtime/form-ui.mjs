const top = { anchor_from: 'top_left', anchor_to: 'top_left' };
const conditions = ['always', 'visible', 'always_when_visible'];
const colors = [[0.51, 0.94, 0.85], [1, 0.78, 0.44], [0.66, 0.8, 1]];
const aliases = ['A', 'V', 'W'];

function label(text, size, color, extra = {}) {
  return { type: 'label', localize: false, text, size, color, layer: 2, ...extra };
}

export function formDefinitions() {
  const defs = { namespace: 'aw_grid' };
  const controls = [
    { background: { type: 'image', texture: 'textures/ui/Black', alpha: 0.97, size: ['100%', '100%'] } },
    { title: label('AW  /  Global count and grid cells', [310, 11], [1, 1, 1], { ...top, offset: [10, 7] }) },
    { body: label('#text', [65, 11], [1, 1, 1], {
      ...top, offset: [242, 7], bindings: [{ binding_name: '#form_text', binding_name_override: '#text' }]
    }) }
  ];
  for (const [i, condition] of conditions.entries()) {
    const tag = aliases[i];
    const x = 8 + i * 106;
    const color = colors[i];
    const length = { binding_name: '#form_button_length', binding_condition: condition };
    controls.push({
      ['aw_count_' + tag]: label('#text', [102, 10], color, {
        ...top, offset: [x, 23],
        bindings: [length, { binding_type: 'view',
          source_property_name: "('" + tag + " = ' + #form_button_length)", target_property_name: '#text' }]
      })
    });
    controls.push({
      ['aw_grid_' + tag]: {
        type: 'grid', ...top, offset: [x, 37], size: [100, '100%c'], layer: 3,
        grid_rescaling_type: 'horizontal', grid_item_template: 'aw_grid.slot_' + tag,
        collection_name: 'form_buttons',
        bindings: [{ ...length, binding_name_override: '#maximum_grid_items' }]
      }
    });
    defs['slot_' + tag + '@common.button'] = {
      size: [20, 10], '$focus_enabled': false, '$pressed_button_name': 'button.form_button_click',
      bindings: [{ binding_type: 'collection_details', binding_collection_name: 'form_buttons',
        binding_condition: 'always' }],
      controls: [
        { ['aw_cell_' + tag]: label('#text', [19, 9], color, {
          bindings: [{ binding_type: 'collection', binding_collection_name: 'form_buttons',
            binding_name: '#form_button_text', binding_name_override: '#text', binding_condition: 'always' }]
        }) },
        { hover: { type: 'image', texture: 'textures/ui/White', size: [19, 9], alpha: 0.25 } }
      ]
    };
  }
  defs.window = { type: 'panel', size: [328, 232], controls, layer: 25 };
  defs.router = {
    type: 'collection_panel', size: ['100%', '100%'],
    factory: { name: 'aw_grid_probe', control_ids: { trial: '@aw_grid.window' } },
    property_bag: { '#AW grid': ['trial'] },
    bindings: [{ binding_name: '#title_text' },
      { binding_type: 'view', source_property_name: "('#' + #title_text)", target_property_name: '#collection_length' }]
  };
  return defs;
}
export const serverForm = {
  namespace: 'server_form',
  main_screen_content: { size: ['100%', '100%'], modifications: [
    { array_name: 'controls', operation: 'insert_back', value: [{ 'aw_router@aw_grid.router': {} }] }
  ] },
  long_form: { modifications: [{ array_name: 'bindings', operation: 'insert_back', value: [
    { binding_name: '#title_text', binding_condition: 'always' },
    { binding_type: 'view', source_property_name: "(not (#title_text = 'AW grid'))", target_property_name: '#visible' }
  ] }] }
};
