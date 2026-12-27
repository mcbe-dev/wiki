// Run on the complete Pages output. Both languages must work independently.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const addons = JSON.parse(readFileSync('src/data/addons.json', 'utf8'));
const explorer = JSON.parse(readFileSync('build/ai/catalog.json', 'utf8'));
const knowledge = JSON.parse(readFileSync('build/ai/knowledge.json', 'utf8'));
const catalog = JSON.parse(readFileSync('build/ai/index.json', 'utf8'));
for (const asset of ['llms.txt', 'ai/index.json', 'ai/knowledge.json', 'ai/catalog.json', 'ai/references.json', 'ai/problems.json']) {
  assert(readFileSync(join('build', asset)).equals(readFileSync(join('static', asset))), asset);
}
const base = process.env.BASE_URL ?? '/';
for (const [locale, docs, prefix] of [
  ['ko', 'docs', ''],
  ['en', 'i18n/en/docusaurus-plugin-content-docs/current', 'en/'],
]) {
  const dir = join('build', prefix);
  const issues = JSON.parse(readFileSync(join(dir, 'ai/problems.json'), 'utf8'));
  const help = readFileSync(join(dir, 'reference/troubleshooting/index.html'), 'utf8');
  const sections = new Set(Array.from(help.matchAll(/\bid=["']?([\w-]+)["']?(?=[\s>])/g), m => m[1]));
  for (const issue of issues) {
    assert(sections.has(issue.id), locale + ' missing symptom ' + issue.id);
  }
  const matrix = readFileSync(join(dir, 'reference/compatibility/index.html'), 'utf8');
  const comparisons = Array.from(matrix.matchAll(/#(tech-[a-z0-9-]+)(?=["'\s>])/g), m => m[1]);
  assert.deepEqual(comparisons.sort(), explorer.techniques.map(t => t.id).sort(), locale + ' comparison links');
  const evidence = readFileSync(join(dir, 'reference/techniques/index.html'), 'utf8');
  const anchors = [...evidence.matchAll(/\bid=["']?(tech-[a-z0-9-]+)["']?(?=[\s>])/g)].map(m => m[1]);
  assert.deepEqual(anchors.sort(), knowledge.techniques.map(t => t.id).sort(), locale + ' technique links');
  const gallery = readFileSync(join(dir, 'design/gallery/index.html'), 'utf8');
  const finder = readFileSync(join(dir, 'reference/finder/index.html'), 'utf8');
  for (const row of explorer.techniques) {
    assert(finder.includes(row.title[locale].replaceAll("'", '&#x27;')) || finder.includes(row.title[locale]), locale + ' ' + row.id);
  }
  for (const row of explorer.addons) {
    const article = readFileSync(join(dir, row.article.replace(/\/index$/, ''), 'index.html'), 'utf8');
    assert(article.includes('id=' + row.anchor + ' ') || article.includes('id=' + row.anchor + '>') ||
      article.includes('id="' + row.anchor + '"'), locale + ' missing pack link ' + row.anchor);
    assert.equal(row.file, addons[row.id].file);
    const url = base + prefix + row.download.slice(1);
    assert(gallery.includes('href="' + url + '"') || gallery.includes('href=' + url + ' '), 'missing ' + url);
    for (const asset of [row.screenshot, row.recording].filter(Boolean)) {
      assert(statSync(join(dir, asset)).size > 0, locale + ' ' + asset);
    }
  }
  const seen = new Set();
  for (const page of catalog.pages) {
    const entry = page[locale];
    const url = new URL(entry.url);
    assert(url.pathname.startsWith('/' + prefix), entry.url);
    const target = join('build', url.pathname, 'index.html');
    assert(statSync(target).size > 0, entry.url);
    if (!entry.addons.length) continue;
    const html = readFileSync(target, 'utf8');
    for (const id of entry.addons) {
      const { file, size } = addons[id];
      const href = base + prefix + 'downloads/' + encodeURIComponent(file);
      assert(html.includes('href="' + href + '"') || html.includes('href=' + href + ' '), entry.url + ' missing ' + href);
      assert.equal(statSync(join(dir, 'downloads', file)).size, size, file);
      seen.add(id);
    }
  }
  assert.deepEqual([...seen].sort(), Object.keys(addons).sort(), locale + ' missing downloads');
  console.log(locale, catalog.pages.length, 'indexed pages and', seen.size, 'downloads verified');
  const expected = [];
  const actual = [];
  for (const name of readdirSync(docs, { recursive: true })) {
    if (!/\.mdx?$/.test(name)) continue;
    const source = readFileSync(join(docs, name), 'utf8');
    for (const [, file] of source.matchAll(/<video\b[^>]*\bsrc=\{require\(['"]@site\/static\/(video\/[^'"]+)['"]\)\.default\}/g)) {
      expected.push(base + prefix + file);
    }
  }
  const index = JSON.parse(readFileSync(join(dir, 'search-index.json'), 'utf8'));
  const pages = index[0].documents;
  assert(pages.some(page => page.u === base + prefix), locale + ' home missing from search');
  assert(pages.every(page => page.u.startsWith(base + prefix)), locale + ' search URL');
  const home = readFileSync(join(dir, 'index.html'), 'utf8');
  assert(home.includes('<html lang=' + locale) || home.includes('<html lang="' + locale + '"'), locale);
  for (const language of ['ko', 'en']) {
    assert(home.includes('hreflang=' + language) || home.includes('hreflang="' + language + '"'), language);
  }
  for (const name of readdirSync(dir, { recursive: true })) {
    if (!name.endsWith('.html') || (!prefix && /^en[\\/]/.test(name))) continue;
    const html = readFileSync(join(dir, name), 'utf8');
    for (const [tag] of html.matchAll(/<video\b[^>]*>/g)) {
      const src = tag.match(/\bsrc=["']?([^"'\s>]+)/)?.[1];
      if (!src?.startsWith(base + prefix + 'video/')) continue;
      assert.match(tag, /\bpreload=["']?none\b/);
      actual.push(src);
    }
  }
  assert.deepEqual(actual.sort(), expected.sort(), locale + ' video URLs');
  for (const url of new Set(actual)) {
    const path = url.slice((base + prefix).length);
    assert(readFileSync(join(dir, path)).equals(readFileSync(join('static', path))), url);
  }
  console.log(locale, actual.length, 'video references verified');
}
