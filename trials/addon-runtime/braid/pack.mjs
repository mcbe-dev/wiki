import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { zipSync } from 'fflate';

export function writePair(directory, namespace, stage, ids, populate, display = stage, options = {}) {
  if (!/^[a-z]+$/.test(namespace) || !/^[a-z]+$/.test(stage) || !Array.isArray(ids) || ids.length !== 4)
    throw Error('Unknown trial variant');
  mkdirSync(directory);
  const files = {};
  const write = (key, data) => {
    const path = join(directory, key);
    const bytes =
      data instanceof Uint8Array
        ? data
        : Buffer.from(typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes, { flag: 'wx' });
    return bytes;
  };
  const version = [1, 0, 0];
  const bp = (key, data) => (files['BP/' + key] = write('behavior_packs/' + namespace + '/' + key, data));
  const rp = (key, data) => (files['RP/' + key] = write('resource_packs/' + namespace + '/' + key, data));
  for (const [channel, type, put, uuid, module] of [
    ['resource', 'resources', rp, ids[0], ids[1]],
    ['behavior', 'data', bp, ids[2], ids[3]],
  ]) {
    const script = type === 'data' && options.script;
    put('manifest.json', {
      format_version: 2,
      header: {
        name: namespace + ' ' + display + ' ' + channel,
        description: options.description ?? 'Particle trial',
        uuid,
        version,
        min_engine_version: [1, 26, 70],
      },
      modules: [
        { type, uuid: module, version },
        ...(script
          ? [{ type: 'script', language: 'javascript', entry: 'scripts/main.js', uuid: script.uuid, version }]
          : []),
      ],
      ...(type === 'resources' && options.pbr && { capabilities: ['pbr'] }),
      ...(type === 'data' && {
        dependencies: [
          { uuid: ids[0], version },
          ...(script ? [{ module_name: '@minecraft/server', version: script.version }] : []),
        ],
      }),
    });
    write('world_' + channel + '_packs.json', [{ pack_id: uuid, version }]);
  }
  populate(bp, rp);
  write(namespace + '-' + stage + '.mcaddon', zipSync(files));
}
