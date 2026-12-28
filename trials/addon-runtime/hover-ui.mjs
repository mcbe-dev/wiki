export function hoverScreen() {
  const read = { binding_type: 'collection', binding_collection_name: 'container_items',
    binding_name: '#hover_text', binding_condition: 'always' };
  const aux = { ...read, binding_name: '#item_id_aux' };
  const label = { type: 'label', size: [106, 11], layer: 4, localize: false, shadow: true, text: '#text' };
  const rows = [0, 1, 2, 3, 8].map(i => {
    const name = 'aw_memory_' + i;
    return { ['aw_slot_' + i]: {
      type: 'stack_panel', size: [106, 46], collection_name: 'container_items', controls: [
        { ['aw_raw_' + i]: { ...label, collection_index: i, bindings: [read, {
          binding_type: 'view', source_property_name: "('raw" + i + " ' + (#hover_text - '§o' - '§f' - '§r'))", target_property_name: '#text'
        }] } },
        { [name]: { type: 'panel', size: [0, 0], collection_index: i, property_bag: { '#saved': '' },
          bindings: [read, { ...read, binding_name_override: '#saved', binding_condition: 'visibility_changed' },
            { binding_type: 'view', source_property_name: "(not ((#hover_text = '') or (#hover_text = #saved)))",
              target_property_name: '#visible' }] } },
        { ['aw_copy_' + i]: { ...label, color: [1, 1, 0], bindings: [{ binding_type: 'view',
          source_control_name: name, source_property_name: "('old" + i + " ' + (#saved - '§o' - '§f' - '§r'))", target_property_name: '#text'
        }] } },
        { ['aw_id_' + i]: { ...label, collection_index: i, bindings: [aux, { binding_type: 'view',
          source_property_name: "('aux ' + #item_id_aux)", target_property_name: '#text' }] } },
        { ['aw_safe_' + i]: { ...label, collection_index: i, color: [0.3, 1, 0.5], bindings: [
          aux, { binding_type: 'view', source_property_name: '(not (#item_id_aux = -1))', target_property_name: '#visible' },
          { binding_type: 'view', source_control_name: name,
            source_property_name: "('show" + i + " ' + (#saved - '§o' - '§f' - '§r'))", target_property_name: '#text' }
        ] } }
      ]
    } };
  });
  return { namespace: 'chest', small_chest_panel: { modifications: [{
    array_name: 'controls', operation: 'insert_back', value: [{
      aw_hover: { type: 'stack_panel', layer: 5, size: [106, 230], offset: [-158, 0], controls: rows }
    }]
  }] } };
}
