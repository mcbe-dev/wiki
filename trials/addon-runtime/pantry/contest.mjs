// A/B swap priorities. C swaps B's results. D keeps just the second contender.
export function contest(files, read, mode) {
  const groups = [
    ['grid', 'feather', 'ss'], ['loose', 'bowl', 'll'],
    ['mix', 'coal', 'sl'], ['reverse', 'iron_ingot', 'ls'],
    ['tie_grid', 'cocoa_beans', 'ss'], ['tie_loose', 'wheat', 'll'],
    ['single_grid', 'stick', 's'], ['single_loose', 'sugar', 'l'],
  ];
  for (const [key, material, kinds] of groups) {
    const X = { item: 'minecraft:paper' }, Y = { item: 'minecraft:' + material };
    for (const [i, kind] of [...kinds].entries()) {
      if (mode === 'd' && kinds.length > 1 && i === 0) continue;
      const cookie = mode === 'c' && kinds.length > 1 ? i === 1 : i === 0;
      const shaped = kind === 's';
      const id = key + '_' + i;
      const priority = key.startsWith('tie') || kinds.length === 1 ? 0 : ((mode === 'a') === (i === 0) ? 1 : 9);
      const base = {
        description: { identifier: 'pantry:' + id }, tags: ['crafting_table'],
        unlock: { context: 'AlwaysUnlocked' }, priority,
        result: cookie ? { item: 'minecraft:cookie', count: 2 } : { item: 'minecraft:apple', count: 3 },
      };
      const type = 'minecraft:recipe_' + (shaped ? 'shaped' : 'shapeless');
      const recipe = shaped ? { ...base, pattern: ['XY'], key: { X, Y } } : { ...base, ingredients: [X, Y] };
      files['recipes/' + id + '.json'] = JSON.stringify({ format_version: '1.20.10', [type]: recipe });
    }
  }
  if (mode === 'd') {
    for (const [pattern, item, count] of [['XY', 'cookie', 2], ['YX', 'apple', 3]]) {
      files['recipes/' + item + '.json'] = JSON.stringify({
        format_version: '1.20.10',
        'minecraft:recipe_shaped': {
          description: { identifier: 'pantry:split_' + item }, tags: ['crafting_table'],
          unlock: { context: 'AlwaysUnlocked' }, assume_symmetry: false, pattern: [pattern],
          key: { X: { item: 'minecraft:paper' }, Y: { item: 'minecraft:flint' } },
          result: { item: 'minecraft:' + item, count },
        },
      });
    }
  }
  files['scripts/lab.js'] = read('contest.js')
    .replace('/*fixtures*/[]', JSON.stringify(groups)).replace("'mode'", JSON.stringify(mode));
  files['scripts/sample.js'] = read('sample.js');
}
