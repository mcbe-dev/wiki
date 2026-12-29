// One writer per prefix. Values are ordinary JSON data. This is a bounded
// snapshot example, not a transaction, a security check or a durable flush.
const LIMIT = 32;

function width(cp) {
  return cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
}

export function partition(text, budget = 24000) {
  if (!Number.isInteger(budget) || budget < 4 || budget > 32767) throw RangeError('page bytes');
  const parts = [];
  let from = 0, used = 0, bytes = 0;
  for (let i = 0; i < text.length;) {
    const cp = text.codePointAt(i), n = width(cp);
    if (cp >= 0xd800 && cp <= 0xdfff) throw Error('lone surrogate');
    if (used + n > budget) {
      parts.push(text.slice(from, i));
      if (parts.length >= LIMIT) throw RangeError('page count');
      from = i;
      used = 0;
    }
    bytes += n;
    used += n;
    i += cp > 0xffff ? 2 : 1;
  }
  parts.push(text.slice(from));
  return { parts, bytes };
}

// Simple non-cryptographic checksum over UTF-16 code units for accidental damage.
function checksum(text) {
  let n = 2166136261;
  for (let i = 0; i < text.length; i++) n = Math.imul(n ^ text.charCodeAt(i), 16777619);
  return n >>> 0;
}

function encode(map) {
  if (!(map instanceof Map)) throw TypeError('expected a Map');
  const entries = [...map];
  if (entries.some(([key]) => typeof key !== 'string')) throw TypeError('string keys');
  return JSON.stringify(entries, (_, value) => {
    if (value === null || typeof value === 'string' || typeof value === 'boolean' ||
        Number.isFinite(value) || Array.isArray(value) ||
        (value && typeof value === 'object' && [null, Object.prototype].includes(Object.getPrototypeOf(value)))) {
      return value;
    }
    throw TypeError('use JSON data');
  });
}

export function snapshots(owner, prefix, budget = 24000) {
  if (!/^[a-z][a-z0-9_]{0,31}$/.test(prefix)) throw TypeError('prefix');
  const key = (slot, page) => prefix + ':' + slot + ':' + page;
  const get = (slot, page) => owner.getDynamicProperty(key(slot, page));
  const set = (slot, page, value) => owner.setDynamicProperty(key(slot, page), value);
  let busy = false;

  function inspect(slot) {
    const raw = get(slot, 'head');
    if (raw === undefined) {
      for (let i = 0; i < LIMIT; i++) if (get(slot, i) !== undefined) return { slot, issue: 'orphan' };
      return { slot };
    }
    const bad = issue => ({ slot, issue });
    if (typeof raw !== 'string') return bad('header');
    let h;
    try { h = JSON.parse(raw); } catch { return bad('header'); }
    if (!Array.isArray(h) || h.length !== 5 || h[0] !== 1 ||
        !Number.isSafeInteger(h[1]) || h[1] < 1 || !Number.isInteger(h[2]) ||
        h[2] < 1 || h[2] > LIMIT) return bad('header');
    const [, generation, count, bytes, sum] = h;
    const parts = [];
    for (let i = 0; i < count; i++) {
      const part = get(slot, i);
      if (typeof part !== 'string') return bad('missing');
      parts.push(part);
    }
    const text = parts.join('');
    if (checksum(JSON.stringify(h.slice(0, 4)) + '|' + text) !== sum) return bad('checksum');
    let entries;
    try {
      if (partition(text, 32767).bytes !== bytes) return bad('length');
      entries = JSON.parse(text);
    } catch { return bad('data'); }
    if (!Array.isArray(entries) || entries.some(e =>
      !Array.isArray(e) || e.length !== 2 || typeof e[0] !== 'string')) return bad('shape');
    const map = new Map(entries);
    if (map.size !== entries.length) return bad('duplicate');
    return { slot, generation, count, bytes, map };
  }

  function read() {
    const slots = ['a', 'b'].map(inspect);
    const issues = slots.filter(s => s.issue).map(s => [s.slot, s.issue]);
    const valid = slots.filter(s => s.map).sort((a, b) => b.generation - a.generation);
    if (valid.length === 2 && valid[0].generation === valid[1].generation) {
      return { status: 'damaged', issues: [...issues, ['both', 'tie']] };
    }
    if (!valid.length) return { status: issues.length ? 'damaged' : 'new', issues };
    return { status: issues.length ? 'fallback' : 'ok', issues, ...valid[0] };
  }

  // Advance one step per tick and always finish or call return() when stopping.
  function* write(map) {
    if (busy) throw Error('busy');
    busy = true;
    try {
      const last = read();
      if (last.status === 'damaged') throw Error('no valid snapshot');
      const slot = last.slot === 'a' ? 'b' : 'a';
      const generation = (last.generation ?? 0) + 1;
      if (!Number.isSafeInteger(generation)) throw RangeError('generation');
      const text = encode(map);
      const { parts, bytes } = partition(text, budget);
      const fields = [1, generation, parts.length, bytes];
      const head = JSON.stringify([...fields, checksum(JSON.stringify(fields) + '|' + text)]);
      set(slot, 'head', undefined);
      yield 'invalidate';
      for (let i = 0; i < parts.length; i++) {
        set(slot, i, parts[i]);
        if (get(slot, i) !== parts[i]) throw Error('readback');
        yield 'part';
      }
      for (let i = parts.length; i < LIMIT; i++) {
        if (get(slot, i) !== undefined) {
          set(slot, i, undefined);
          yield 'remove';
        }
      }
      set(slot, 'head', head);
      if (get(slot, 'head') !== head) throw Error('header readback');
      return { slot, generation, count: parts.length, bytes };
    } finally {
      busy = false;
    }
  }

  return { read, write };
}
