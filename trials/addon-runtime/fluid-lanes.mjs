import { appendFileSync, copyFileSync, cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Keep the gallery pack and the disposable instrumented copy distinct in the pack cache.
const ids = {
  bp: ['6d998c97-7e79-43a0-9331-b29211eee5b6', 'fc8ed6de-ab66-4f69-844b-71257cb7b278', 'a0dbb005-2311-4dcc-a217-b7eaecdf5b6a'],
  rp: ['025df6af-cb3b-4f75-a863-aa4573684842', '4c03f5bb-fcb4-4991-a036-bfeb9ff3d616'],
};
const aboveIds = {
  bp: ['c857dca8-e7ee-4ac9-a0b8-ead25e8d342a', '9acb1269-1955-4870-9628-e79ea385d1c2', '7d17be11-7404-49fe-9b19-9eb77f15f616'],
  rp: ['62b67052-8c57-4e56-86ba-7dda4a843fdb', '1454dd94-3c1e-456c-bb8a-fa1d5c1fa665'],
};

export function buildLanes(out, above = false) {
  mkdirSync(out);
  const write = (name, value) => writeFileSync(name, JSON.stringify(value, null, 2) + '\n');
  for (const [key, folder] of [['rp', 'resource_packs'], ['bp', 'behavior_packs']]) {
    const dir = join(out, folder, 'lanes');
    cpSync(fileURLToPath(new URL('../../addons/custom-fluid/' + key, import.meta.url)), dir, { recursive: true });
    const path = join(dir, 'manifest.json');
    const manifest = JSON.parse(readFileSync(path, 'utf8'));
    const { header, modules } = manifest;
    if (header.version.join('.') !== '1.3.0') throw Error('Check fluid template changes before comparing to 1.3.0');
    header.name = 'Fluid lanes ' + (above ? 'above ' : '') + key;
    const selected = above ? aboveIds : ids;
    header.uuid = selected[key][0];
    modules.forEach((m, i) => { m.uuid = selected[key][i + 1]; });
    if (key === 'bp') {
      manifest.dependencies.find(d => d.uuid).uuid = selected.rp[0];
      copyFileSync(new URL('./fluid-lanes.js', import.meta.url), join(dir, 'scripts', 'fluid-lanes.js'));
      appendFileSync(join(dir, 'scripts', 'main.js'), '\nimport "./fluid-lanes.js";\n');
      if (above) {
        const path = join(dir, 'scripts', 'engine.js');
        const engine = readFileSync(path, 'utf8');
        const original = 'if (sources >= 2 && isRenewable && (this.isBlocking(x, y - 1, z) || this.depthOf(fluid, x, y - 1, z) === 0)) next = 0;';
        const mdx = readFileSync(new URL('../../src/examples/FluidRenewal.mdx', import.meta.url), 'utf8');
        const replacement = mdx.trim().match(/^```js\r?\n([\s\S]+?)\r?\n```$/)?.[1];
        if (engine.split(original).length !== 2 || !replacement) throw Error('Expected the original rule and its replacement');
        writeFileSync(path, engine.replace(original, replacement.replaceAll('\n', '\n      ')));
      }
    }
    write(path, manifest);
    write(join(out, 'world_' + folder + '.json'), [{ pack_id: header.uuid, version: header.version }]);
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [out, option, ...rest] = process.argv.slice(2);
  if (!out || rest.length || (option && option !== '--above')) throw Error('Usage: node fluid-lanes.mjs <new-scenario-directory> [--above]');
  buildLanes(out, option === '--above');
}
