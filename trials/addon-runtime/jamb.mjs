import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';

export function jambFiles(mode = 'demo') {
  if (!['lab', 'demo', 'bench', 'writes', 'axes', 'power'].includes(mode))
    throw Error('Expected lab, bench, writes, axes, power or demo');
  const bp = 'behavior_packs/jamb/',
    version = [1, 0, 0],
    id = '8a535d17-e7bb-4537-9f27-257fa7c95b11';
  const files = new Map();
  const put = (k, v) =>
    files.set(
      k,
      Buffer.from(
        typeof v === 'string' ? v.replaceAll('\r\n', '\n') : JSON.stringify(v, null, 2) + '\n',
      ),
    );
  put('world_behavior_packs.json', [{ pack_id: id, version }]);
  put('world_resource_packs.json', []);
  put(bp + 'manifest.json', {
    format_version: 2,
    header: {
      name: 'Jamb ' + mode,
      description: 'Read the two halves of a vanilla door',
      uuid: id,
      version,
      min_engine_version: [1, 26, 70],
    },
    modules: [
      { type: 'data', uuid: '702b091c-a1b3-4df2-bf2e-d49c8bae7c20', version },
      {
        type: 'script',
        uuid: '0f37b0d4-9a20-4497-8648-18f1c4f4aaf6',
        version,
        language: 'javascript',
        entry: 'scripts/main.js',
      },
    ],
    dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }],
  });
  const script = (n) => readFileSync(new URL('./' + n + '.js', import.meta.url), 'utf8');
  put(bp + 'scripts/main.js', script(mode === 'demo' ? 'jamb' : 'jamb-' + mode));
  put(bp + 'scripts/jamb-pair.js', script('jamb-pair'));
  if (mode === 'axes' || mode === 'power') put(bp + 'scripts/jamb-bench.js', script('jamb-bench'));
  return files;
}
export function writeJamb(out, mode = 'demo') {
  const files = jambFiles(mode);
  if (out.endsWith('.mcpack')) {
    if (mode !== 'demo') throw Error('Use a fresh folder for measurements');
    const data = {};
    for (const [name, b] of files)
      if (name.includes('/')) data[name.slice('behavior_packs/jamb/'.length)] = b;
    writeFileSync(out, zipSync(data), { flag: 'wx' });
    return;
  }
  mkdirSync(out);
  for (const [name, b] of files) {
    const target = join(out, name);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, b, { flag: 'wx' });
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2])
    throw Error('Usage: node jamb.mjs <new folder or .mcpack> [lab|bench|writes|axes|power|demo]');
  writeJamb(process.argv[2], process.argv[3]);
}
