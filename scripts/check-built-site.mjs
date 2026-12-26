// Run on the complete Pages output. Both languages must work independently.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { REDIRECTS } from '../src/redirects.mjs';

const base = process.env.BASE_URL ?? '/';
for (const [locale, docs, prefix] of [
  ['ko', 'docs', ''],
  ['en', 'i18n/en/docusaurus-plugin-content-docs/current', 'en/'],
]) {
  const dir = join('build', prefix);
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
