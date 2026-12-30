import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { cases, subject } from './actors.mjs';
import { client, geometry, render, skin } from './art.mjs';

const version = [1, 0, 0];
function manifest(name, uuid, modules) {
  return { format_version: 2, header: { name: 'Lookout ' + name, description: 'Sentry with a target indicator',
    uuid, version, min_engine_version: [1, 26, 70] }, modules: modules.map(m => ({ ...m, version })) };
}

export function build(stage, destination) {
  if (!['field', 'sentry'].includes(stage)) throw Error('Choose field or sentry');
  const lab = stage === 'field';
  mkdirSync(destination);
  const files = {};
  function write(file, data) {
    const path = join(destination, file);
    mkdirSync(dirname(path), { recursive: true });
    const bytes = data instanceof Uint8Array ? data : Buffer.from(typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
    writeFileSync(path, bytes);
    return bytes;
  }
  const bp = (file, data) => { files['BP/' + file] = write('behavior_packs/sight/' + file, data); };
  const rp = (file, data) => { files['RP/' + file] = write('resource_packs/sight/' + file, data); };
  const resource = manifest('RP', '315758db-0697-4896-85b7-f9a325bcb74f', [
    { type: 'resources', uuid: '35c7d36f-8012-44a5-96e8-2287f960cb17' },
  ]);
  const behavior = manifest('BP', 'e4047dcb-92e1-4afe-8ad9-a348beccc876', [
    { type: 'data', uuid: '8bc71d3c-ad29-42ea-a4ac-14562be4d296' },
  ]);
  behavior.dependencies = [{ uuid: resource.header.uuid, version }];
  if (lab) {
    behavior.modules.push({ type: 'script', language: 'javascript', entry: 'scripts/main.js',
      uuid: '84d48ee7-e567-4823-99a8-801298976f2e', version });
    behavior.dependencies.push({ module_name: '@minecraft/server', version: '2.12.0' });
    bp('scripts/main.js', readFileSync(new URL('main.js', import.meta.url)));
  } else {
    rp('texts/languages.json', ['en_US', 'ko_KR']);
    rp('texts/en_US.lang', 'entity.sight:chase.name=Lookout\n');
    rp('texts/ko_KR.lang', 'entity.sight:chase.name=경비 로봇\n');
  }
  bp('manifest.json', behavior);
  rp('manifest.json', resource);
  for (const [name, pack] of [['behavior', behavior], ['resource', resource]]) {
    write('world_' + name + '_packs.json', [{ pack_id: pack.header.uuid, version }]);
  }
  for (const [name, settings] of Object.entries(cases)) {
    if (!lab && name !== 'chase') continue;
    bp('entities/' + name + '.json', subject(name, settings, lab));
    rp('entity/' + name + '.entity.json', client(name));
  }
  rp('models/entity/sentry.geo.json', geometry);
  rp('render_controllers/sentry.render_controllers.json', render);
  rp('textures/entity/sight_idle.png', skin(false));
  rp('textures/entity/sight_alert.png', skin(true));
  write('lookout-' + stage + '.mcaddon', zipSync(files));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4) throw Error('Usage: node build.mjs <field|sentry> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
