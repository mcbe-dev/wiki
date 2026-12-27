import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { compile } from '@mdx-js/mdx';
import gfm from 'remark-gfm';
import { MARKS } from './page-checks.mjs';
import remarkEvidence, { evidenceTags, remarkEvidenceHeadings } from '../src/plugins/remark-evidence.mjs';

const options = { roots: { ko: path.resolve('docs'), en: path.resolve('i18n/en/docusaurus-plugin-content-docs/current') } };
const props = node => Object.fromEntries(node.attributes.map(a => [a.name, a.value]));
const collect = node => [node, ...(node.children ?? []).flatMap(collect)];

async function render(value, lang = 'ko', page = 'sample') {
  let toc, nodes;
  const capture = fn => () => tree => { fn(tree); };
  await compile({ path: path.join(options.roots[lang], page + '.mdx'), value }, {
    remarkPlugins: [gfm, [remarkEvidenceHeadings, options],
      capture(tree => { toc = structuredClone(tree.children.filter(c => c.type === 'heading')); }),
      [remarkEvidence, options], capture(tree => { nodes = collect(tree); })],
  });
  return {
    toc, nodes,
    refs: nodes.filter(n => n.name === 'EvidenceRef').map(props),
    notes: nodes.filter(n => n.name === 'EvidenceNotes').map(n => JSON.parse(props(n).records)),
  };
}

test('only exact complete legend tokens in inline code become evidence', () => {
  for (const lang of ['ko', 'en']) for (const tag of MARKS[lang]) {
    assert.deepEqual(evidenceTags({ type: 'inlineCode', value: '{' + tag + '}' }, lang), [tag]);
  }
  for (const value of ['{}', '{실측, unknown}', 'x {실측}', '{실측:1}', '{code}']) {
    assert.equal(evidenceTags({ type: 'inlineCode', value }, 'ko'), undefined);
  }
});

test('markers attach after punctuation without touching code, links or examples', async () => {
  const { refs, notes, nodes } = await render([
    '블록 `bone_visibility` `{실측}`. 값 `{코드(바이너리), 추론}`.',
    '[`{실측}`](./test) `{}`', '', '```text', '`{코드}`', '```',
  ].join('\n'));
  assert.deepEqual(refs.map(r => r.warning), ['', '추론']);
  assert.equal(notes.flat()[0].excerpt, '블록 bone_visibility.');
  assert.equal(notes.flat()[1].label, '코드(바이너리) · 추론');
  assert.deepEqual(nodes.filter(n => n.type === 'inlineCode').map(n => n.value), ['bone_visibility', '{실측}', '{}']);
  assert.equal(nodes.filter(n => n.type === 'code').length, 1);
});

test('preserve marked heading links but omit the code token from navigation', async () => {
  const { toc, refs } = await render('## Source `{code}`\n\n- Text `{conflict}`\n\n| Note |\n| --- |\n| Test `{unverified}` |', 'en');
  assert.equal(toc[0].data.hProperties.id, 'source-code');
  assert(!toc[0].children.some(c => c.type === 'inlineCode'));
  assert.deepEqual(refs.map(r => r.n), ['1', '2', '3']);
  assert.deepEqual(refs.map(r => r.warning), ['', 'conflict', 'unverified']);
});

test('definitions in the legend have no footnotes', async () => {
  const { notes, nodes } = await render('| 표기 |\n| --- |\n| `{실측}` |', 'ko', 'index');
  assert.equal(notes.length, 0);
  assert(nodes.some(n => n.type === 'text' && n.value === '실측'));
});

test('split by section without restarting the page sequence or adding empty panels', async () => {
  const { nodes, notes } = await render('Intro `{실측}`\n\n## A\n\n## B\n\n- X `{코드}`\n- Y `{바닐라}`');
  assert.deepEqual(notes.map(group => group.map(n => n.n)), [[1], [2, 3]]);
  assert.equal(nodes.filter(n => n.name === 'EvidenceMode').length, 1);
  assert(!(await render('`{"foo":true}`')).nodes.some(n => n.name === 'EvidenceMode'));
});
