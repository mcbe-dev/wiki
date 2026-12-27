import fs from 'node:fs';
import path from 'node:path';
import { REPO } from './gen-rules.mjs';

export function resolveSource({ file, find }, cache = new Map()) {
  if (!cache.has(file)) cache.set(file, fs.readFileSync(path.join(REPO, file), 'utf8').replaceAll('\r', '').split('\n'));
  const matches = cache.get(file).flatMap((s, i) => s.includes(find) ? [i + 1] : []);
  if (matches.length !== 1) throw Error(file + ' has ' + matches.length + ' matches for ' + find);
  return { file, line: matches[0] };
}
