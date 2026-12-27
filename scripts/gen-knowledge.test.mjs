import test from 'node:test';
import assert from 'node:assert/strict';
import { compileKnowledge, loadFields, resolveSource, renderTechniques } from './gen-knowledge.mjs';
import { fields, trials } from './audit-research.mjs';
import { loadRuleData, verdict } from './gen-rules.mjs';

const raw = loadFields();
const data = compileKnowledge(raw);
const claim = id => data.claims.find(c => c.id === 'claim-' + id);
const experiment = id => data.experiments.find(e => e.id === id);

test('every link resolves and every open question has context but no experiment', () => {
  assert.deepEqual(new Set(data.techniques.map(t => t.field)), new Set(Object.keys(fields)));
  assert.deepEqual(new Set(data.techniques.flatMap(t => t.tasks)), new Set(data.tasks.map(t => t.id)));
  const ids = new Set();
  for (const t of data.techniques) {
    for (const id of t.claims) {
      assert.ok(!ids.has(id));
      ids.add(id);
      const c = data.claims.find(item => item.id === id);
      assert.equal(c.technique, t.id);
      assert.ok(c.sources.length && c.sources.every(s => s.line > 0));
      if (c.status === 'open') assert.deepEqual(c.experiments, []);
      else {
        assert.ok(c.experiments.length);
        for (const e of c.experiments) assert.equal(experiment(e).claim, id);
      }
    }
  }
  assert.equal(ids.size, data.claims.length);
  for (const lang of ['ko', 'en']) {
    const page = renderTechniques(data, lang);
    for (const t of data.techniques) assert.ok(page.includes('id="' + t.id + '"'));
    assert.match(page, /collections-and-factory\.mdx#col-34/);
  }
});

test('versions, failed reproductions and simulation stay independent', () => {
  assert.equal(claim('forms-result').status, 'not-reproduced');
  assert.equal(experiment('exp-forms-result').build, '1.26.65.1');
  assert.equal(experiment('exp-forms-retained').build, '1.26.52');
  assert.equal(experiment('exp-forms-read').method, 'native');
  assert.equal(claim('slot-input-result').status, 'simulated');
  assert.equal(experiment('exp-join-time-result').platform, null);
  assert.equal(claim('render-offsets-result').sources.length, 3);
  const original = loadRuleData().flatMap(ch => ch.rules);
  assert.deepEqual(data.rules.map(r => [r.id, r.verdict, r.evidence]),
    original.map(r => [r.id, verdict(r), r.level]));
  assert.equal(data.rules.find(r => r.id === 'COL-34').verdict, 'conflict');
});

test('trial groups preserve row numbers and all statuses, including held and unsupported runs', () => {
  const rawTrials = trials();
  assert.equal(data.trialGroups.length, rawTrials.length);
  for (const t of rawTrials) {
    const group = data.trialGroups.find(g => g.id === t.id);
    assert.deepEqual(group.experiments, Object.keys(t.variants).map(k => t.id + '-' + k));
    for (const [name, variant] of Object.entries(t.variants)) {
      const exp = experiment(t.id + '-' + name);
      assert.equal(exp.file, t.file);
      for (const s of ['observed', 'hold', 'unsupported']) {
        assert.deepEqual(exp.runs.filter(r => r.status === s).map(r => r.row), variant[s]);
      }
    }
  }
  assert.equal(experiment('R152-B').status, 'hold');
  assert.equal(experiment('R181-B').status, 'unsupported');
  assert.equal(experiment('R101-A').runs[0].build, '1.26.71.1');
});

test('schema and references reject invalid records before publication', () => {
  const invalid = (change, match) => {
    const item = structuredClone(raw.basics[0]);
    const rows = [item];
    change(item, rows);
    assert.throws(() => compileKnowledge({ basics: rows }), match);
  };
  invalid(t => { t.title.en = '  '; }, /pattern/);
  invalid(t => { t.claims[1].experiment = t.claims[0].experiment; }, /boolean schema/);
  invalid(t => { t.claims[0].experiment.method = 'simulation'; }, /invalid simulation verdict/);
  invalid(t => { t.claims[0].sources[0].file = 'docs/../secret.json'; }, /pattern/);
  invalid(t => { t.claims[0].experiment.build = 'recent'; }, /pattern/);
  invalid((t, rows) => rows.push(t), /Duplicate ID/);
  invalid(t => { t.claims.push(t.claims[0]); }, /Duplicate ID/);
  invalid(t => { t.page = 'guides/nonexistent'; }, /invalid page/);
  for (const key of ['rules', 'addons', 'trials', 'tasks']) {
    invalid(t => { t[key] = ['missing']; }, /unknown .* reference/);
  }
});

test('moving a cited line is safe, losing or duplicating it requires review', () => {
  const source = { file: 'docs/test.mdx', find: 'fact' };
  const resolve = rows => resolveSource(source, new Map([[source.file, rows]]));
  assert.equal(resolve(['a', 'a fact']).line, 2);
  assert.throws(() => resolve(['a']), /0 matches/);
  assert.throws(() => resolve(['fact', 'fact']), /2 matches/);
});
