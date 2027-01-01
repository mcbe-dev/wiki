export function parsePlayer(text) {
  const source = text.replace(/^\uFEFF/, '');
  const doc = JSON.parse(source, (_, value) => {
    if (typeof value === 'number' && (!Number.isFinite(value) ||
        (Number.isInteger(value) && !Number.isSafeInteger(value)))) throw Error('number');
    return value;
  });
  // JSON.parse accepts duplicate names. Check object scopes before comparing the three files.
  const objects = [];
  for (const match of source.matchAll(/"(?:[^"\\]|\\.)*"\s*:?|[{}]/g)) {
    const token = match[0];
    if (token === '{') objects.push(new Set());
    else if (token === '}') objects.pop();
    else if (token.endsWith(':')) {
      const key = JSON.parse(token.slice(0, -1));
      const seen = objects.at(-1);
      if (seen.has(key)) throw Error('duplicate key /' + key);
      seen.add(key);
    }
  }
  return doc;
}

// Three ordinary JSON files with a shared base. Keep named definitions atomic.
export function mergePlayer(base, left, right) {
  const roots = ['minecraft:entity', 'minecraft:client_entity'];
  const [kind] = roots.filter(k => base?.[k]);
  if (!kind || typeof base.format_version !== 'string') throw Error('format_version / entity');
  for (const doc of [base, left, right]) {
    if (roots.filter(k => doc?.[k]).length !== 1 ||
        doc?.[kind]?.description?.identifier !== 'minecraft:player') throw Error('minecraft:player');
    if (doc.format_version !== base.format_version) throw Error('format_version');
  }
  const maps = new Set(['', kind, kind + '/description', kind + '/description/scripts',
    ...['components', 'component_groups', 'events'].map(s => kind + '/' + s),
    ...['properties', 'geometry', 'materials', 'textures', 'animations', 'sound_effects',
      'particle_effects', 'scripts/variables'].map(s => kind + '/description/' + s)]);
  const lists = new Set([kind + '/description/render_controllers', kind + '/description/scripts/animate']);
  const isMap = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  function same(a, b) {
    if (a === b) return true;
    if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((v, i) => same(v, b[i]));
    return isMap(a) && isMap(b) && Object.keys(a).length === Object.keys(b).length &&
      Object.keys(a).every(k => Object.hasOwn(b, k) && same(a[k], b[k]));
  }
  const reject = path => { throw Error('/' + path); };
  function named(list, path) {
    return list.map(value => {
      if (typeof value === 'string') return [value, value];
      if (!isMap(value) || Object.keys(value).length !== 1) reject(path);
      return [Object.keys(value)[0], value];
    });
  }
  function merge(b, a, c, path) {
    if (b !== undefined && (a === undefined || c === undefined)) reject(path);
    if (same(b, a) && same(b, c)) return b;
    if (lists.has(path)) {
      const prior = b === undefined ? [] : b;
      const result = new Map();
      for (const list of [a, c]) {
        if (list === undefined) continue;
        if (!Array.isArray(prior) || !Array.isArray(list) ||
            !prior.every((v, i) => same(v, list[i]))) reject(path);
        const seen = new Set();
        for (const [name, value] of named(list, path)) {
          if (seen.has(name)) reject(path + '/' + name);
          seen.add(name);
          if (result.has(name) && !same(value, result.get(name))) reject(path + '/' + name);
          result.set(name, value);
        }
      }
      return [...result.values()];
    }
    if (maps.has(path) && [b, a, c].every(v => v === undefined || isMap(v))) {
      const keys = new Set([b, a, c].flatMap(v => Object.keys(v ?? {})));
      const get = (o, k) => o && Object.hasOwn(o, k) ? o[k] : undefined;
      return Object.fromEntries([...keys].map(k =>
        [k, merge(get(b, k), get(a, k), get(c, k), path ? path + '/' + k : k)]));
    }
    if (same(a, c)) return a;
    if (same(a, b)) return c;
    if (same(c, b)) return a;
    reject(path);
  }
  return merge(base, left, right, '');
}
