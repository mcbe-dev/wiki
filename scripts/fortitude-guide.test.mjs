import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const trial = 'trials/addon-runtime/';
const { primary } = JSON.parse(read(trial + 'results/fortitude.json'));
const rows = primary.filter(r => r[1] === 'row')
  .map(([, , group, id, kind, cause, initial, hits, events]) => ({
    group, id, kind, cause, initial, hits, died: events.some(e => e[1] === 'die'),
    damage: events.find(e => e[1] === 'before')?.[3]
  }));
const docs = ['docs/', 'i18n/en/docusaurus-plugin-content-docs/current/']
  .map(root => read(root + 'scripting/events.mdx'));

test('Fortitude shows the tested listener and the same ten boundaries in both languages', () => {
  const example = read('src/examples/Fortitude.mdx').trim();
  assert.equal(example, '```js\n' + read(trial + 'fortitude-hit.js').trim() + '\n```');
  const order = ['bare', 'low', 'iron', 'diamond', 'resist', 'both', 'absorb', 'cut', 'half', 'armorres'];
  const expected = order.map(kind => {
    const cases = rows.filter(r => r.kind === kind && r.cause === 'none');
    const probe = cases.find(r => r.group === 2 && r.hits[0][1] === 10);
    const edges = cases.filter(r => r.group === 3);
    const repeated = cases.find(r => r.group === 5);
    assert.equal(edges.length, 6);
    const survived = Math.min(...edges.map(r => r.hits[0][1]));
    for (const died of [false, true]) {
      const inputs = edges.filter(r => r.died === died).map(r => r.hits[0][1]);
      assert.deepEqual(inputs, Array(3).fill(survived + Number(died)), kind);
    }
    assert.ok(repeated.died);
    repeated.hits.forEach(([tick, input, cancel], i) =>
      assert.deepEqual([tick, input, cancel], [10 * i, 10, false]));
    return [String(+probe.damage.toFixed(3)), String(+(probe.initial[0] * 10 / probe.damage).toFixed(2)),
      survived + ' → ' + (survived + 1), String(repeated.hits.length)];
  });
  for (const doc of docs) {
    const section = doc.split("import Fortitude from '@site/src/examples/Fortitude.mdx';")[1].split('<Fortitude />')[0];
    const table = section.split('\n').filter(line => line.startsWith('| ')).slice(2);
    assert.deepEqual(table.map(line => line.split('|').slice(2, -1).map(s => s.trim())), expected);
  }
});

test('The documented defense formula fits the 72 measured armor cases with cause none', () => {
  const settings = { iron: [6, 0, 1], diamond: [20, 8, 1], armorres: [6, 0, 0.6] };
  const counts = { iron: 0, diamond: 0, armorres: 0 };
  for (const r of rows) {
    if (![10, 11].includes(r.group) || !Object.hasOwn(settings, r.kind)) continue;
    const [armor, toughness, scale] = settings[r.kind];
    const [[, input, canceled]] = r.hits;
    assert.equal(r.cause, 'none');
    assert.equal(canceled, false);
    const defense = Math.min(20, Math.max(armor / 5, armor - 4 * input / (toughness + 8)));
    const calculated = input * (1 - defense / 25) * scale;
    assert.ok(Math.abs(calculated - r.damage) < 0.00001, 'row ' + r.id);
    counts[r.kind]++;
  }
  assert.deepEqual(counts, { iron: 18, diamond: 36, armorres: 18 });
});
