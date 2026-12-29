// Apply the custom cell template only to the selected small chest.
const selected = "(($container_size = 27) and ($fold_title = 'Store Room'))";
function face(text, color) {
  return {
    type: 'image', size: ['100%', '100%'], texture: 'textures/ui/White', color,
    controls: [{ caption: {
      type: 'label', size: ['100%', 10], text, localize: false,
      text_alignment: 'center', color: [1, 1, 1], layer: 1
    } }]
  };
}

function makeSwitch(initial) {
  return {
    type: 'toggle', size: [62, 14], anchor_from: 'top_right', anchor_to: 'top_right', offset: [-23, -9],
    layer: 12, toggle_name: 'fold_inventory', toggle_default_state: initial, focus_enabled: true,
    toggle_on_button: 'toggle.toggle_on', toggle_off_button: 'toggle.toggle_off',
    button_mappings: [
      { from_button_id: 'button.menu_select', to_button_id: 'button.menu_select', mapping_type: 'pressed' },
      { from_button_id: 'button.menu_ok', to_button_id: 'button.menu_ok', mapping_type: 'focused' }
    ],
    unchecked_control: 'closed', unchecked_hover_control: 'closed_hover',
    checked_control: 'opened', checked_hover_control: 'opened_hover',
    unchecked_locked_control: 'closed', unchecked_locked_hover_control: 'closed_hover',
    checked_locked_control: 'opened', checked_locked_hover_control: 'opened_hover',
    controls: [
      { closed: face('+ 22', [0.08, 0.32, 0.28]) }, { closed_hover: face('+ 22', [0.1, 0.48, 0.41]) },
      { opened: face('- 22', [0.12, 0.25, 0.47]) }, { opened_hover: face('- 22', [0.2, 0.39, 0.64]) }
    ]
  };
}

function cellBindings() {
  return [
    { binding_type: 'collection_details', binding_collection_name: 'container_items' },
    { binding_type: 'view', source_control_name: 'fold_switch',
      source_property_name: '#toggle_state', target_property_name: '#fold_expanded' },
    { binding_type: 'view', source_property_name: '(#fold_expanded or (#collection_index > 21))',
      target_property_name: '#visible' }
  ];
}

export function foldedChest(mode) {
  const bindings = cellBindings();
  if (mode === 'giftmissing') bindings.shift();
  return {
    namespace: 'chest',
    ...(['giftboth', 'giftstore'].includes(mode) ? {
      small_chest_screen: { '$fold_size': '$container_size', '$fold_title': '$container_title' }
    } : {}),
    small_chest_panel: { '$fold_title': '$container_title' },
    small_chest_grid: {
      '$fold_template': 'chest.chest_grid_item',
      variables: [{ requires: selected, '$fold_template': 'chest.fold_cell' }],
      grid_item_template: '$fold_template'
    },
    'fold_cell@chest.chest_grid_item': { bindings },
    small_chest_panel_top_half: {
      modifications: [{ array_name: 'controls', operation: mode === 'giftfold' ? 'insert_back' : 'insert_front', value: [{
        fold_switch: { ...makeSwitch(mode === 'giftexpand'), ignored: '(not ' + selected + ')' }
      }] }]
    }
  };
}

export function foldedPocket() {
  const item = 'common.pocket_ui_container_item';
  const button = {
    ...makeSwitch(false), size: [62, 21], anchor_from: 'top_middle', anchor_to: 'top_middle',
    offset: [0, 2], ignored: '(not $fold_active)'
  };
  return {
    namespace: 'pocket_containers',
    small_chest_panel: { '$fold_active': selected.replace('$container_size', '$fold_size') },
    header_area: {
      '$fold_active|default': false,
      modifications: [{ array_name: 'controls', operation: 'insert_back', value: [{ fold_switch: button }] }]
    },
    inventory_grid: {
      '$fold_active|default': false, '$fold_template': item,
      variables: [{
        requires: "($fold_active and ($pane_collection = 'container_items'))",
        '$fold_template': 'pocket_containers.fold_cell'
      }],
      grid_item_template: '$fold_template'
    },
    'fold_cell@common.pocket_ui_container_item': { bindings: cellBindings() }
  };
}
