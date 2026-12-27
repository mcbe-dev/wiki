import test from 'node:test';
import assert from 'node:assert/strict';
import { compileKnowledge } from './gen-knowledge.mjs';
import { fieldOf, scanPage, signal, trials, generate } from './audit-research.mjs';

const scan = (id, text) => scanPage({id, ko: {title:'test', sources:['ms-learn'], addons:[]}}, text, '');

test('measurement, limits and disagreement coexist without implying a native result', () => {
  const tags = signal('Windows 1.26.71.1 `{코드, 실측}` 모바일 미확인 `{충돌}`');
  for (const key of ['code','measured','platform','version','review','conflict']) assert.ok(tags.includes(key));
  assert.ok(!tags.includes('nativeRef'));
  assert.deepEqual(signal('블록 충돌 상자 `{실측 필요}`'), ['review']);
  assert.ok(signal('NB-909 `{코드(바이너리)}`').includes('nativeRef'));
});

test('skip front matter, fenced examples, headings and duplicated rule bullets', () => {
  const text = ['---','title: 미확인','---','## 미확인','```text','미검증','```',
    '- **[COL-34]** `{충돌}`', '아직 미확인 `{실측}`'].join('\n');
  const result = scan('content/items', text);
  assert.deepEqual(result.gaps.map(g=>g.line), [9]);
  assert.equal(result.conflicts.length, 0);
  assert.deepEqual(result.info.rows.measured, [9]);
  assert.deepEqual(result.info.official, ['ms-learn']);
  for (const id of ['content/reference/features-4','reference/rules/items','index']) assert.equal(scan(id,text).gaps.length,0);
});

test('field mapping distinguishes examples and topic pages', () => {
  assert.equal(fieldOf('content/reference/entity-goals-2'), 'entities');
  assert.equal(fieldOf('guides/server-custom-blocks-items'), 'server');
  assert.equal(fieldOf('guides/custom-block-addon'), 'blocks');
  assert.equal(fieldOf('design/particle-contact'), 'particles');
});

test('runtime audit keeps holds, negative observations and unsupported variants separate', () => {
  const records = trials();
  assert.equal(records.length, 90);
  const test = id => records.find(t=>t.id===id);
  assert.ok(test('R187').observed && test('R187').needsField);
  assert.ok(test('R181').unsupported && !test('R181').hold);
  assert.equal(test('R152').variants.B.hold.length, 3);
  assert.equal(test('R140').variants.E.hold.length, 3);
  for (const t of records) {
    assert.equal(t.static.text.length > 0, true);
    assert.equal(t.observed+t.hold+t.unsupported, Object.keys(t.variants).length*3);
  }
});

test('every priority has an existing source and every page has an audit entry', () => {
  const result = generate();
  const rows = key => JSON.parse(result.get('research/'+key+'.json'));
  assert.ok(rows('research-backlog').every(t=>t.sources.length && t.sources.every(s=>s.line>0)));
  const ids = rows('coverage').map(p=>p.id);
  assert.equal(ids.length,new Set(ids).size);
  assert.ok(rows('verification-gaps').every(g=>ids.includes(g.id)));
  const { claims, excluded } = compileKnowledge();
  for (const g of rows('verification-gaps').filter(row => row.tags.includes('measured'))) {
    const matches = ref => ref.file === 'docs/' + g.id + '.mdx' && ref.line === g.line;
    const covered = claims.some(c => c.status !== 'open' && c.sources.some(matches));
    assert.notEqual(covered, excluded.some(matches), g.id + ':' + g.line + ' needs a claim or a documented exclusion');
  }
  for (const id of rows('conflicts').rules) {
    assert.equal(rows('rules').find(r=>r.id===id).verdict,'conflict');
  }
});
