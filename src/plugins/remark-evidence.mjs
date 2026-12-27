import path from 'node:path';
import { MARKS, headingsOf } from '../../scripts/page-checks.mjs';

const caution = new Set(['추론', '미검증', '충돌', '실측 필요', '단일 보고',
  'inferred', 'unverified', 'conflict', 'needs measurement', 'single report']);
const skip = new Set(['code', 'link', 'linkReference', 'html', 'mdxjsEsm', 'mdxFlowExpression', 'mdxTextExpression']);

function documentInfo(file, roots) {
  if (!file.path) return;
  for (const [lang, root] of Object.entries(roots)) {
    const rel = path.relative(root, file.path);
    if (!rel.startsWith('..') && !path.isAbsolute(rel) && /\.mdx?$/.test(rel)) {
      return { lang, page: rel.replaceAll('\\', '/').replace(/\.mdx?$/, '') };
    }
  }
}

export function evidenceTags(node, lang) {
  if (node.type !== 'inlineCode') return;
  const match = /^(?:\{|&#123;)([^{}]+)(?:\}|&#125;)$/.exec(node.value);
  if (!match) return;
  const tags = match[1].split(',').map(t => t.trim());
  if (tags.every(t => MARKS[lang].includes(t))) return tags;
}

// Keep marker text out of the TOC, but retain the original English slug in
// both languages. Restore the nodes after Docusaurus has collected the TOC.
export function remarkEvidenceHeadings({ roots }) {
  return (tree, file) => {
    const doc = documentInfo(file, roots);
    if (!doc) return;
    let ids;
    function visit(node) {
      if (node.type === 'heading' && node.children.some(c => evidenceTags(c, doc.lang))) {
        const data = node.data ??= {};
        if (!data.hProperties?.id) {
          ids ??= new Map(headingsOf(String(file.value)).map(h => [h.line, h.id]));
          const id = ids.get(node.position.start.line);
          if (!id) throw Error('Missing original heading ID in ' + file.path);
          data.hProperties = { ...data.hProperties, id };
        }
        data.evidenceHeading = node.children;
        node.children = node.children.filter(c => !evidenceTags(c, doc.lang));
      }
      node.children?.forEach(visit);
    }
    visit(tree);
  };
}

const jsx = (name, props, flow = false) => ({
  type: flow ? 'mdxJsxFlowElement' : 'mdxJsxTextElement',
  name, children: [],
  attributes: Object.entries(props).map(([name, value]) => ({ type: 'mdxJsxAttribute', name, value: String(value) })),
});

function plain(node) {
  if (node.name === 'EvidenceRef') return '';
  return node.value ?? node.children?.map(plain).join('') ?? '';
}

function preview(text) {
  const chars = Array.from(text);
  if (chars.length <= 74) return text;
  const start = chars.slice(0, 74).join('');
  const cut = start.lastIndexOf(' ');
  return (cut >= 48 ? start.slice(0, cut) : start) + '…';
}

// Keep generated rule attributions as real MDX children, including source
// links, code and rule references. Handwritten text following a mark stays put.
function takeAttribution(items, index, n) {
  const tail = items.slice(index + 1);
  if (tail[0]?.type !== 'text' || tail.at(-1)?.type !== 'text' ||
    !/^\s*\((?:출처|Source): .+\)$/.test(tail.map(plain).join(''))) return;
  items.splice(index + 1);
  tail[0].value = tail[0].value.replace(/^\s*\(/, '');
  tail.at(-1).value = tail.at(-1).value.slice(0, -1);
  return { ...jsx('span', { 'data-evidence-source': n }, true), children: tail };
}

export default function remarkEvidence({ roots, records, commit }) {
  return (tree, file) => {
    const doc = documentInfo(file, roots);
    if (!doc) return;
    const { lang, page } = doc;
    let count = 0;
    const notes = [];
    let attributions = [];
    function visit(node, rowName = '') {
      if (!node.children || skip.has(node.type)) return;
      if (node.type === 'tableRow') rowName = plain(node.children[0]);
      if (node.data?.evidenceHeading) {
        node.children = node.data.evidenceHeading;
        delete node.data.evidenceHeading;
      }
      const items = node.children;
      let start = 0;
      for (const [i, child] of items.entries()) {
        const tags = evidenceTags(child, lang);
        if (!tags) {
          visit(child, rowName);
          continue;
        }
        const label = tags.join(' · ');
        // The glossary and home table explain the labels themselves.
        if (page === 'index' || page === 'basics/glossary') {
          items[i] = { type: 'text', value: label };
          continue;
        }
        const prev = items[i - 1], next = items[i + 1];
        if (prev?.type === 'text') prev.value = prev.value.trimEnd();
        // Move terminal punctuation ahead of the superscript.
        if (next?.type === 'text' && /^[.,!?。](?:\s|$)/.test(next.value)) {
          const punctuation = next.value[0];
          next.value = next.value.slice(1);
          if (prev?.type === 'text') prev.value += punctuation;
          else items.splice(i, 0, {type: 'text', value: punctuation});
        }
        const index = items[i] === child ? i : i + 1;
        const text = items.slice(start, index).map(plain).join('').trim().replace(/\s+/g, ' ');
        const column = node.type === 'tableCell' && items.length === 1;
        const excerpt = preview((column ? rowName : text).replace(/^\[[A-Z]{1,5}-\d{2,3}\]\s*/, ''));
        const n = ++count;
        const line = child.position.start.line;
        const details = records?.[lang]?.[page]?.[line]?.[tags.join(', ')];
        const id = items[0]?.type === 'strong' && /^\[([A-Z]{1,5}-\d{2,3})\]$/.exec(plain(items[0]))?.[1];
        const rule = id ? records?.rules[id] : undefined;
        const attribution = rule && takeAttribution(items, index, n);
        if (attribution) attributions.push(attribution);
        notes.push({ n, label, excerpt, line, rule, ...details });
        items[index] = jsx('EvidenceRef', { n, label, ...(column ? { column: 'true' } : {}), warning: tags.filter(t => caution.has(t)).join(' · ') });
        start = index + 1;
      }
    }
    const fileName = path.relative(path.dirname(roots.ko), file.path).replaceAll('\\', '/');
    const blocks = [];
    function flush() {
      if (!notes.length) return;
      const panel = jsx('EvidenceNotes', { records: JSON.stringify(notes), fileName, commit: commit ?? 'main' }, true);
      panel.children = attributions;
      attributions = [];
      blocks.push(panel);
      notes.length = 0;
    }
    for (const block of tree.children) {
      // Leave a legacy Korean anchor immediately adjacent to the heading it aliases.
      if (block.type === 'heading' || (block.name === 'span' && block.attributes?.some(a => a.value === 'rule-anchor'))) flush();
      visit(block);
      blocks.push(block);
    }
    if (!count) return;
    flush();
    // Docusaurus wraps an explicit Markdown H1 in a JSX header before this pass.
    const title = blocks.findIndex(b => b.name === 'header' || (b.type === 'heading' && b.depth === 1));
    blocks.splice(title + 1, 0, jsx('EvidenceMode', {}, true));
    tree.children = blocks;
  };
}
