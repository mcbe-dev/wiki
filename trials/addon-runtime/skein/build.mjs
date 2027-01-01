import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../lumen/art.mjs';
import { badge } from '../pennant/art.mjs';
import { board } from './board.mjs';
import { dial } from './dial.mjs';
import { cage } from './cage.mjs';
import { precision } from './precision.mjs';

const uuids = {
  precision: [
    '101e45c4-de1a-4572-b1cf-a0aaa04d7b29',
    '472a629f-8a95-43ae-81ab-2028e86dc846',
    '8a39b0c3-69d8-4961-8587-4ea8471616fa',
    '6ecbc08e-129c-457f-935a-2065a566a304',
  ],
  dial: [
    '8062378b-299d-4650-82ef-8d5336462ded',
    '784a7e62-91b8-4d36-944a-1e06d160929a',
    '05077910-526d-425e-a38c-099440ed0824',
    '79813e3b-2334-4ff6-bc33-d12ad1bd7380',
  ],
  cage: ['0ec45a08-7429-4213-9c26-ecb97611051f', 'a4682aeb-e994-4af4-839a-67d43c400bb7'],
  bench: [
    '4636f227-d3ee-4223-86ca-de778b31402a',
    'ba68ee37-65b8-4fee-bd35-d7348bbed065',
    'e205c55d-31c3-4707-b3a3-e65594877baf',
    '02a0939a-e3a1-4111-b3a1-75336c672d47',
  ],
};

export function build(stage, directory) {
  const ids = uuids[stage];
  if (!Array.isArray(ids)) throw Error('Unknown Skein variant');
  mkdirSync(directory);
  const files = {};
  const write = (k, v) => {
    const bytes =
      v instanceof Uint8Array
        ? v
        : Buffer.from(typeof v === 'string' ? v : JSON.stringify(v, null, 2) + '\n');
    const path = join(directory, k);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes, { flag: 'wx' });
    return bytes;
  };
  const version = [1, 0, 0];
  const rpOnly = ids.length === 2;
  const rp = (k, v) => (files[(rpOnly ? '' : 'RP/') + k] = write('resource_packs/skein/' + k, v));
  const bp = (k, v) => (files['BP/' + k] = write('behavior_packs/skein/' + k, v));
  for (const [channel, type, put, uuid, module] of [
    ['resource', 'resources', rp, ids[0], ids[1]],
    ['behavior', 'data', bp, ids[2], ids[3]],
  ]) {
    if (!uuid) {
      write('world_' + channel + '_packs.json', []);
      continue;
    }
    put('manifest.json', {
      format_version: 2,
      header: {
        name: 'Skein ' + stage + ' ' + channel,
        description: 'Position after particle creation',
        uuid,
        version,
        min_engine_version: [1, 26, 70],
      },
      modules: [{ type, uuid: module, version }],
      ...(type === 'data' && { dependencies: [{ uuid: ids[0], version }] }),
    });
    write('world_' + channel + '_packs.json', [{ pack_id: uuid, version }]);
  }
  rp(
    'textures/particle/skein_glint.png',
    png(16, (x, y) => {
      const a = Math.abs(x - 7.5),
        b = Math.abs(y - 7.5);
      return a + b < 9 || Math.min(a, b) < 1 ? [255, 255, 255, 255] : [0, 0, 0, 0];
    }),
  );
  if (stage === 'bench') board(bp, rp, badge);
  if (stage === 'precision') precision(bp, rp, badge);
  if (stage === 'dial') dial(bp, rp, badge);
  if (stage === 'cage') rp('particles/cage.particle.json', cage());
  write('skein-' + stage + (rpOnly ? '.mcpack' : '.mcaddon'), zipSync(files));
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4)
    throw Error('Usage: node build.mjs <bench|dial|precision|cage> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
