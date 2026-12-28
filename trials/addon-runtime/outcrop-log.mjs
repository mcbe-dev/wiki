import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { outcropModes } from './outcrop.mjs';

// Read a single, complete "all" run. Keep the survey fields, never the host log.
export function readOutcrop(log, env, seed) {
  const prefix = '[rockpatch] ';
  const parsed = log.split(/\r?\n/).filter(s => s.includes(prefix))
    .map(s => JSON.parse(s.slice(s.indexOf(prefix) + prefix.length)));
  const { mode, regions, before } = parsed[0] ?? {};
  const last = parsed.at(-1);
  const rows = parsed.filter(r => 'dz' in r);
  if (!['local', 'bds'].includes(env) || !Number.isSafeInteger(seed) || !outcropModes.includes(mode) ||
      last?.rockDone !== mode || parsed.some(r => r.error) || before !== 0 || last.after !== 0 ||
      regions.length !== 4 || rows.length !== 256) throw Error('Incomplete terrain survey');
  const meta = { env, seed, mode };
  const extra = parsed.filter(r => r.other).map(({ other, first, count }) => ({ other, first, count }));
  const types = parsed.filter(r => r.type).map(({ type, i }, n) => {
    if (i !== n) throw Error('Invalid block palette');
    return type;
  });
  const data = [], counts = [0, 0, 0, 0], support = {};
  let moss = 0;
  for (const [index, r] of rows.entries()) {
    const { i, dz, masks, base, y, height, moss: green } = r;
    if (i !== Math.floor(index / 64) || dz !== index % 64) throw Error('Out-of-order survey');
    const key = { ...meta, i, dz };
    if (mode === 'rockmap' || mode === 'rockgrid') {
      if (masks?.length !== 4 || masks.some(s => !/^[0-9a-f]{64}$/.test(s))) throw Error('Bad mask');
      data.push({ ...key, masks });
      continue;
    }
    if (base?.length !== 64 || y?.length !== 64 || !/^[0-3]{64}$/.test(height) || !/^[0-3]{64}$/.test(green)) {
      throw Error('Invalid surface row');
    }
    for (let x = 0; x < 64; x++) {
      const type = types[base[x]], n = Number(height[x]), m = Number(green[x]);
      if (!type || !Number.isInteger(y[x]) || m > n) throw Error('Invalid column');
      counts[n]++;
      moss += m;
      if (n) support[type] = (support[type] ?? 0) + 1;
    }
    if (mode === 'rockbase') data.push({ ...key, y });
    else data.push({ ...key, height, moss: green });
  }
  const summary = { ...meta, regions, before, after: last.after, extra };
  if (types.length) Object.assign(summary, { counts, moss, support });
  return [summary, ...data];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [file, env, seed] = process.argv.slice(2);
  for (const row of readOutcrop(readFileSync(file, 'utf8'), env, Number(seed))) {
    console.log(JSON.stringify(row));
  }
}
