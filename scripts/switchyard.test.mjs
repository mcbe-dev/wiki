import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { unzipSync } from 'fflate';
import { switchyardFiles, writeSwitchyard } from '../trials/addon-runtime/switchyard.mjs';

const log = JSON.parse(readFileSync('trials/addon-runtime/results/switchyard.json'));
const rounds = log.rows.map((row) => Object.fromEntries(log.columns.map((k, i) => [k, row[i]])));
const pair = (n) => rounds.slice(n - 1, n + 1);
const pick = (row) => row.contact.filter((x) => x[0] > row.hurt.at(-1)[0]).map((v) => v[1]);
const bp = 'behavior_packs/switchyard/',
  rp = 'resource_packs/switchyard/';
const data = (bundle, path) => JSON.parse(bundle.get(bp + path));
const actor = (bundle, id) => data(bundle, 'entities/' + id + '.json')['minecraft:entity'];
const demo = switchyardFiles(),
  lab = switchyardFiles('lab');

test('actual sentry contact and incoming hits have distinct roles in all 60 rounds', () => {
  assert.equal(rounds.length, 60);
  assert.equal(rounds.flatMap((r) => r.requests).length, 132);
  assert.equal(rounds.flatMap((r) => r.hurt).length, 122);
  assert.equal(rounds.flatMap((r) => r.contact).length, 293);
  assert.ok(rounds.every((r) => r.requests.every((x) => x[2] === true)));
  for (const [i, r] of rounds.entries()) {
    assert.equal(r.round, i + 1);
    assert.ok(r.hurt.every(([t, s, n]) => n === 1 && r.requests.some(([at, who]) => at === t && who === s)));
    assert.ok(
      r.contact.length > 0 && r.contact.every(([t, s, n]) => n === 2 && t > 0 && ['A', 'B'].includes(s)),
    );
    assert.ok(lab.has(bp + 'entities/sentry_' + r.variant + '.json'));
  }
  const inputs = log.commands.flatMap((q) => q.slice('series '.length).split(','));
  assert.deepEqual(
    inputs,
    rounds.map((r) =>
      [
        r.variant,
        r.requests
          .map((v) => v[1])
          .join('')
          .toLowerCase(),
        r.spacing,
        r.melee,
      ].join(':'),
    ),
  );
});
test('while melee is live the baseline and static eligibility keep the original attacker', () => {
  for (const r of [...pair(7), ...pair(9)]) {
    assert.equal(r.melee, 'early');
    assert.equal(r.spacing, 38);
    assert.ok(pick(r).length > 0);
    assert.ok(pick(r).every((x) => x === r.hurt[0][1]));
  }
  for (const r of pair(13)) {
    assert.equal(r.variant, 'mark');
    assert.deepEqual(pick(r), []);
    assert.ok(r.signals.some(([t, e]) => e === 'lost' && t > 38));
  }
  for (const r of [...pair(1), ...pair(3), ...pair(5), ...pair(11), ...pair(15), ...pair(17)]) {
    assert.ok(pick(r).length);
    assert.ok(pick(r).every((x) => x === r.hurt[1][1]));
  }
});
test('inline resets follow the last confirmed attacker across alternating and short sequences', () => {
  const shifted = rounds.filter((r) => r.variant === 'inline' && r.hurt.length >= 2);
  assert.equal(shifted.length, 14);
  assert.equal(shifted.flatMap(pick).length, 50);
  for (const r of shifted) {
    assert.ok(pick(r).length && pick(r).every((x) => x === r.hurt.at(-1)[1]));
  }
  for (const r of pair(25)) {
    assert.equal(r.hurt.length, 4);
    for (const [i, [t, v]] of r.hurt.entries()) {
      const stop = r.hurt[i + 1]?.[0] ?? Infinity;
      const recipients = r.contact.filter((x) => t < x[0] && x[0] < stop).map((x) => x[1]);
      assert.deepEqual([...new Set(recipients)], [v]);
    }
  }
  for (const r of rounds.filter((r) => r.spacing < 10)) assert.equal(r.hurt.length, 1);
  for (const r of [...pair(41), ...pair(43)]) assert.equal(r.hurt.length, 2);
});
test('adding melee after the damage is an independent variable', () => {
  for (const r of rounds.slice(48)) {
    assert.equal(r.variant, 'plain');
    assert.equal(r.spacing, 38);
    const who = r.hurt[Number(r.melee) < 60 ? 1 : 0][1];
    assert.ok(pick(r).length);
    assert.deepEqual([...new Set(pick(r))], [who]);
  }
  assert.deepEqual(
    [...pair(53), ...pair(55)].map((r) => r.melee),
    ['59', '59', '60', '60'],
  );
});
test('article uses the exact group sequence and damage sensor in the script-free pack', () => {
  const example = JSON.parse(
    readFileSync('src/examples/Switchyard.mdx', 'utf8').split('```json')[1].split('```')[0],
  );
  const last = actor(demo, 'sentinel_last'),
    first = actor(demo, 'sentinel_first'),
    measured = actor(lab, 'sentry_inline');
  assert.deepEqual(last.component_groups, example.component_groups);
  assert.deepEqual(last.events, example.events);
  assert.deepEqual(last.components['minecraft:damage_sensor'], example.components['minecraft:damage_sensor']);
  assert.deepEqual(last.events['aw:reconsider'], measured.events['aw:leave']);
  assert.deepEqual(last.component_groups['aw:react'], measured.component_groups['aw:react']);
  assert.deepEqual(
    first.components['minecraft:behavior.melee_attack'],
    last.components['minecraft:behavior.melee_attack'],
  );
  assert.deepEqual(
    first.components['minecraft:behavior.hurt_by_target'],
    last.component_groups['aw:react']['minecraft:behavior.hurt_by_target'],
  );
  assert.ok(!last.components['minecraft:behavior.hurt_by_target']);
  assert.deepEqual(
    data(demo, 'manifest.json').modules.map((m) => m.type),
    ['data'],
  );
});
test('both sides of the control and the isolated cleanup ship without instrumentation', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'sentry-drill-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const name = join(folder, 'sentry.mcaddon');
  assert.throws(() => writeSwitchyard(name, 'lab'), /lab worlds/);
  writeSwitchyard(name);
  assert.throws(() => writeSwitchyard(name), { code: 'EEXIST' });
  const z = unzipSync(readFileSync(name));
  assert.equal(Object.keys(z).length, demo.size - 2);
  for (const [file, bytes] of demo) {
    if (!file.includes('/')) continue;
    assert.deepEqual(Buffer.from(z[file.replace(bp, 'SentryBP/').replace(rp, 'SentryRP/')]), bytes);
  }
  const fn = (n) =>
    demo
      .get(bp + 'functions/switchyard/' + n + '.mcfunction')
      .toString()
      .trim();
  assert.equal(fn('clear'), 'kill @e[family=aw_drill,r=24]');
  for (const who of ['orange', 'cyan'])
    assert.ok(fn(who).includes('entity_attack entity @e[type=aw:striker_' + who + ',r=24,c=1]'));
  for (const m of ['first', 'last']) assert.ok(fn(m).includes('summon aw:sentinel_' + m));
});
test('script-free pack confirms both attack orders and separates survival difficulty', () => {
  const { runs, difficulty } = log.demo;
  assert.deepEqual(
    difficulty.map((x) => x[1]),
    [2, 0],
  );
  const marks = [];
  for (const r of runs) {
    assert.equal(r.sentryHurt.length, 2);
    const [first, second] = r.sentryHurt;
    let after = [],
      before = [],
      prior = r.spawn;
    if (r.input === 'PB') {
      assert.ok(r.spawn < r.emptyHand && r.emptyHand < first);
      assert.equal(difficulty.findLast((x) => x[0] < r.spawn)[1], r.difficulty);
    }
    assert.ok(r.spawn < first && first < second && second < r.end);
    for (const [swing, hurt, victim] of r.contact) {
      assert.ok(prior < swing && first < swing && swing < hurt && hurt < r.end);
      assert.equal(swing < second, hurt < second);
      prior = hurt;
      (hurt < second ? before : after).push(victim);
    }
    assert.ok(after.length);
    const peaceful = r.difficulty === 0;
    assert.deepEqual([...new Set(before)], peaceful ? [] : [r.input[0]]);
    assert.deepEqual([...new Set(after)], [peaceful || r.mode === 'last' ? r.input[1] : r.input[0]]);
    marks.push([r.mode, r.input, before.length, after.length]);
  }
  assert.deepEqual(marks, [
    ['first', 'AB', 26, 5],
    ['first', 'BA', 5, 5],
    ['last', 'AB', 49, 5],
    ['last', 'BA', 51, 48],
    ['first', 'PB', 7, 6],
    ['last', 'PB', 4, 4],
    ['first', 'PB', 0, 20],
    ['last', 'PB', 0, 17],
  ]);
});
test('screens cover both sentries with mobs in both orders and the survival control', () => {
  const root = 'static/img/design/addon-runtime/switchyard/';
  const files = [];
  for (const m of ['first', 'last']) {
    for (const seq of ['ab', 'ba'])
      for (const phase of [0, 1, 2]) files.push('swf-' + m + '-' + seq + '-' + phase);
    for (const diff of ['swg', 'swq'])
      for (const phase of ['aim', 'p', 'cyan']) files.push(diff + '-' + m + '-' + phase);
  }
  for (const name of files) {
    const bytes = readFileSync(root + name + '.png');
    assert.equal(bytes.toString('ascii', 1, 4), 'PNG');
    assert.equal(bytes.readUInt32BE(16), 1040);
    assert.ok(bytes.readUInt32BE(20) > 500);
  }
});
