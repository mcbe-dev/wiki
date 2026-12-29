import { readFileSync, writeFileSync } from 'node:fs';
import { mergePlayer, parsePlayer } from './player-merge.mjs';

if (process.argv.length !== 6) throw Error('base.json A.json B.json out.json');
const sources = process.argv.slice(2, 5).map(p => parsePlayer(readFileSync(p, 'utf8')));
const merged = mergePlayer(...sources);
writeFileSync(process.argv[5], JSON.stringify(merged, null, 2) + '\n', { flag: 'wx' });
