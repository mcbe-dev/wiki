// Deliberately separate file name, identifier and registration order.
export const items = {
  A: [['probe', 'amber', 'diamond']],
  B: [['a_first', 'zinc', 'emerald'], ['m_middle', 'jade', 'gold_ingot'], ['z_last', 'blue', 'iron_ingot']]
};

// The second pack supplies an emerald texture in all four file/identifier combinations.
export const overlaps = {
  C: [['different', 'mint', 'emerald']],
  D: [['different', 'amber', 'emerald']],
  E: [['probe', 'mint', 'emerald']],
  F: [['probe', 'amber', 'emerald']]
};

// Baseline ItemRegistry on Windows 1.26.71.1. No current entries for 256 or 257.
export const legacyIds = [
  [1, 'stone'], [256, null], [257, null], [258, 'golden_apple'], [259, 'enchanted_golden_apple'],
  [260, 'mushroom_stew'], [264, 'cod'], [306, 'diamond'], [318, 'diamond_sword'], [359, 'flint'],
  [430, 'potion'], [511, 'snow_golem_spawn_egg'], [512, 'ender_dragon_spawn_egg'], [513, 'wither_spawn_egg'],
  [566, 'acacia_door'], [600, 'guster_banner_pattern'], [700, 'wild_armor_trim_smithing_template'],
  [853, 'end_crystal'], [854, 'ice_ball'], [887, 'apple']
];

export function itemBoard(roles, legacy = false, readback = false) {
  const stable = [
    'spawn_egg', 'end_crystal', 'ice_ball', 'ice_crystal', 'icicle', 'red_shrub', 'shelf_mushroom',
    'copper_spear', 'diamond_spear', 'golden_spear', 'iron_spear', 'netherite_spear', 'trial_key',
    'wind_charge', 'apple', 'glow_berries'
  ];
  const numbers = legacy ? legacyIds.map(([id]) => id) : [852, 853, 854, 855, 856, 857, 858, 859, 860, 861, 862, 863, 885, 886, 887, 888, 889, 890, 891, 892];
  const names = (legacy ? legacyIds.map(([, id]) => id) : stable).map(s => s && 'minecraft:' + s);
  for (const role of ['A', 'B']) {
    if (roles.includes(role)) names.push(...items[role].map(([, id]) => 'aw:' + id));
  }
  if (roles.includes('C') || roles.includes('E')) names.push('aw:mint');
  const controls = [{ background: {
    type: 'image', size: ['100%', '100%'], texture: 'textures/ui/Black', alpha: 0.95
  } }];
  function put(name, x, y, obj) {
    controls.push({ [name]: { ...obj, anchor_from: 'top_left', anchor_to: 'top_left', offset: [x, y] } });
  }
  const label = (text, color, width = 40) => ({
    type: 'label', text, color, localize: false, size: [width, 10], font_scale_factor: 0.85, layer: 4
  });
  const muted = [0.78, 0.83, 0.92];
  const mint = [0.5, 0.95, 0.82];
  const orange = [1, 0.77, 0.42];
  put('title', 7, 6, label('AW  /  ' + (readback ? 'R' : legacy ? 'L' : roles || '0') + '    Bound ID    Literal number    Fixed name', [1, 1, 1], 301));
  for (const row of [0, 1]) {
    const y = 22 + row * 82;
    put('index_' + row, 6, y, label('ID', muted));
    put('bind_' + row, 6, y + 15, label('Bound', mint));
    put('literal_' + row, 6, y + 36, label('Literal', orange));
    put('name_' + row, 6, y + 57, label('Name', muted));
  }
  const icon = { type: 'custom', renderer: 'inventory_item_renderer', size: [16, 16], layer: 4 };
  for (const [i, id] of numbers.entries()) {
    const x = 52 + (i % 10) * 26;
    const y = 22 + Math.floor(i / 10) * 82;
    put('index_id_' + id, x - 3, y, label(String(id), muted, 23));
    put('bound_id_' + id, x, y + 11, {
      ...icon,
      property_bag: { '#runtime': id, '#item_id_aux': 0 },
      bindings: [{ binding_type: 'view', binding_condition: 'always',
        source_property_name: '(#runtime * 65536)', target_property_name: '#item_id_aux' }]
    });
    put('literal_id_' + id, x, y + 32, { ...icon, property_bag: { '#item_id_aux': id * 65536 } });
    // The first board probes a sibling. The second puts the same literal on the label itself.
    if (legacy) put('resolved_id_' + id, x - 3, y + 49, {
      ...label('#text', orange, 24), font_scale_factor: 0.68,
      ...(readback ? { property_bag: { '#item_id_aux': id * 65536 } } : {}),
      bindings: [{ binding_type: 'view', ...(readback ? {} : { source_control_name: 'literal_id_' + id }),
        source_property_name: readback ? "('n' + (#item_id_aux / 65536))" : "('' + (#item_id_aux / 65536))",
        target_property_name: '#text' }]
    });
    if (names[i]) put('name_id_' + id, x, y + (legacy ? 58 : 53), {
      ...icon, property_bag: { '#item_name': names[i], '#item_id_aux': 0 }
    });
  }
  return { namespace: 'aw_items', board: { type: 'panel', size: [316, 182], layer: 80, controls } };
}
export const itemHud = {
  namespace: 'hud',
  root_panel: { modifications: [
    { array_name: 'controls', operation: 'insert_front', value: [{ 'aw_board@aw_items.board': {} }] }
  ] }
};
