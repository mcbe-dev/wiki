import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { arrow, badge } from './art.mjs';
import { camera, custom, effect, rooms, setup } from './effects.mjs';
import { rig } from './rig.mjs';
import { signs } from './signs.mjs';

const ids = [
  '05568a5b-2007-405a-8114-64822cc5b2e6', '31c22a92-818d-449b-a957-c8a350754ff1',
  '91412f73-6190-4dc8-b70f-fdab5d2b56fd', 'be49e9c5-453a-4296-9b3c-8f7e417bc41c',
  '10512495-919c-43a9-8b0f-0abb3696ab6c', '6ad291d7-72e1-41d8-9a1f-4666f92644d5',
  '11eda0f5-05c3-42eb-a7a1-6b0aa00c4965', '61881118-4348-4ec5-b3df-a026364168cc',
  '9a3884f6-5936-41cd-b9c3-b5010c65f9f4', '0bd9e311-8994-4c28-973b-5ad7dce3d6cf',
  'fa016e89-96da-4a98-9fce-6d431e4c59c0', '64a65f10-497e-458f-89dd-a618134ce582',
];

function matrix(bp, rp, tilted) {
  if (!tilted) rp('materials/particles.material', { materials: { version: '1.0.0', ...custom } });
  for (const key of 'abcdefg1234567') {
    const name = 'label_' + key;
    rp('textures/particle/pennant_' + name + '.png', badge(key.toUpperCase()));
    rp('particles/' + name + '.particle.json', effect(name, 'particles_alpha', { mode: 'lookat_xyz', badge: name }));
  }
  for (const plane of tilted ? ['xz'] : Object.keys(rooms)) {
    bp('functions/pennant/' + plane + '.mcfunction', setup(plane, rp, tilted));
    for (const sign of [-1, 1]) {
      const name = plane + (sign > 0 ? '_plus' : '_minus');
      bp('functions/pennant/' + name + '.mcfunction', camera(plane, sign) + '\n');
    }
  }
  if (!tilted) rig(bp, rp);
}

export function build(stage, out) {
  const simple = stage === 'signs' || stage === 'post';
  const tilted = stage === 'tilt';
  if (!simple && !tilted && stage !== 'bench') throw Error('Unknown Pennant variant');
  mkdirSync(out);
  const version = [1, 0, 0], files = {};
  function write(rel, data) {
    const file = join(out, rel);
    const bytes = data instanceof Uint8Array ? data : Buffer.from(typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, bytes, { flag: 'wx' });
    return bytes;
  }
  const bp = (file, data) => { files['BP/' + file] = write('behavior_packs/pennant/' + file, data); };
  const rp = (file, data) => { files[simple ? file : 'RP/' + file] = write('resource_packs/pennant/' + file, data); };
  const [b, bm] = ids.slice(tilted ? 6 : 0);
  const [r, rm] = ids.slice({ bench: 2, signs: 4, tilt: 8, post: 10 }[stage]);
  for (const [channel, put, type, uuid, mod] of [
    ['behavior', bp, 'data', b, bm], ['resource', rp, 'resources', r, rm],
  ]) {
    if (simple && type === 'data') {
      write('world_behavior_packs.json', []);
      continue;
    }
    put('manifest.json', { format_version: 2, header: { name: 'Pennant ' + stage + ' ' + channel,
      description: 'Directional billboard and culling checks', uuid, version, min_engine_version: [1, 26, 70] },
    modules: [{ type, uuid: mod, version }], ...(type === 'data' && { dependencies: [{ uuid: r, version }] }) });
    write('world_' + channel + '_packs.json', [{ pack_id: uuid, version }]);
  }
  rp('textures/particle/pennant_arrow.png', arrow());
  if (simple) signs(rp, stage === 'post');
  else matrix(bp, rp, tilted);
  write('pennant-' + stage + (simple ? '.mcpack' : '.mcaddon'), zipSync(files));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4) throw Error('Usage: node build.mjs <bench|signs|tilt|post> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
