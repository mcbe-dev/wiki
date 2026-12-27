// Build-time joins only. Never use a whole article's pack, images or minimum
// engine version as evidence for every statement on that page.
import fs from 'node:fs';
import path from 'node:path';
import { DOCS, REPO } from './gen-rules.mjs';
import { MARKS } from './page-checks.mjs';
import { resolveSource } from './source-location.mjs';

const json = file => JSON.parse(fs.readFileSync(path.join(REPO, file), 'utf8'));
const read = file => fs.readFileSync(file, 'utf8').split(/\r?\n/);
const code = line => [...line.matchAll(/`([^`{}]+)`/g)].map(m => m[1]).filter(s => /[A-Za-z_]/.test(s));
const marks = line => [...line.matchAll(/`\{([^{}`]+)\}`/g)].map(m => m[1]);

export function evidenceRecords(rows = json('src/data/evidence-links.json'), knowledge = json('static/ai/knowledge.json')) {
  const index = { ko: {}, en: {}, rules: {} };
  const files = new Map();
  function lines(file) {
    if (!files.has(file)) files.set(file, read(path.join(REPO, file)));
    return files.get(file);
  }
  const article = (lang, page) => path.relative(REPO, path.join(DOCS[lang], page + '.mdx')).replaceAll('\\', '/');
  function entry(lang, page, line, tag) {
    const pages = index[lang][page] ??= {};
    const at = pages[line] ??= {};
    return at[tag] ??= {};
  }

  // A unique bilingual quotation and a unique marker on that line are
  // required. Moving a paragraph is OK. Ambiguity or a lost asset fails CI.
  for (const [page, records] of Object.entries(rows)) for (const row of records) {
    const tagId = MARKS.ko.indexOf(row.tag);
    if (tagId < 0) throw Error(page + ': unknown evidence type ' + row.tag);
    const raw = resolveSource(row.source, files);
    if (row.image && (!/^\/img\/[\w./-]+\.(?:png|jpg|webp)$/i.test(row.image) || row.image.includes('..') ||
      !fs.existsSync(path.join(REPO, 'static', row.image)))) throw Error('Invalid evidence image ' + row.image);
    for (const lang of ['ko', 'en']) {
      const file = article(lang, page);
      const { line } = resolveSource({ file, find: row[lang] }, files);
      const tag = MARKS[lang][tagId];
      if (marks(lines(file)[line - 1]).filter(t => t === tag).length !== 1) throw Error(file + ':' + line + ' missing or ambiguous ' + tag);
      const data = entry(lang, page, line, tag);
      if (data.raw) throw Error(file + ':' + line + ' duplicate evidence');
      Object.assign(data, { raw, environment: row.environment, image: row.image });
    }
  }

  // The knowledge index cites Korean lines. A translated line is only a
  // related lookup if it has the same marker and matching code identifiers.
  const experiments = new Map(knowledge.experiments.map(e => [e.id, e]));
  for (const claim of knowledge.claims) {
    const runs = claim.experiments.map(id => experiments.get(id));
    if (!runs.length) continue;
    const builds = [...new Set(runs.filter(e => e.build && e.platform).map(e => e.platform + ' ' + e.build))];
    for (const { file, line } of claim.sources) {
      if (!file.startsWith('docs/') || !file.endsWith('.mdx')) continue;
      const page = file.slice(5, -4);
      const ko = lines(file)[line - 1];
      if (!ko || marks(ko).length !== 1) continue;
      const tag = marks(ko)[0], id = MARKS.ko.indexOf(tag);
      if (id < 0) continue;
      for (const lang of ['ko', 'en']) {
        if (lang === 'en') {
          const en = lines(article(lang, page))[line - 1];
          if (!en || !code(ko).length || JSON.stringify(code(en)) !== JSON.stringify(code(ko)) ||
            marks(en).length !== 1 || marks(en)[0] !== MARKS.en[id]) continue;
        }
        const data = entry(lang, page, line, MARKS[lang][id]);
        const related = data.related ??= [];
        if (!related.some(item => item.claim === claim.id)) {
          related.push({ claim: claim.id, anchor: claim.technique, text: claim.text[lang], builds });
        }
      }
    }
  }

  for (const rule of knowledge.rules) {
    const { id, page, environments } = rule;
    index.rules[id] = { id, page, environments: environments.map(e => e.join(' ')), conflict: rule.verdict === 'conflict' };
  }
  return index;
}
