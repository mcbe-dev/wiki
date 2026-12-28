import fs from 'node:fs';
import { probes } from './probes.mjs';

const log = fs.readFileSync(process.argv[2], 'utf8');
const markers = new Map();
for (const [, key, value] of log.matchAll(/unknown variable 'variable\.(r6_\w+?)_(n\d+|other)'/g)) {
  const previous = markers.get(key);
  if (previous && previous.value !== value) throw Error('Conflicting readings for ' + key);
  markers.set(key, { value, count: (previous?.count ?? 0) + 1 });
}
const contexts = ['i', 'p', 'ac', 'fx'];
console.log(['probe', 'setup', 'read', ...contexts].join('\t'));
for (const [name, setup, ...reads] of probes) {
  for (const [index, read] of reads.entries()) {
    const results = contexts.map(ctx => {
      const marker = markers.get('r6_' + ctx + '_' + name + '_' + index);
      return marker ? marker.value.replace(/^n/, '') : '-';
    });
    console.log([name, setup, read, ...results].map(x => x.replaceAll('\n', '\\n').replaceAll('\r', '\\r').replaceAll('\t', '\\t')).join('\t'));
  }
}
console.error(markers.size, 'markers. Occurrences per marker', [...new Set([...markers.values()].map(m => m.count))]);
