import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

// Preserve complete tick rows without publishing usernames, chat, manifest IDs or log prefixes.
const allowed = new Set([
  'above begin blocked both broad busy changed climb close cooldown corner direct direction edge empty',
  'exit feet finished flat float floor gap head ignore inside Jump key later low minecraft:armor_stand',
  'minecraft:pig minecraft:player no-face panel panel-clear panel-free panel-pig panel-stand partial pit',
  'refill roll roof settled setup side slant Sneak span stamina step stop subject tall third through tower',
  'vault wall origin center ground drift unavailable teleport'
].join(' ').split(' '));

export function rowsFrom(text) {
  const rows = [];
  for (const line of text.split(/\r?\n/)) {
    const marker = '[grip] ';
    const i = line.indexOf(marker);
    if (i < 0) continue;
    const row = JSON.parse(line.slice(i + marker.length));
    if (!Array.isArray(row) || !Number.isSafeInteger(row[0]) || row.length < 6 ||
        row.flat(Infinity).some(x => !Number.isFinite(x) && typeof x !== 'boolean' && !allowed.has(x))) {
      throw Error('Unexpected trial record. Review locally before sharing.');
    }
    rows.push(row);
  }
  if (!rows.length) throw Error('No grip records in this log.');
  return rows;
}

export function encode(rows) {
  return '[\n  ' + rows.map(row => JSON.stringify(row)).join(',\n  ') + '\n]\n';
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [source, dest] = process.argv.slice(2);
  writeFileSync(dest, encode(rowsFrom(readFileSync(source, 'utf8'))), { flag: 'wx' });
}
