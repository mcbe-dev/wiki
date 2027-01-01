import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';

export function build(mode, out) {
  if (!['lab', 'guide'].includes(mode)) throw Error('Specify lab or guide and a fresh directory');
  const lab = mode === 'lab';
  const ids = lab ? ['beebe44a-238e-4352-b8aa-12f4ea6c249f', 'd1eeca9b-33a2-4b1c-816f-fe65954bba6b', '1664e4ac-ccc6-4b63-8881-75da80425863']
    : ['8fa07671-4522-4bf7-9ecd-18ff58e48990', 'd91bbe2f-15bd-4f55-8e1a-c7f3a4599665', '862d23fd-1e45-4140-a0aa-67d807b965b1'];
  const version = [1, 0, 0];
  const manifest = {
    format_version: 2,
    header: { name: 'Routebox ' + mode, description: 'Marked single chests and gold paths', uuid: ids[0], version, min_engine_version: [1, 26, 70] },
    modules: [{ type: 'data', uuid: ids[1], version },
      { type: 'script', language: 'javascript', entry: 'scripts/main.js', uuid: ids[2], version }],
    dependencies: [{ module_name: '@minecraft/server', version: '2.12.0' }],
  };
  const files = {
    'manifest.json': Buffer.from(JSON.stringify(manifest, null, 2)),
    'scripts/main.js': readFileSync(new URL(lab ? 'lab.js' : 'main.js', import.meta.url)),
    'scripts/route.js': readFileSync(new URL('route.js', import.meta.url)),
  };
  const dst = join(out, 'behavior_packs', 'routebox');
  mkdirSync(out);
  mkdirSync(join(dst, 'scripts'), { recursive: true });
  for (const [name, bytes] of Object.entries(files)) writeFileSync(join(dst, name), bytes);
  writeFileSync(join(out, 'world_behavior_packs.json'), JSON.stringify([{ pack_id: ids[0], version }]));
  writeFileSync(join(out, 'world_resource_packs.json'), '[]');
  if (!lab) writeFileSync(join(out, 'Routebox.mcpack'), zipSync(files));
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) build(process.argv[2], process.argv[3]);
