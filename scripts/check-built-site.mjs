// Run on the complete Pages output. Both languages must work independently.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { REDIRECTS } from '../src/redirects.mjs';
import { evidenceRecords } from './evidence-records.mjs';

const records = evidenceRecords();
const addons = JSON.parse(readFileSync('src/data/addons.json', 'utf8'));
const releases = JSON.parse(readFileSync('projects/releases.json', 'utf8'));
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
  for (const [id, release] of Object.entries(releases)) {
    const html = readFileSync(join(dir, 'showcase', id, 'index.html'), 'utf8');
    const tag = id + '-v' + release.version;
    for (const file of release.files) {
      const link = 'https://github.com/mcbe-dev/wiki/releases/download/' + tag + '/' + file.name;
      assert.equal(html.split(link).length - 1, 1, locale + ' expected one download for ' + file.name);
    }
  }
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
  let citations = 0;
  for (const page of catalog.pages) {
    const entry = page[locale];
    const url = new URL(entry.url);
    assert(url.pathname.startsWith('/' + prefix), entry.url);
    const target = join('build', url.pathname, 'index.html');
    assert(statSync(target).size > 0, entry.url);
    const html = readFileSync(target, 'utf8');
    const ids = kind => [...html.matchAll(new RegExp('\\bid=["\']?' + kind + '-(\\d+)(?=["\'\\s>])', 'g'))].map(m => m[1]);
    const refs = ids('cite');
    assert.deepEqual(refs, ids('evidence'), entry.url + ' mismatched evidence notes');
    assert.equal(refs.length, new Set(refs).size, entry.url + ' duplicate citations');
    if (refs.length) {
      const mode = html.search(/\bclass=["']?wiki-mode\b/);
      assert(mode > html.indexOf('<h1'), entry.url + ' evidence mode must follow the title');
      const expected = readFileSync(entry.file, 'utf8').split(/\r?\n/).filter(line =>
        line.startsWith('- **[') && line.includes('source-abbreviations.mdx): ')).length;
      assert.equal((html.match(/data-evidence-source=/g) ?? []).length, expected, entry.url + ' rule attributions');
    }
    assert.equal((html.match(/class=["']?wiki-notes__links\b/g) ?? []).length, refs.length, entry.url + ' source count');
    for (const [line, tags] of Object.entries(records[locale][page.id] ?? {})) {
      for (const { raw, image } of Object.values(tags)) {
        if (!raw) continue;
        assert(html.includes('/' + entry.file + '#L' + line), entry.url + ' missing article location');
        assert(html.includes('/' + raw.file + '#L' + raw.line), entry.url + ' missing research location');
        if (image) assert(html.includes(base + prefix + image.slice(1)), entry.url + ' missing screenshot');
      }
    }
    citations += refs.length;
    if (!entry.addons.length) continue;
    for (const id of entry.addons) {
      const { file, size } = addons[id];
      const href = base + prefix + 'downloads/' + encodeURIComponent(file);
      assert(html.includes('href="' + href + '"') || html.includes('href=' + href + ' '), entry.url + ' missing ' + href);
      assert.equal(statSync(join(dir, 'downloads', file)).size, size, file);
      seen.add(id);
    }
  }
  assert.deepEqual([...seen].sort(), Object.keys(addons).sort(), locale + ' missing downloads');
  assert(citations > 0, locale + ' missing evidence references');
  console.log(locale, citations, 'paired evidence references verified');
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
  // The root 404 page must hand English URLs to the English one, which restores the requested URL.
  const notFound = readFileSync(join(dir, '404.html'), 'utf8');
  assert(notFound.includes(prefix ? 'history.replaceState' : "404.html?from="), locale + ' 404 script');
  assert(notFound.includes('<html lang=' + locale) || notFound.includes('<html lang="' + locale + '"'), locale + ' 404 language');
  for (const { from, to } of REDIRECTS) for (const old of [from].flat()) {
    assert(readFileSync(join(dir, old, 'index.html'), 'utf8').includes(base + prefix + to.slice(1)), locale + ' redirect ' + old);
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

// Both languages use the same heading IDs.
const headingIds = file => [...readFileSync(file, 'utf8').matchAll(/<h[2-6]\b[^>]*?\bid=(?:"([^"]*)"|([^\s>]+))/g)].map(m => m[1] ?? m[2]);
let headings = 0;
for (const name of readdirSync('build', { recursive: true })) {
  if (!name.endsWith('.html') || /^en[\\/]/.test(name)) continue;
  const ids = headingIds(join('build', name));
  assert.deepEqual(ids, headingIds(join('build/en', name)), name + ' heading IDs');
  headings += ids.length;
}
console.log(headings, 'heading IDs match');

// React 18 put NUL bytes inside multi-byte characters while rendering pages. They show up as U+FFFD.
let pages = 0;
for (const name of readdirSync('build', { recursive: true })) {
  if (!name.endsWith('.html')) continue;
  const html = readFileSync(join('build', name), 'utf8');
  const at = html.search(/[\0\ufffd]/);
  assert(at < 0, name + ' has a broken character near ' + JSON.stringify(html.slice(Math.max(0, at - 20), at + 20)));
  pages++;
}
console.log(pages, 'pages without broken characters');
