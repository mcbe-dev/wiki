// A checkout and the published site share one bilingual lookup table.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import matter from 'gray-matter';
import { DOCS, REPO } from './gen-rules.mjs';
import { addonIds } from './build-addons.mjs';
import { walk } from './lib.mjs';
import { stripCode } from './page-checks.mjs';

const site = 'https://wiki.mcbe.dev/';
const languages = ['ko', 'en'];

export function downloadIds(text) {
  const body = stripCode(text.replaceAll('\r', '')).replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  return [...new Set(Array.from(body.matchAll(/<AddonDownload\b[^>]*?\bid\s*=\s*["']([^"']+)["']/g), m => m[1]))].sort();
}

export function route(id, lang) {
  const slug = id.replace(/(^|\/)index$/, '');
  return (lang === 'en' ? 'en/' : '') + (slug ? slug + '/' : '');
}

export function catalogErrors(ids, pages, indexes) {
  const errors = [];
  for (const lang of languages) {
    const found = new Set(pages.flatMap(p => p[lang].addons));
    for (const id of ids) {
      if (!found.has(id)) errors.push(lang + ': missing AddonDownload for ' + id);
      if (!indexes[lang].includes('`' + id + '`')) errors.push(lang + ': missing ' + id + ' in design/index.mdx');
    }
    for (const id of found) if (!ids.includes(id)) errors.push(lang + ': unknown AddonDownload ' + id);
  }
  for (const p of pages) {
    if (p.ko.addons.join() !== p.en.addons.join()) errors.push(p.id + ': translated download IDs differ');
  }
  return errors;
}

export function planAI() {
  const pages = [];
  const indexes = {};
  for (const file of walk(DOCS.ko)) {
    const rel = path.relative(DOCS.ko, file).replaceAll('\\', '/');
    const id = rel.replace(/\.mdx?$/, '');
    const page = { id };
    for (const lang of languages) {
      const source = path.join(DOCS[lang], rel);
      const { data, content } = matter(fs.readFileSync(source, 'utf8'));
      if (id === 'design/index') indexes[lang] = content;
      page[lang] = {
        title: data.title, description: data.description, url: site + route(id, lang),
        file: path.relative(REPO, source).replaceAll('\\', '/'),
        sources: data.sources ?? [], addons: downloadIds(content),
      };
    }
    pages.push(page);
  }
  const errors = catalogErrors(addonIds(path.join(REPO, 'addons')), pages, indexes);
  const json = '{"schemaVersion":1,"pages":[\n' + pages.map(p => JSON.stringify(p)).join(',\n') + '\n]}\n';
  const lines = [
    '# MCBE Dev Wiki',
    '',
    '> Minecraft Bedrock add-ons, UI, rendering, Script API and servers. Korean originals and English translations.',
    '',
    '- [Bilingual document index](' + site + 'ai/index.json) lists page IDs, descriptions, URLs, repository files, source IDs and downloadable add-ons.',
    '- [Symptoms](' + site + 'ai/problems.json) links reproduction steps and fixes to findings and rules.',
    '- [Search catalog](' + site + 'ai/catalog.json) lists implementation options, related evidence and add-on downloads. Filter recorded builds separately from manifest minimums.',
    '- [Technique evidence](' + site + 'ai/knowledge.json) connects claims, versions, open questions, rules and trial results. Join technique.page to the document index. A trial marked hold or unsupported provides no observation.',
    '- [Repository](https://github.com/mcbe-dev/wiki) includes rules/*.json, sources/, addons/, trials/ and native-notes/.',
    '',
    'Start with a task guide. Check the target build, platform and server type before applying a result. Read the verdict separately from the evidence. A measurement can conflict with another observation. A simulation cannot establish client timing. Treat schema notation and fragments as partial examples.',
  ];
  for (const lang of languages) {
    const link = p => '- [' + p[lang].title + '](' + p[lang].url + ')';
    lines.push('', lang === 'ko' ? '## 한국어' : '## English', '');
    for (const id of ['index', 'guides/index', 'showcase/index', 'design/index', 'reference/finder', 'design/gallery', 'reference/techniques', 'reference/rules', 'json-ui/conflicts', 'reference/sources']) {
      lines.push(link(pages.find(p => p.id === id)));
    }
    lines.push('', lang === 'ko' ? '## 작업 가이드' : '## Task guides', '');
    lines.push(...pages.filter(p => p.id.startsWith('guides/') && p.id !== 'guides/index').map(link));
  }
  return { errors, files: new Map([['static/ai/index.json', json], ['static/llms.txt', lines.join('\n') + '\n']]) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { errors, files } = planAI();
  if (errors.length) throw new Error(errors.join('\n'));
  for (const [file, text] of files) {
    const target = path.join(REPO, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
    console.log('wrote ' + file);
  }
}
