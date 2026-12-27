// URL and Node searches use the same AND semantics. Support both spaced and joined Korean terms.
export const techniqueFilters = ['feasibility', 'field', 'targets', 'stack', 'difficulty', 'verification', 'toggles', 'multiplayer', 'build', 'native', 'measured', 'example', 'image', 'video'];
export const galleryFilters = ['purposes', 'field', 'stack', 'build', 'toggles', 'image', 'video'];
const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[\s_-]+/g, '');
const haystacks = new WeakMap();

function searchable(row) {
  if (haystacks.has(row)) return haystacks.get(row);
  const text = [row.id, row.keywords, row.field, row.stack, row.purposes, row.rules, row.page, row.article,
    row.incompatible, row.prerequisites, row.alternative, row.findings?.map(f => f.id), row.commands, row.modules, row.companion, row.addons, row.techniques, row.tested?.map(v => v.platform),
    ...[row.title, row.summary, row.caution, ...(row.findings ?? []).map(f => f.text)]
      .flatMap(o => o ? [o.ko, o.en] : [])].flat().filter(Boolean).map(normalize).join('\n');
  haystacks.set(row, text);
  return text;
}

export function matches(row, params, filters) {
  const id = params.get('id');
  if (id && row.id !== id) return false;
  const query = params.get('q')?.trim();
  if (query && !query.split(/\s+/).every(w => searchable(row).includes(normalize(w)))) return false;
  return filters.every(key => {
    const wanted = params.get(key);
    if (!wanted) return true;
    const value = row[key];
    if (Array.isArray(value)) return value.includes(wanted);
    return String(value) === wanted;
  });
}

export function search(data, mode, params) {
  const filters = mode === 'references' ? ['kind'] : mode === 'addons' ? galleryFilters : techniqueFilters;
  return data[mode].filter(row => matches(row, params, filters));
}

export function references(index, records) {
  return [...index.pages.map(({id,ko,en}) => ({
    id, kind:'page', title:{ko:ko.title,en:en.title}, summary:{ko:ko.description,en:en.description},
    page:id, addons:ko.addons, keywords:ko.sources.join(' '),
  })), ...records];
}
