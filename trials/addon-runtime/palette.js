import { BlockPermutation, BlockStates, system, world } from '@minecraft/server';
import { makePalette, schemaFor, translate } from './codec.js';

const { revision } = /*CONFIG*/{};
const log = row => console.warn('[palette] ' + JSON.stringify({ revision, ...row }));
const key = 'aw:palette';
const reverse = obj => Object.fromEntries(Object.entries(obj).reverse());
const xyz = index => ({ x: index % 6 - 2, y: 64, z: 1 + Math.floor(index / 6) });
const same = (a, b) => a.type === b.type && Object.keys(a.states).length === Object.keys(b.states).length &&
  Object.keys(a.states).every(k => a.states[k] === b.states[k]);
const inspect = p => ({ type: p.type.id, states: p.getAllStates() });
const numbers = [2 ** 31, 2 ** 32 + 1, Number.MAX_SAFE_INTEGER];
const limits = () => numbers.map((n, i) => world.getDynamicProperty('aw:bound' + i));
const resolve = entry => BlockPermutation.resolve(entry.type, entry.states);
const resolveCheck = entry => {
  try {
    const actual = inspect(resolve(entry));
    return same(entry, actual) ? 'exact' : actual;
  } catch (err) {
    return err.name;
  }
};

function compare(schema, palette) {
  const rows = [];
  for (const [type, fields] of schema) {
    const base = inspect(BlockPermutation.resolve(type));
    log({ type, base: base.states, keys: Object.keys(base.states),
      values: Object.fromEntries(fields.map(([k]) => [k, BlockStates.get(k)?.validValues ?? null])) });
  }
  for (const [type, states] of [
    ['minecraft:stone', { stone_type: 'granite' }],
    ['minecraft:oak_log', { old_log_type: 'spruce', pillar_axis: 'x' }],
    ['minecraft:oak_log', { pillar_axis: 'z' }]
  ]) {
    log({ alias: type, input: states, result: resolveCheck({ type, states }) });
  }
  for (let code = 0; code < palette.count; code++) {
    const entry = palette.decode(code);
    const checked = resolveCheck(entry);
    if (checked !== 'exact') log({ codeError: code, entry, checked });
    const row = inspect(resolve(entry));
    const other = inspect(BlockPermutation.resolve(row.type, reverse(row.states)));
    if (!same(row, entry) || !same(other, row) || palette.encode(row.type, reverse(row.states)) !== code) {
      throw Error('Permutation did not round-trip at ' + code);
    }
    rows.push(row);
  }
  log({ checked: rows.length, distinct: new Set(rows.map(r => palette.encode(r.type, r.states))).size });
  const test = palette.decode(24);
  for (const [name, states] of Object.entries({
    partial: { 'aw:side': 's' },
    missingValue: { ...test.states, 'aw:level': 5 },
    wrongType: { ...test.states, 'aw:level': '7' },
    absentKey: { ...test.states, 'aw:no': 0 }
  })) {
    log({ probe: name, result: resolveCheck({ type: test.type, states }) });
  }
  return rows;
}

function save(dim, rows, palette) {
  if (revision !== 1 || world.getDynamicProperty(key) !== undefined) throw Error('Need a fresh v1 world');
  const codes = rows.map(row => palette.encode(row.type, row.states));
  const placed = codes.filter(n => n < 4 || n >= 24);
  if (!placed.every(code => dim.getBlock(xyz(code))?.isAir)) throw Error('Occupied area');
  for (const n of placed) dim.getBlock(xyz(n)).setPermutation(resolve(rows[n]));
  const plain = JSON.stringify({ version: revision, rows });
  const packed = JSON.stringify({ version: revision, codes });
  const size = () => world.getDynamicPropertyTotalByteCount();
  const base = size();
  world.setDynamicProperty(key, plain);
  const raw = size() - base;
  world.setDynamicProperty(key, packed);
  const compact = size() - base;
  numbers.forEach((n, i) => world.setDynamicProperty('aw:bound' + i, n));
  log({ stored: placed.length, lengths: [plain.length, packed.length], delta: [raw, compact], limits: limits() });
}

function read(dim, current) {
  const saved = world.getDynamicProperty(key);
  if (typeof saved !== 'string') throw Error('Missing v1 data');
  const { version, codes } = JSON.parse(saved);
  const old = makePalette(schemaFor(version));
  log({ version, length: codes.length, limits: limits() });
  for (const [index, code] of codes.entries()) {
    const original = old.decode(code);
    const direct = code < current.count ? same(current.decode(code), original) : null;
    let translated = null;
    try { translated = current.encode(original.type, original.states); } catch {}
    const block = index < 4 || index >= 24 ? inspect(dim.getBlock(xyz(index)).permutation) : undefined;
    const live = block && (same(block, original) ? 'exact' : block);
    log({ code, direct, translated, resolved: resolveCheck(original), live });
  }
}

// The vanilla key union omits pack-defined states. The last three probes also supply invalid input on purpose.
const tryState = (p, key, value) => p.withState(key, value);

function valueProbe(name) {
  const a = BlockStates.get(name)?.validValues;
  if (!a) {
    log({ list: name, missing: true });
    return;
  }
  const tests = {};
  for (const [key, fn] of Object.entries({
    length: () => a.length,
    array: () => Array.isArray(a),
    iterator: () => typeof a[Symbol.iterator],
    copy: () => [...a].length,
    distinct: () => new Set(a).size,
    from: () => Array.from(a).length,
    equal: () => JSON.stringify(Array.from(a)) === JSON.stringify(a),
    forOf: () => {
      let n = 0;
      for (const entry of a) if (entry !== undefined) n++;
      return n;
    },
    slice: () => a.slice().length,
    json: () => JSON.parse(JSON.stringify(a)).length,
    index: () => Array.from({ length: a.length }, (_, i) => a[i])
  })) {
    try { tests[key] = fn(); } catch (error) { tests[key] = String(error); }
  }
  log({ list: name, ...tests });
}

