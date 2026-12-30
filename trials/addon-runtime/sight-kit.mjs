// Builds only the personal marker example, with no test arena or world commands.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { owlTexture } from './owl-files.mjs';
import { sightFiles } from './sight-files.mjs';

export function buildMarker(output) {
  mkdirSync(output);
  const version = [1, 0, 0], min = [1, 26, 70];
  const resources = '297f1d49-5cd9-4e23-9d95-0fa09ed12bfd', behavior = '7274a9d7-4b1b-4e76-9b9a-10df1a7d7f81';
  const bp = 'behavior_packs/sightmark/', rp = 'resource_packs/sightmark/';
  const files = sightFiles();
  function put(path, data) {
    const file = join(output, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, Buffer.isBuffer(data) ? data : JSON.stringify(data, function (key, value) {
      // Bedrock distinguishes float defaults such as 16.0 from integer tokens such as 16.
      if (this.type !== 'float') return value;
      const floatToken = n => Number.isInteger(n) ? JSON.rawJSON(n + '.0') : n;
      if (key === 'range') return value.map(floatToken);
      if (key === 'default') return floatToken(value);
      return value;
    }, 2) + '\n', { flag: 'wx' });
  }
  function header(uuid, suffix) {
    return { uuid, name: 'Sight marker ' + suffix, description: 'Three bands for a distant waypoint', version, min_engine_version: min };
  }
  put(rp + 'manifest.json', { format_version: 2, header: header(resources, 'RP'), modules: [
    { type: 'resources', uuid: '69a0dab8-0dbb-43b9-a123-6d5dc7a768d4', version }
  ] });
  put(bp + 'manifest.json', { format_version: 2, header: header(behavior, 'BP'), modules: [
    { type: 'data', uuid: 'a5b6fd7c-98c3-4132-bb2a-b24be3d7d2fd', version },
    { type: 'script', language: 'javascript', uuid: '9aa3b692-8f5f-4a68-9314-17fff92b992d', version, entry: 'scripts/main.js' }
  ], dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }, { uuid: resources, version }] });
  put(bp + 'scripts/main.js', readFileSync(new URL('./sightmark.js', import.meta.url)));
  put(bp + 'scripts/sight-samples.js', readFileSync(new URL('./sight-samples.mjs', import.meta.url)));
  for (const [name, data] of Object.entries(files.bp)) put(bp + 'entities/' + name, data);
  for (const [name, data] of Object.entries(files.rp)) put(rp + name, data);
  put(rp + 'textures/aw_sight.png', owlTexture());
  put('world_resource_packs.json', [{ pack_id: resources, version }]);
  put('world_behavior_packs.json', [{ pack_id: behavior, version }]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 3) throw Error('Usage: node sight-kit.mjs <new directory>');
  buildMarker(process.argv[2]);
}
