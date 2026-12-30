import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { unzipSync } from 'fflate';
import { pactFiles, writePact } from '../trials/addon-runtime/pact.mjs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const d = JSON.parse(read('trials/addon-runtime/results/pact.json'));
const bp = 'behavior_packs/pact/';
const rp = 'resource_packs/pact/';
const actor = (p, name) => JSON.parse(p.get(bp + 'entities/pact_' + name + '.json'))['minecraft:entity'];
const command = (p, key) =>
  p
    .get(bp + 'functions/pact/' + key + '.mcfunction')
    .toString()
    .trim()
    .split('\n');
const demo = pactFiles();

test('Pact pairs the two packs and keeps instrumentation out of the download', (t) => {
  const uuids = new Set();
  for (const mode of ['lab', 'timing', 'hold', 'demo']) {
    const p = pactFiles(mode);
    for (const side of [bp, rp]) {
      const manifest = JSON.parse(p.get(side + 'manifest.json'));
      assert.deepEqual(manifest.header.min_engine_version, [1, 26, 70]);
      assert.deepEqual(JSON.parse(p.get('world_' + side.split('/')[0] + '.json')), [
        { pack_id: manifest.header.uuid, version: manifest.header.version },
      ]);
      for (const m of [manifest.header, ...manifest.modules]) {
        assert.ok(!uuids.has(m.uuid));
        uuids.add(m.uuid);
      }
    }
    const m = JSON.parse(p.get(bp + 'manifest.json'));
    assert.ok(m.dependencies.some((d) => d.uuid === JSON.parse(p.get(rp + 'manifest.json')).header.uuid));
    assert.equal(
      m.modules.some((m) => m.type === 'script'),
      mode !== 'demo',
    );
    if (mode !== 'demo')
      assert.equal(
        p.get(bp + 'scripts/main.js').toString(),
        read('trials/addon-runtime/pact-' + mode + '.js').replaceAll('\r\n', '\n'),
      );
  }
  const dir = mkdtempSync(join(tmpdir(), 'pact-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const f = join(dir, 'PactPair.mcaddon');
  assert.throws(() => writePact(f, 'hold'));
  writePact(f);
  assert.throws(() => writePact(f));
  const z = unzipSync(readFileSync(f));
  assert.equal(Object.keys(z).length, 20);
  for (const [key, b] of demo)
    if (key.includes('/')) assert.ok(b.equals(z[key.replace(bp, 'PactBP/').replace(rp, 'PactRP/')]));
});
test('Both sides use rival targets, symmetric hold checks and complementary hit and block filters', () => {
  const hold = pactFiles('hold'),
    timing = pactFiles('timing');
  for (const [k, b] of demo)
    if (k.includes('/') && !k.endsWith('manifest.json')) assert.ok(b.equals(hold.get(k)), k);
  for (const name of ['amber', 'blue']) {
    const a = actor(demo, name),
      rival = name === 'amber' ? 'aw_blue' : 'aw_amber';
    const [lit, off] = a.components['minecraft:environment_sensor'].triggers;
    assert.deepEqual(lit.filters.all_of[1].all_of, [
      { test: 'has_target', subject: 'self', value: true },
      { test: 'is_family', subject: 'target', value: rival },
    ]);
    assert.deepEqual(lit.filters.all_of[1], off.filters.all_of[1].none_of[0]);
    for (const tr of [lit, off])
      assert.equal(a.events[tr.event].set_property['aw:focus'], !tr.filters.all_of[0].value);
    const [deny, allow] = a.components['minecraft:damage_sensor'].triggers;
    assert.deepEqual(
      [deny, allow].map((t) => [t.cause, t.deals_damage]),
      [
        ['entity_attack', 'no'],
        ['entity_attack', 'yes'],
      ],
    );
    const [family, condition] = allow.on_damage.filters.all_of;
    assert.deepEqual(family, { test: 'is_family', subject: 'damager', value: rival });
    assert.deepEqual(deny.on_damage.filters.all_of, [family, { none_of: [condition] }]);
    assert.deepEqual(
      condition.all_of.slice(2),
      ['self', 'damager'].map((subject) => ({
        test: 'has_tag',
        subject,
        operator: '!=',
        value: 'pact_hold',
      })),
    );
    assert.ok(!JSON.stringify(actor(timing, name)).includes('pact_hold'));
    if (name === 'amber') {
      const sample = read('src/examples/Pact.mdx').split('```')[1].replace(/^json/, '');
      assert.deepEqual(deny, JSON.parse(sample));
    }
  }
  assert.equal(command(demo, 'test').length, 2);
  for (const [, ...sequence] of d.demo.screens)
    for (const key of sequence) assert.ok(command(demo, key).length);
});
test('Each scheduled request has one outcome and the expected health change', () => {
  assert.equal(d.matrix.length, 66);
  const expected = d.commands.flatMap((cmd) => {
    const [, names, targets] = cmd.split(' ');
    return names.split(',').flatMap((n) => targets.split(',').map((t) => [n, t]));
  });
  assert.deepEqual(
    d.matrix.map((r) => r.slice(1, 3)),
    expected,
  );
  let count = 0;
  for (const [i, r] of d.matrix.entries()) {
    assert.equal(r[0], i + 1);
    const hp = { a: 100, b: 100 };
    for (const [j, key] of ['ab', 'ba', 'xa', 'ca'].entries()) {
      const [tick, before, after, ok, label] = r[5 + j],
        victim = key[1];
      assert.equal(tick, r[5][0] + 15 * j);
      assert.equal(before, hp[victim]);
      assert.equal(label, ok ? 'hurt' : 'blocked');
      if (ok) {
        hp[victim] -= 2;
        count++;
      }
      assert.equal(after, hp[victim]);
    }
    assert.deepEqual(r.slice(-2), [hp.a, hp.b]);
  }
  assert.equal(count, 148);
});
test('A particular opponent, a family and any target yield different truth tables', () => {
  for (const [, v, p, fa, fb, ...hits] of d.matrix) {
    const a = p[0],
      b = p[1],
      ar = ['b', 'c'].includes(a),
      br = b === 'a';
    assert.equal(fa[3], String(Number(ar)));
    assert.equal(fb[3], String(Number(br)));
    let expected;
    if (v === 'open') expected = [true, true, true, true];
    else if (['closed', 'other'].includes(v)) expected = [false, false, true, false];
    else if (v === 'has') expected = [b !== 'n', a !== 'n', true, a !== 'n'];
    else if (['family', 'focus', 'acquired'].includes(v)) expected = [br, ar, true, ar];
    else if (['exact', 'actor'].includes(v)) expected = [br, a === 'b', true, a === 'c'];
    else if (['mirror', 'twin'].includes(v)) expected = [ar && br, ar && br, true, false];
    else if (['flag', 'direct'].includes(v)) expected = [p !== 'nn', p !== 'nn', true, false];
    else assert.fail(v);
    assert.deepEqual(
      hits.slice(0, 4).map((h) => h[3]),
      expected,
      v + ' ' + p,
    );
  }
});
test('Actual AI contacts are separate from the ten manual requests', () => {
  const { commands, contacts, inputs, reads } = d.manual;
  assert.equal(inputs.length, 10);
  const start = commands.find(([, s]) => s === 'drive ab')[0];
  const ai = contacts.filter((r) => r[0] >= start);
  assert.equal(contacts.length - ai.length, inputs.length);
  for (const side of ['a', 'b'])
    assert.equal(ai.filter((r) => r[1] === 67 && r[3] === side && r[4] === 'hurt' && r[5] === 2).length, 16);
  const one = ai.filter((r) => r[1] === 68);
  assert.deepEqual(
    one.map((r) => r.slice(2)),
    [
      [43, 'bx', 'blocked', 0],
      [9, 'ba', 'hurt', 2],
      [8, 'bx', 'blocked', 0],
    ].flatMap(([n, p, s, v]) => Array(n).fill([p, 'b', s, v])),
  );
  assert.equal(reads.at(-1)[4][0], 82);
});
test('Sixty target transitions cover two repetitions of each measured gap', () => {
  const rows = d.timing.rows;
  assert.equal(rows.length, 60);
  const times = [0, 1, 2, 3, 5, 7, 10, 11, 15, 20];
  for (const [i, [n, key, at, hit, before, , hp, notice, , settle]] of rows.entries()) {
    const gap = times[i % 10],
      kind = ['one-both', 'both-one', 'both-none'][Math.floor(i / 10) % 3];
    const ok = kind === 'one-both' ? gap >= 7 : gap < 2;
    assert.deepEqual(
      [n, key, hit - at, before, settle],
      [
        i + 1,
        kind + '-' + gap,
        gap,
        kind === 'one-both' ? '10' : '11',
        { 'one-both': '11', 'both-one': '10', 'both-none': '00' }[kind],
      ],
    );
    assert.deepEqual([hp, notice], ok ? [1022, 2] : [1024, 1]);
  }
});
test('All 27 tagged cases stop immediately. Only mutual targets pass on release', () => {
  const rows = d.hold.rows;
  assert.equal(new Set(rows.map((r) => r[1])).size, 36);
  let stopped = 0,
    same = 0,
    resumed = 0;
  for (const [, key, at, hit, before, , hp, notice, , focused, released, after, second] of rows) {
    const [tag, sel, gap] = key.split('-');
    assert.equal(hit - at, +gap);
    assert.equal(released - hit, 18);
    assert.equal(before, '11');
    assert.equal(focused, { one: '10', none: '00', both: '11' }[sel]);
    if (tag !== 'no') {
      stopped++;
      if (hit === at) same++;
    }
    const first = tag === 'no' && (sel === 'both' || +gap < 2);
    assert.deepEqual([hp, notice], first ? [1022, 2] : [1024, 1]);
    assert.deepEqual([after, second], sel === 'both' ? [hp - 2, 2] : [hp, 1]);
    if (second === 2) resumed++;
  }
  assert.deepEqual([stopped, same, resumed], [27, 9, 12]);
});
test('The script-free run retains its own spawn IDs, event order and pictures', () => {
  const { entities, events } = d.demo.packets;
  assert.deepEqual(
    entities.map((e) => e[2]),
    ['aw:pact_amber', 'aw:pact_blue', 'aw:pact_neutral'],
  );
  for (const [index, [n, id]] of entities.entries()) {
    assert.equal(events.filter((e) => e[1] === id && e[2] === 2).length, [2, 8, 0][index]);
    assert.ok(events.every((e, i) => e[0] > n && (!i || e[0] > events[i - 1][0])));
  }
  for (const [name] of d.demo.screens) {
    const image = readFileSync(new URL('../' + d.demo.path.replace('{name}', name), import.meta.url));
    assert.equal(image.readUInt32BE(16), 1000);
  }
});