function* variants() {
  for (const k of ['stone_type', 'old_log_type', 'sand_type', 'pillar_axis', 'aw:side', 'aw:level', 'aw:armed']) valueProbe(k);
  for (const name of ['stone', 'granite', 'sand', 'red_sand', 'oak_log', 'spruce_log', 'yellow_candle',
    'acacia_button', 'chest', 'oak_stairs', 'wooden_door', 'brown_mushroom_block', 'water', 'cauldron', 'aw:dial']) {
    const type = name.includes(':') ? name : 'minecraft:' + name;
    try {
      const start = BlockPermutation.resolve(type);
      const fields = Object.keys(start.getAllStates()).map(k => [k, BlockStates.get(k)?.validValues ?? []]);
      const palette = makePalette([[type, fields]]);
      if (palette.count > 4096) throw Error('Outside the sample budget');
      const types = {};
      let exact = 0, chained = 0, invalid = 0, withErrors = 0;
      for (let i = 0; i < palette.count; i++) {
        const entry = palette.decode(i);
        try {
          const row = inspect(resolve(entry));
          types[row.type] = (types[row.type] ?? 0) + 1;
          if (same(entry, row)) exact++;
        } catch { invalid++; }
        try {
          let p = start;
          for (const [key] of fields) p = tryState(p, key, entry.states[key]);
          if (same(entry, inspect(p))) chained++;
        } catch { withErrors++; }
        if (i % 16 === 15) yield;
      }
      log({ scan: type, fields: fields.map(([key, values]) => [key, values.length]),
        product: palette.count, types, exact, invalid, chained, withErrors });
    } catch (error) {
      log({ scan: type, skipped: String(error), where: error.stack?.split('\n').slice(0, 2) });
    }
    yield;
  }
  for (const [k, v] of [['aw:level', 5], ['aw:level', '7'], ['aw:no', 0]]) {
    try {
      const p = tryState(BlockPermutation.resolve('aw:dial'), k, v);
      log({ withState: k, input: v, result: inspect(p) });
    } catch (error) {
      log({ withState: k, input: v, result: error.name });
    }
  }
  log({ done: 'variants' });
  busy = false;
}

function* directions() {
  const card = 'minecraft:cardinal_direction';
  for (const [type, old] of [['minecraft:chest', 'facing_direction'], ['minecraft:wooden_door', 'direction']]) {
    const p = BlockPermutation.resolve(type);
    const state = p.getAllStates();
    const values = key => Array.from(BlockStates.get(key).validValues);
    const pair = q => [q.getState(old), q.getState(card)];
    const base = Object.fromEntries(Object.entries(state).filter(([key]) => ![old, card].includes(key)));
    log({ direction: type, old, base, initial: pair(p) });
    for (const n of values(old)) {
      for (const facing of values(card)) {
        const a = { ...base, [old]: n };
        const b = { ...base, [card]: facing };
        const one = tryState(p, old, n), two = tryState(p, card, facing);
        log({ direction: type, n, facing,
          onlyOld: pair(BlockPermutation.resolve(type, a)), onlyNew: pair(BlockPermutation.resolve(type, b)),
          oldFirst: pair(BlockPermutation.resolve(type, { ...a, [card]: facing })),
          newFirst: pair(BlockPermutation.resolve(type, { ...b, [old]: n })),
          writeOld: pair(one), writeNew: pair(two),
          endNew: pair(tryState(one, card, facing)), endOld: pair(tryState(two, old, n)) });
      }
      yield;
    }
  }
  log({ done: 'directions' });
  busy = false;
}

function migrate() {
  const raw = world.getDynamicProperty(key);
  if (typeof raw !== 'string') throw Error('Missing source data');
  let next;
  try {
    next = translate(JSON.parse(raw), revision, (type, states) => BlockPermutation.resolve(type, states));
  } catch (error) {
    log({ blocked: String(error), unchanged: raw === world.getDynamicProperty(key) });
    return;
  }
  world.setDynamicProperty(key, JSON.stringify(next));
  log({ migrated: next.version, size: next.codes.length });
}

function verify() {
  const raw = world.getDynamicProperty(key);
  if (typeof raw !== 'string') throw Error('Missing source data');
  const { version, codes } = JSON.parse(raw);
  const decoder = makePalette(schemaFor(version)), original = makePalette(schemaFor(1));
  let matched = 0;
  for (let i = 0; i < codes.length; i++) if (same(decoder.decode(codes[i]), original.decode(i))) matched++;
  log({ storedVersion: version, codes, matched, limits: limits() });
}

let busy = false;
system.afterEvents.scriptEventReceive.subscribe(e => {
  if (busy || e.id !== 'aw:palette' || !['save', 'check', 'variants', 'directions', 'migrate', 'verify'].includes(e.message)) return;
  busy = true;
  if (e.message === 'variants' || e.message === 'directions') {
    system.runJob(e.message === 'variants' ? variants() : directions());
    return;
  }
  try {
    if (e.message === 'migrate' || e.message === 'verify') {
      if (e.message === 'migrate') migrate();
      verify();
      log({ done: e.message });
      return;
    }
    const dim = world.getDimension('overworld');
    const schema = schemaFor(revision);
    const current = makePalette(schema);
    const rows = compare(schema, current);
    if (e.message === 'save') save(dim, rows, current);
    read(dim, current);
    log({ done: e.message });
  } catch (error) {
    log({ error: String(error), at: error.stack?.split('\n')[0] });
  } finally {
    busy = false;
  }
});
