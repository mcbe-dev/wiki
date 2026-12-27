// Offline access for agents and developers. Only imports the published data and shared filters.
import fs from 'node:fs';
import { parseArgs } from 'node:util';
import { galleryFilters, techniqueFilters, search, references } from '../src/catalog/search.mjs';

const [mode = 'techniques', ...args] = process.argv.slice(2);
if (!['techniques','addons','references'].includes(mode) || args.includes('--help')) {
  console.log('node scripts/find.mjs techniques|addons|references [terms...] [--id ID] [--full]');
  console.log('techniques', techniqueFilters.map(k => '--' + k).join(' '));
  console.log('addons', galleryFilters.map(k => '--' + k).join(' '));
  if (mode !== '--help' && !args.includes('--help')) process.exitCode = 1;
} else {
  const keys = mode === 'references' ? ['kind'] : mode === 'addons' ? galleryFilters : techniqueFilters;
  const { values: { full, ...values }, positionals } = parseArgs({
    args, allowPositionals: true,
    options: { ...Object.fromEntries([...keys, 'id'].map(k => [k, { type: 'string' }])), full: { type: 'boolean' } },
  });
  const catalog = JSON.parse(fs.readFileSync(new URL('../static/ai/catalog.json', import.meta.url), 'utf8'));
  if (mode === 'references') {
    const read = name => JSON.parse(fs.readFileSync(new URL('../static/ai/' + name + '.json', import.meta.url), 'utf8'));
    catalog.references = references(read('index'), read('references'));
  }
  const params = new URLSearchParams({ ...values, q: positionals.join(' ') });
  for (const row of search(catalog, mode, params)) {
    console.log(JSON.stringify(full ? row : {
      id: row.id, title: row.title ?? row.summary, feasibility: row.feasibility, purposes: row.purposes,
      build: row.build, page: row.page ?? row.article, addons: row.addons,
    }));
  }
}
