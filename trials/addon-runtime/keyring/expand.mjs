import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Expand a pack's own top-level item and block tags into item IDs at build time.
export function unlockList(definitions, tag) {
  if (!tag || !tag.includes(':')) throw Error('Use a namespaced tag');
  const matches = new Set();
  for (const file of definitions) {
    const item = file['minecraft:item'], block = file['minecraft:block'];
    const target = item ?? block;
    if (!target) continue;
    const c = target.components ?? {};
    const tags = item ? c['minecraft:tags']?.tags : c['minecraft:tags'];
    const tagged = (Array.isArray(tags) && tags.includes(tag)) || (block && Object.hasOwn(c, 'tag:' + tag));
    if (!tagged) continue;
    const id = target.description?.identifier;
    if (typeof id !== 'string' || !id.includes(':')) throw Error('Missing namespaced identifier');
    matches.add(id);
  }
  if (!matches.size) throw Error('Empty unlock group: ' + tag);
  return [...matches].sort().map(item => ({ item }));
}

function* definitions(path) {
  if (!existsSync(path)) return;
  for (const file of readdirSync(path, { withFileTypes: true })) {
    const full = join(path, file.name);
    if (file.isDirectory()) yield* definitions(full);
    else if (file.isFile() && /\.json$/i.test(file.name)) {
      yield JSON.parse(readFileSync(full, 'utf8').replace(/^\uFEFF/, ''));
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [pack, tag] = process.argv.slice(2);
  if (!pack || !tag) throw Error('Use PATH_TO_BP namespace:tag');
  const files = ['items', 'blocks'].flatMap(dir => [...definitions(join(pack, dir))]);
  console.log(JSON.stringify({ unlock: unlockList(files, tag) }, null, 2));
}
