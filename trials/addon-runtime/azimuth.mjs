import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';

export function azimuthFiles(mode = 'demo') {
  if (!['lab', 'switch', 'demo'].includes(mode)) throw Error('Expected lab or demo');
  const bp = 'behavior_packs/azimuth/',
    version = [1, 0, 0],
    id = '05db3a0f-96b5-457c-b505-ec2acec56dec';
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
      name: 'Azimuth ' + mode,
      description: 'Compare camera angles on the same path',
      uuid: id,
      version,
      min_engine_version: [1, 26, 70],
    },
    modules: [
      { type: 'data', uuid: '881bb389-8350-45fc-8372-03482a210103', version },
      {
        type: 'script',
        uuid: '9b0c43ff-ae67-48ae-9c16-b144357cb665',
        version,
        language: 'javascript',
        entry: 'scripts/main.js',
      },
    ],
    dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }],
  });
  const script = (n) => readFileSync(new URL('./' + n + '.js', import.meta.url), 'utf8');
  put(bp + 'scripts/main.js', script(mode === 'demo' ? 'azimuth' : 'azimuth-' + mode));
  return files;
}
export function writeAzimuth(out, mode = 'demo') {
  const files = azimuthFiles(mode);
  if (out.endsWith('.mcpack')) {
    if (mode !== 'demo') throw Error('Use a fresh folder for measurements');
    const data = {};
    for (const [name, b] of files)
      if (name.includes('/')) data[name.slice('behavior_packs/azimuth/'.length)] = b;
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
    throw Error('Usage: node azimuth.mjs <new folder or .mcpack> [lab|switch|demo]');
  writeAzimuth(process.argv[2], process.argv[3]);
}
