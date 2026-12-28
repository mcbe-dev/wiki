// Codes belong to one ordered, versioned schema. They are not runtime block IDs.
export function makePalette(schema) {
  let count = 0;
  const entries = new Map();
  for (const [type, states] of schema) {
    if (typeof type !== 'string' || !type || entries.has(type)) throw Error('Invalid block type');
    const fields = new Map();
    let size = 1;
    for (const [name, values] of states) {
      if (typeof name !== 'string' || !name || fields.has(name)) throw Error('Invalid state name');
      if (!Array.isArray(values)) throw Error('Expected a value list for ' + name);
      // BlockStateType.validValues can lack Symbol.iterator on both Windows runtimes.
      const list = Array.from(values);
      if (!list.length || new Set(list).size !== list.length ||
          !list.every(v => typeof v === 'string' || typeof v === 'boolean' || Number.isSafeInteger(v))) {
        throw Error('Invalid values for ' + name);
      }
      fields.set(name, list);
      size *= list.length;
    }
    if (!Number.isSafeInteger(count + size)) throw Error('Palette exceeds the safe integer range');
    entries.set(type, { offset: count, fields: [...fields], size });
    count += size;
  }
  function encode(type, states) {
    const entry = entries.get(type);
    if (!entry || !states || typeof states !== 'object' || Array.isArray(states) ||
        Object.keys(states).length !== entry.fields.length) throw Error('Unexpected type or state count');
    let code = 0;
    for (const [name, values] of entry.fields) {
      const index = Object.prototype.hasOwnProperty.call(states, name) ? values.indexOf(states[name]) : -1;
      if (index < 0) throw Error('Missing or unknown value for ' + name);
      code = code * values.length + index;
    }
    return entry.offset + code;
  }
  function decode(code) {
    if (!Number.isSafeInteger(code) || code < 0 || code >= count) throw Error('Invalid palette code');
    for (const [type, { offset, fields, size }] of entries) {
      if (code >= offset + size) continue;
      let local = code - offset;
      const states = {};
      for (let i = fields.length - 1; i >= 0; i--) {
        const [name, values] = fields[i];
        const digit = local % values.length;
        Object.defineProperty(states, name, { enumerable: true, value: values[digit] });
        local = (local - digit) / values.length;
      }
      return { type, states };
    }
    throw Error('Missing palette entry');
  }
  return { count, encode, decode };
}

export function schemaFor(version) {
  const old = [
    ['aw:side', ['n', 'e', 's', 'w']],
    ['aw:level', [0, 4, 7]],
    ['aw:armed', [false, true]]
  ];
  const reordered = [
    ['aw:armed', [false, true]],
    ['aw:level', version === 2 ? [7, 0, 4] : version === 3 ? [7, 0] : [0, 7]],
    ['aw:side', ['w', 's', 'e', 'n']]
  ];
  if (![1, 2, 3, 4].includes(version)) throw Error('Unknown schema version');
  return [
    ['minecraft:stone', [['stone_type', ['stone']]]],
    ['minecraft:oak_log', [['old_log_type', ['oak']], ['pillar_axis', ['x', 'y', 'z']]]],
    ['minecraft:acacia_button', [['button_pressed_bit', [false, true]], ['facing_direction', [0, 1, 2, 3, 4, 5]]]],
    ['minecraft:yellow_candle', [['candles', [0, 1, 2, 3]], ['lit', [false, true]]]],
    ['aw:dial', version === 1 ? old : reordered]
  ];
}

export function translate(saved, version, resolve) {
  if (!Array.isArray(saved?.codes)) throw Error('Expected a codes array');
  const source = makePalette(schemaFor(saved.version));
  const target = makePalette(schemaFor(version));
  const codes = Array.from(saved.codes, (code, i) => {
    try {
      const entry = source.decode(code);
      const next = target.encode(entry.type, entry.states);
      const p = resolve(entry.type, entry.states);
      if (target.encode(p.type.id, p.getAllStates()) !== next) throw Error('Engine changed this entry');
      return next;
    } catch (error) {
      throw Error('Entry ' + i + ': ' + error.message);
    }
  });
  return { version, codes };
}
