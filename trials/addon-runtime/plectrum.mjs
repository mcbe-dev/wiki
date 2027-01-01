import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const version = [1, 0, 0];
const uuid = n => '4f46159c-cd1b-45bc-9b99-3774c896353' + n;
const code = file => readFileSync(new URL(file, import.meta.url));
const bytes = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const icon = png(96, 96, (x, y) => {
  const bg = [23, 29, 54], bell = [253, 192, 65], light = [140, 235, 226];
  const u = Math.abs(47.5 - x);
  if ((y > 14 && y < 22 && u < 5) || (y > 20 && y < 58 && u < 13 + (y - 20) * 0.18) ||
      (y >= 58 && y <= 65 && u < 25) || (y > 68 && y < 76 && u < 7)) return bell;
  if (y > 23 && y < 53 && Math.abs(Math.hypot(u - 16, y - 38) - 20) < 2.5) return light;
  return bg;
});

export function packs(mode) {
  if (!['pluck', 'chord'].includes(mode)) throw Error('Unknown pack');
  const lab = mode === 'pluck';
  const n = lab ? 1 : 4;
  const header = {
    name: lab ? 'Plectrum Lab' : 'Plectrum',
    description: lab ? 'Hotbar event and sound controls.' : 'A short note when you switch to a mace.',
    min_engine_version: [1, 26, 70], version, uuid: uuid(n),
  };
  const manifest = {
    format_version: 2, header,
    modules: [
      { type: 'data', version, uuid: uuid(n + 1) },
      { type: 'script', language: 'javascript', entry: 'scripts/main.js', version, uuid: uuid(n + 2) },
    ],
    dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }],
  };
  return {
    'manifest.json': bytes(manifest),
    'pack_icon.png': icon,
    'scripts/main.js': code(lab ? './plectrum-lab.js' : './plectrum-main.js'),
    'scripts/plectrum.js': code('./plectrum.js'),
  };
}

export function build(out) {
  mkdirSync(out);
  for (const mode of ['pluck', 'chord']) {
    const files = packs(mode);
    for (const [path, data] of Object.entries(files)) {
      const dest = join(out, mode, 'behavior_packs', mode, path);
      mkdirSync(dirname(dest), { recursive: true });
      writeFileSync(dest, data, { flag: 'wx' });
    }
    const pack_id = JSON.parse(files['manifest.json']).header.uuid;
    writeFileSync(join(out, mode, 'world_behavior_packs.json'), bytes([{ pack_id, version }]), { flag: 'wx' });
    if (mode === 'chord') writeFileSync(join(out, 'Plectrum.mcpack'), zipSync(files), { flag: 'wx' });
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 3) throw Error('Usage: node plectrum.mjs <new-folder>');
  build(process.argv[2]);
}
