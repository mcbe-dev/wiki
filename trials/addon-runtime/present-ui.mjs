const gifts = [[1, 'Small Present'], [3, 'Big Present']];
const dimensions = n => n === 27 ? [9, 3] : [n, 1];
const geometry = n => ({ '$slots': n, '$box': dimensions(n).map(v => 18 * v), '$cells': dimensions(n) });

// The side labels are probes. A visible label records a true screen variable.
function diagnostics(sizes) {
  const lines = [];
  function line(key, y, text, visible) {
    lines.push({ ['gift_probe_' + key]: { type: 'label', size: [92, 14], color: [1, 1, 1], shadow: true,
      localize: false, text, visible, offset: [-158, y], layer: 18 } });
  }
  for (const n of sizes) line('size_' + n, -22, 'size ' + n, '($container_size = ' + n + ')');
  for (let n = 1; n <= 6; n++) line('rows_' + n, -5, 'rows ' + n, '$container_rows_' + n);
  for (const [n, title] of gifts) line('title_' + n, 12, title, "($container_title = '" + title + "')");
  return { modifications: [{ array_name: 'controls', operation: 'insert_back', value: lines }] };
}

function gridFor(when) {
  return {
    ...geometry(27),
    variables: gifts.map(([n, label]) => ({ requires: when(n, label), ...geometry(n) })),
    maximum_grid_items: '$slots', size: '$box', grid_dimensions: '$cells'
  };
}

export function presentUi(name, sizes) {
  if (name === 'giftdual') return {
    ...presentUi('giftmatch', sizes),
    small_chest_screen: { '$gift_size': '$container_size', '$gift_title': '$container_title' }
  };
  const bySize = n => '($container_size = ' + n + ')';
  if (name === 'giftfit') return { namespace: 'chest', small_chest_grid: gridFor(bySize) };
  if (name === 'giftmatch') return {
    namespace: 'chest',
    small_chest_panel: { '$gift_name': '$container_title' },
    small_chest_grid: gridFor((n, label) => '(' + bySize(n) + " and ($gift_name = '" + label + "'))")
  };
  const parent = diagnostics(sizes);
  const title = name === 'giftvars' ? '$container_title' : '$gift_name';
  if (name !== 'giftvars') {
    parent.$gift_name = '$container_title';
    for (const [n, text] of gifts) parent.modifications[0].value.push({
      ['gift_probe_copy_' + n]: { type: 'label', size: [92, 14], text, localize: false, layer: 18,
        offset: [-158, 29], visible: "($gift_name = '" + text + "')" }
    });
  }
  const grid = gridFor((n, label) => "(not ((" + title + " - '" + label + "') = " + title + "))");
  return { namespace: 'chest', small_chest_grid: grid, small_chest_panel: parent };
}

export function pocketPresent() {
  return {
    namespace: 'pocket_containers',
    small_chest_panel: {
      variables: gifts.map(([n, label]) => ({
        requires: "(($gift_size = " + n + ") and ($gift_title = '" + label + "'))",
        '$container_size': n
      }))
    }
  };
}
