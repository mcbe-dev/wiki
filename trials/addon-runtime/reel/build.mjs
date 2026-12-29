import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { block, row, rows, signal } from './matrix.mjs';

const version = [1, 0, 0];
function pack(name, uuid, type, moduleId) {
  return { format_version: 2, header: { name: 'Reel ' + name, description: 'Clockwork lenses',
    uuid, version, min_engine_version: [1, 26, 70] }, modules: [{ type, uuid: moduleId, version }] };
}

export function build(stage, out) {
  if (!['stock', 'custom', 'gem', 'signal'].includes(stage)) throw Error('Choose stock, custom, gem or signal');
  mkdirSync(out);
  const archive = {};
  function write(file, data) {
    const path = join(out, file);
    mkdirSync(dirname(path), { recursive: true });
    const bytes = data instanceof Uint8Array ? data : Buffer.from(typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
    writeFileSync(path, bytes, { flag: 'wx' });
    return bytes;
  }
  const vanilla = stage === 'stock' || stage === 'gem';
  const bp = (file, data) => { archive['BP/' + file] = write('behavior_packs/reel/' + file, data); };
  const rp = (file, data) => { archive[(vanilla ? '' : 'RP/') + file] = write('resource_packs/reel/' + file, data); };
  const suffix = ({ gem: '01', signal: '02' })[stage];
  const identity = uuid => suffix ? uuid.slice(0, -2) + suffix : uuid;
  const resource = pack(stage + ' RP', identity('19bad5ab-7166-4879-903e-b7a7852dc18c'),
    'resources', identity('3ed545e0-7754-40d7-bc3e-f8340a01f86f'));
  const behavior = pack(stage + ' BP', identity('707126ad-7a05-4388-89f2-31e2333dbe45'),
    'data', identity('fcf4918a-d9eb-4484-a8e2-21503510d4fe'));
  behavior.dependencies = [{ uuid: resource.header.uuid, version }];
  const terrain = {}, flips = [], blocks = { format_version: '1.19.30' };
  if (stage === 'signal') {
    behavior.modules.push({ type: 'script', language: 'javascript', entry: 'scripts/main.js',
      uuid: 'e4f2c02f-2c1b-4ae6-ae19-c0c19641164a', version });
    behavior.dependencies.push({ module_name: '@minecraft/server', version: '2.12.0' });
    bp('scripts/main.js', readFileSync(new URL('main.js', import.meta.url)));
    blocks['reel:signal'] = { sound: 'metal' };
    signal(bp, rp, terrain, flips);
  } else for (const [name, stock, key = stock] of rows) {
    if (stage === 'gem' && name !== 'variant') continue;
    const tile = vanilla ? key : 'reel_' + name;
    row(rp, terrain, flips, name, tile);
    if (!vanilla) {
      blocks['reel:' + name] = { sound: 'metal' };
      bp('blocks/' + name + '.json', block(name, tile));
    }
  }
  rp('manifest.json', resource);
  rp('textures/terrain_texture.json', { resource_pack_name: 'reel', texture_name: 'atlas.terrain',
    padding: 8, num_mip_levels: 4, texture_data: terrain });
  rp('textures/flipbook_textures.json', flips);
  if (!vanilla) {
    rp('blocks.json', blocks);
    bp('manifest.json', behavior);
  }
  for (const [role, manifest] of [['behavior', vanilla ? null : behavior], ['resource', resource]]) {
    write('world_' + role + '_packs.json', manifest ? [{ pack_id: manifest.header.uuid, version }] : []);
  }
  write('reel-' + stage + (vanilla ? '.mcpack' : '.mcaddon'), zipSync(archive));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4) throw Error('Usage: node build.mjs <stock|custom|gem|signal> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
