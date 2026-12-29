const width = 112, height = 144, full = ['100%', '100%'];
const frame = { type: 'image', texture: 'textures/ui/White', size: [116, 148], color: [0.92, 0.71, 0.45] };
const image = (id, layer, offset) => ({
  ['pp_' + id]: { type: 'image', texture: 'textures/aw/valley_' + id, size: [144, 176], layer, offset }
});

function view(c, r) {
  const dx = 3 - c, dy = 4 - r;
  return {
    type: 'panel', size: [width, height], offset: [dx * 16, dy * 16], layer: 2,
    controls: [image('sky', 1, [0, 0]), image('far', 2, [dx, dy]), image('near', 3, [4 * dx, 3 * dy])]
  };
}

export function valleyChest(trace = false, borderLayer = trace ? 40 : 2, guard = !trace) {
  const clicks = guard ? {
    button_mappings: ['button.menu_select', 'button.menu_secondary_select'].map(id => ({
      from_button_id: id, to_button_id: id, mapping_type: 'pressed', consume_event: true
    }))
  } : {};
  const controls = [{ pp_default: { ...view(3, 4), layer: 1 } }];
  for (let r = 0; r < 9; r++) for (let c = 0; c < 7; c++) {
    const name = 'pp_view_' + c + '_' + r;
    controls.push({
      ['pp_key_' + c + '_' + r]: {
        type: 'button', size: [16, 16], offset: [(c - 3) * 16, (r - 4) * 16], layer: 6,
        ...clicks,
        focus_enabled: false, default_control: 'idle', hover_control: name, pressed_control: name,
        controls: [{ idle: { type: 'panel', size: full } }, { [name]: view(c, r) }]
      }
    });
  }
  const value = [
    ...(guard ? [{ pp_shield: { type: 'input_panel', size: frame.size, offset: [-155, 0], layer: borderLayer,
      focus_enabled: false, ...clicks } }] : []),
    { pp_border: { ...frame, offset: [-155, 0], layer: borderLayer } },
    { pp_window: { type: 'panel', size: [width, height], offset: [-155, 0], layer: borderLayer + 1, clips_children: true, controls } }
  ];
  if (trace) {
    const dot = { ...frame, size: [6, 6], color: [0.15, 1, 0.75] };
    value.push(
      { pp_direct: { type: 'input_panel', size: [6, 6], always_handle_pointer: true, follows_cursor: true,
        layer: 1, controls: [{ pp_marker: dot }] } },
      { pp_still: { ...dot, follows_cursor: true, layer: 2, offset: [115, -18] } },
      { pp_copy: { ...dot, offset: [115, 18], layer: 2, bindings: [{ binding_type: 'view',
        source_control_name: 'pp_view_3_4', source_property_name: '#visible', target_property_name: '#visible' }] } }
    );
  }
  return { namespace: 'chest', small_chest_panel: { modifications: [{
    array_name: 'controls', operation: 'insert_back', value
  }] } };
}

// Compare reads from a moving input panel with global reads and a known local pair.
export function positionProbe() {
  const source = { type: 'input_panel', size: [6, 6], always_handle_pointer: true, follows_cursor: true,
    layer: 1, property_bag: { '#known_x': 80, '#known_y': 48 },
    controls: [{ pp_marker: { ...frame, size: full, color: [1, 0.6, 0.05] } }] };
  const value = [{ pp_direct: source }];
  const probes = [
    ['panel', 'on_screen_position'], ['global', 'on_screen_position'],
    ['cursor', 'cursor'], ['mouse', 'mouse'], ['control', 'known']
  ];
  for (const [n, [id, key]] of probes.entries()) {
    const bindings = [];
    for (const axis of ['x', 'y']) {
      const prop = '#' + key + '_' + axis;
      const local = ['control', 'panel'].includes(id);
      if (!local) bindings.push({ binding_name: prop, binding_condition: 'always' });
      bindings.push({
        binding_type: 'view', binding_condition: 'always', ...(local ? { source_control_name: 'pp_direct' } : {}),
        source_property_name: '(' + prop + ' * .001953125)', target_property_name: '#anchored_offset_value_' + axis
      });
    }
    value.push({
      ['pp_base_' + id]: {
        type: 'panel', size: [128, 128], offset: [161, 0], layer: 11 + n,
        controls: [
          { ['pp_dot_' + id]: { ...frame, size: [4 + n, 4 + n], anchor_from: 'top_left', anchor_to: 'top_left',
            use_anchored_offset: true, bindings } }
        ]
      }
    });
  }
  return { namespace: 'chest', small_chest_panel: { modifications: [{
    array_name: 'controls', operation: 'insert_back', value
  }] } };
}
