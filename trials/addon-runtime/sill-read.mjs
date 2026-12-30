import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

export function readLog(source, sweep = true) {
  const a = [];
  const marker = '[sill] ';
  for (const line of source.split(/\r?\n/)) {
    const start = line.indexOf(marker + '{');
    if (start < 0) continue;
    const e = JSON.parse(line.slice(start + marker.length));
    if (e.op === 'pad') continue;
    if (e.op === 'error') throw Error('Sill failed on tick ' + e.t);
    a.push(e);
    if (sweep && e.op === 'finished') return a;
  }
  if (sweep) throw Error('Missing end of sweep');
  if (!a.some((e) => e.op === 'after')) throw Error('Missing aim checks');
  return a;
}
export function match(a, b) {
  const relative = (rows) => rows.map(({ t, ...event }) => event);
  return isDeepStrictEqual(relative(a), relative(b));
}
export function contacts(aim) {
  const pairs = [];
  for (const { n, kind } of aim.filter((e) => e.op === 'before')) {
    const checks = aim.filter((e) => e.op === 'after' && e.n === n);
    if (checks.length !== 2 || checks.some((e) => e.kind !== kind))
      throw Error('Expected two checks for target ' + n);
    const [first, last] = checks,
      { eye, dir, position } = first;
    if (!position || !dir[2]) throw Error('Missing aim plane for target ' + n);
    const y = eye[1] + 60 + ((position[2] - eye[2]) * dir[1]) / dir[2];
    pairs.push([
      n,
      kind,
      Number(y.toFixed(3)),
      first.ray.length,
      last.hp ?? null,
      last.hurts.length,
    ]);
  }
  return pairs;
}
export function report(events, repeat, aim) {
  return { sameExceptTick: match(events, repeat), events, repeat, aim, contacts: contacts(aim) };
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [a, b, c, out] = process.argv.slice(2);
  if (!out) throw Error('Usage: node sill-read.mjs sweep1.log sweep2.log aim.log new-output.json');
  const { sameExceptTick, ...parts } = report(
    ...[a, b, c].map((path, i) => readLog(readFileSync(path, 'utf8'), i < 2)),
  );
  const lines = ['"sameExceptTick": ' + sameExceptTick];
  for (const [name, arr] of Object.entries(parts)) {
    lines.push(
      '"' + name + '": [\n' + arr.map((e) => '  ' + JSON.stringify(e)).join(',\n') + '\n]',
    );
  }
  writeFileSync(out, '{\n' + lines.join(',\n') + '\n}\n', { flag: 'wx' });
  console.log({
    sameExceptTick,
    ...Object.fromEntries(Object.entries(parts).map(([k, v]) => [k, v.length])),
  });
}
