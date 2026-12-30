import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build, users } from '../trials/addon-runtime/chimebell/build.mjs';
import { formats, legacy, matrix, schema } from '../trials/addon-runtime/chimebell/cases.mjs';
import { measure } from '../trials/addon-runtime/chimebell/measure.mjs';

const results = JSON.parse(readFileSync('trials/addon-runtime/results/chimebell.json'));
const log = readFileSync('trials/addon-runtime/results/chimebell-content.txt', 'utf8').trim().split(/\r?\n/);
const mark = 'AW chime ';
const data = log.filter((x) => x.includes(mark)).map((x) => JSON.parse(x.split(mark)[1]));
const stages = { matrix, schema, legacy, use: users, bell: users };
const rows = (stage, label = 'first') => data.filter((r) => r.label === label && r.stage === stage);
const byId = (stage, id) => rows(stage).find((r) => r.id === id);
const result = (id) => byId('matrix', id);
const f = results.images;

test('The first-run event rows and totals reproduce the content log in order', () => {
  assert.deepEqual(
    results.firstTrace,
    data.filter((row) => row.label === 'first' && ['row', 'end'].includes(row.kind)),
  );
});
const snippet = (name) =>
  JSON.parse(
    readFileSync('src/examples/Chime' + name + '.mdx', 'utf8')
      .trim()
      .split('\n')
      .slice(1, -1)
      .join('\n'),
  );

function pair(t, stage) {
  const folder = mkdtempSync(join(tmpdir(), 'chime-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const dest = join(folder, stage);
  build(stage, dest);
  assert.throws(() => build(stage, dest), /EEXIST/);
  const files = unzipSync(readFileSync(join(dest, 'chime-' + stage + '.mcaddon')));
  const test = results.variants.find((r) => r.id === stage);
  assert.equal(Object.keys(files).length, test.files);
  const json = (path) => JSON.parse(Buffer.from(files[path]));
  const bp = json('BP/manifest.json'),
    rp = json('RP/manifest.json');
  const script = stage !== 'bell';
  assert.deepEqual(
    bp.modules.map((m) => m.type),
    script ? ['data', 'script'] : ['data'],
  );
  assert.deepEqual(
    rp.modules.map((m) => m.type),
    ['resources'],
  );
  assert.deepEqual(bp.dependencies, [
    { uuid: rp.header.uuid, version: rp.header.version },
    ...(script ? [{ module_name: '@minecraft/server', version: '2.12.0' }] : []),
  ]);
  assert.equal(test.serverModule, script ? '2.12.0' : null);
  for (const m of [bp, rp]) assert.deepEqual(m.header.min_engine_version, results.minEngine);
  for (const [name, bytes] of Object.entries(files)) {
    assert.deepEqual(
      Buffer.from(bytes),
      readFileSync(
        join(dest, name.replace('BP/', 'behavior_packs/chime/').replace('RP/', 'resource_packs/chime/')),
      ),
    );
    assert.ok(!name.endsWith('.mcfunction'));
    if (!script) assert.ok(!name.endsWith('.js'));
  }
  if (script) {
    assert.equal(bp.modules[1].entry, 'scripts/main.js');
    const body = Buffer.from(files['BP/scripts/cases.js']).toString('utf8');
    assert.ok(body.includes('export const stage = ' + JSON.stringify(stage) + ';'));
    assert.deepEqual(
      JSON.parse(body.match(/export const rows = (.+);/)[1]),
      stages[stage].map(({ id, plan }) => (plan ? { id, plan } : { id })),
    );
  }
  const actors = {};
  for (const s of stages[stage]) {
    const entity = json('BP/entities/' + s.id + '.json');
    assert.equal(entity.format_version, s.version ?? results.formats.entity);
    const client = json('RP/entity/' + s.id + '.entity.json');
    assert.equal(client.format_version, results.formats.clientEntity);
    const d = client['minecraft:client_entity'].description;
    actors[s.id] = entity['minecraft:entity'];
    assert.equal(actors[s.id].description.identifier, d.identifier);
    assert.equal(d.identifier, 'chime:' + s.id);
    for (const path of Object.values(d.textures)) assert.ok(files['RP/' + path + '.png']);
  }
  return actors;
}

test('Chime has isolated packs, and the script-free lamps share the little cooldown and periodic examples', (t) => {
  const actors = pair(t, 'bell');
  assert.deepEqual(actors, pair(t, 'use'));
  const { bell, watch } = actors;
  const delay = snippet('Delay');
  assert.deepEqual(delay.description.properties, bell.description.properties);
  assert.deepEqual(delay.component_groups['chime:delay'], bell.component_groups['chime:delay']);
  assert.equal(delay.component_groups['chime:delay']['minecraft:timer'].looping, false);
  for (const [id, event] of Object.entries(delay.events)) assert.deepEqual(event, bell.events[id]);
  const periodic = snippet('Periodic');
  assert.deepEqual(periodic.components['minecraft:timer'], watch.components['minecraft:timer']);
  assert.equal(periodic.components['minecraft:timer'].looping, true);
  assert.deepEqual(
    periodic.events['chime:release'].queue_command,
    watch.events['chime:release'].queue_command,
  );
  for (const entity of [watch, bell]) {
    assert.deepEqual(entity.component_groups['chime:removed'], { 'minecraft:instant_despawn': {} });
    assert.deepEqual(entity.events['chime:remove'], { add: { component_groups: ['chime:removed'] } });
    assert.deepEqual(entity.events['chime:use'].queue_command.command, ['tag @s add cooldown']);
    assert.deepEqual(entity.events['chime:release'].queue_command.command, ['tag @s remove cooldown']);
  }
});

test('Eight complete 170-tick traces agree across fresh actors, including absent actors and re-tagging', () => {
  assert.equal(results.runs.length, 8);
  assert.equal(data.filter((q) => q.kind === 'end').length, 8);
  assert.ok(!data.some((q) => q.kind === 'failure'));
  let count = 0;
  for (const run of results.runs) {
    const { stage, label, start, requested, spawned, samples, gaps, elapsed, observedDrops } = run;
    const entries = rows(stage, label);
    assert.deepEqual(entries[0], { stage, label, kind: 'begin', start, total: requested });
    assert.deepEqual(entries.at(-1), {
      stage,
      label,
      kind: 'end',
      ok: true,
      count: spawned,
      elapsed,
      samples,
      gaps,
    });
    assert.deepEqual([elapsed, samples, gaps], [170, 170, []]);
    assert.equal(requested, stages[stage].length);
    assert.equal(entries.length, requested + 2);
    assert.equal(entries.filter((q) => q.kind === 'row').length, spawned);
    assert.deepEqual(
      entries
        .slice(1, -1)
        .map((q) => q.id)
        .sort(),
      stages[stage].map((q) => q.id).sort(),
    );
    assert.deepEqual(
      entries.slice(1, -1),
      rows(stage)
        .slice(1, -1)
        .map((q) => ({ ...q, label })),
    );
    let drops = 0;
    for (const row of entries.filter((q) => q.kind === 'row')) {
      assert.deepEqual(row.requests, stages[stage].find((s) => s.id === row.id).plan ?? []);
      if (stage === 'use') continue;
      const hits = row.events.filter((q) => q[1] === 'a' || q[1] === 'b');
      assert.equal(row.hits, hits.length);
      assert.deepEqual(
        row.drops,
        hits.map((q) => q[0]),
      );
      assert.ok(hits.every((q) => q[2] === true));
      drops += row.drops.length;
    }
    assert.equal(drops, observedDrops);
    count += drops;
  }
  assert.equal(count, 362);
});

test('Activation, implicit looping and explicit re-addition have different schedules', (t) => {
  const actors = pair(t, 'matrix');
  const primary = (id) => actors[id].component_groups['chime:primary']['minecraft:timer'];
  for (const id of ['default', 'self', 'idle']) assert.ok(!Object.hasOwn(primary(id), 'looping'));
  for (const id of ['loop', 'self_loop']) assert.equal(primary(id).looping, true);
  for (const id of ['once', 'self_once']) assert.equal(primary(id).looping, false);
  assert.deepEqual(actors.idle.events['chime:a'], actors.self.events['chime:a']);
  assert.deepEqual(primary('self').time_down_event, { event: 'chime:a' });
  assert.deepEqual(result('idle').events, []);
  for (const id of ['base', 'spawn', 'base_loop']) assert.deepEqual(result(id).drops, [40, 80, 120, 160]);
  assert.deepEqual(result('base_once').drops, [40]);
  assert.deepEqual(result('late').drops, [96, 136]);
  for (const id of ['default', 'loop']) assert.deepEqual(result(id).drops, [46, 86, 126, 166]);
  assert.deepEqual(result('once').drops, [46]);
  for (const id of ['self', 'self_once', 'self_loop']) assert.deepEqual(result(id).drops, [46, 87, 128, 169]);
});

test('Reset, removal and two timer groups are observable by event identity, including overlapping deadlines', () => {
  const letters = (id) =>
    result(id)
      .events.filter((q) => ['a', 'b'].includes(q[1]))
      .map(([tick, name]) => name + tick);
  const expected = {
    double: 'a66',
    double_loop: 'a66 a106 a146',
    cancel: '',
    separate: 'a70',
    same_event: 'a66',
    again: 'a46 a96',
    replace: 'b46 b66 b86 b106 b126 b146 b166',
    drop_other: 'b46',
    restore: 'b46 a111 a151',
    drop_first: 'b46',
    base_other: 'b46',
    both: 'b26 b46 b66 b86 b106 b126 b146 b166',
  };
  for (const [id, words] of Object.entries(expected)) assert.equal(letters(id).join(' '), words, id);
  assert.deepEqual(result('drop_first').requests, [
    [5, 'start'],
    [25, 'other'],
    [55, 'stop'],
  ]);
  assert.deepEqual(result('drop_other').requests, [
    [5, 'start'],
    [25, 'other'],
    [55, 'clear'],
  ]);
});

test('Four time syntaxes per format isolate JSON errors, successful spawns and expiry', (t) => {
  assert.deepEqual(formats, results.formats.comparison);
  const errors = log.filter((s) => s.includes('[error]'));
  assert.equal(errors.length, 23);
  for (const stage of ['schema', 'legacy']) {
    const actors = pair(t, stage);
    for (const s of stages[stage]) {
      const row = byId(stage, s.id),
        entity = actors[s.id];
      const [kind, i] = s.id.split('_');
      const modern = Number(i) >= 9;
      assert.equal(formats[Number(i)], s.version);
      assert.equal((JSON.stringify(entity).match(/"minecraft:timer"/g) ?? []).length, 1);
      assert.deepEqual(entity.component_groups['chime:primary']['minecraft:timer'], {
        time: s.time,
        time_down_event: { event: 'chime:a' },
      });
      assert.deepEqual(entity.events['chime:a'], {
        queue_command: { command: ['tag @s remove cooldown'] },
        add: { component_groups: ['chime:primary'] },
      });
      const issues = errors.filter((line) => line.includes('chime:' + s.id + ' |'));
      if (modern && kind !== 'range') {
        assert.equal(row.kind, 'missing');
        assert.match(row.error, /not a valid entity type/);
        assert.ok(issues.some((line) => line.includes('failed to load')));
        assert.ok(
          issues.some((line) =>
            line.includes(kind === 'legacy' ? 'not present in the Schema' : 'expected an object'),
          ),
        );
      } else if (!modern && kind === 'range') {
        assert.equal(row.kind, 'row');
        assert.deepEqual(row.drops, []);
        assert.equal(issues.length, 1);
        assert.match(issues[0], /range_min.*range_max.*defaulting/);
      } else {
        assert.deepEqual(issues, []);
        assert.deepEqual(row.drops, [46, 87, 128, 169]);
      }
    }
  }
});

test('A use during cooldown cannot extend the one-shot. A periodic check gives shorter windows', () => {
  const bell = byId('use', 'bell'),
    watch = byId('use', 'watch');
  const attempts = [
    [5, 'use'],
    [25, 'use'],
    [55, 'use'],
    [100, 'use'],
  ];
  for (const actor of [bell, watch]) {
    assert.deepEqual(actor.requests, attempts);
    assert.deepEqual(
      actor.events.filter(([, id]) => id === 'use').map((q) => q.slice(0, 2)),
      attempts,
    );
    assert.deepEqual(
      actor.tags.filter((q) => q[1]).map((q) => q[0]),
      [6, 56, 101],
    );
  }
  assert.deepEqual(bell.tags, [
    [0, false],
    [6, true],
    [46, false],
    [56, true],
    [96, false],
    [101, true],
    [141, false],
  ]);
  assert.deepEqual(bell.lamp, [
    [1, false],
    [6, true],
    [47, false],
    [56, true],
    [97, false],
    [101, true],
    [142, false],
  ]);
  assert.deepEqual(watch.tags, [
    [0, false],
    [6, true],
    [40, false],
    [56, true],
    [80, false],
    [101, true],
    [120, false],
  ]);
  assert.deepEqual(watch.lamp, [
    [1, false],
    [6, true],
    [41, false],
    [56, true],
    [81, false],
    [101, true],
    [121, false],
  ]);
  const releases = (q) => q.events.filter((e) => e[1] === 'release').map((e) => e[0]);
  assert.deepEqual(releases(bell), [46, 96, 141]);
  assert.deepEqual(releases(watch), [40, 80, 120, 160]);
});

test('All original regions reproduce digit counts, failed spawns, cleanup and both lamp colours', () => {
  assert.equal(Object.keys(f).length, 24);
  assert.deepEqual(measure(), f);
  for (const [stage, timing] of Object.entries(results.timings)) {
    for (const [suffix, sent, request, received] of timing) {
      assert.ok(sent <= request && request <= received);
      assert.ok(f[stage + '-' + suffix]);
    }
  }
  for (const stage of ['matrix', 'schema', 'legacy']) {
    for (const label of ['first', 'again']) {
      const expected = stages[stage].map((s) => rows(stage, label).find((r) => r.id === s.id).hits ?? null);
      while (expected.length < 24) expected.push(null);
      assert.deepEqual(f[stage + '-' + label].board.flat(), expected);
      assert.deepEqual(
        f[stage + '-before'].board.flat(),
        expected.map((x) => (x === null ? null : 0)),
      );
    }
    assert.ok(f[stage + '-clear'].board.flat().every((q) => q === null));
  }
  for (const name of ['bell-ready', 'bell-reset', 'bell-released', 'use-second', 'use-first', 'use-again'])
    assert.deepEqual(f[name].lamps, ['ready', 'ready']);
  for (const name of ['bell-busy', 'bell-again', 'use-ready'])
    assert.deepEqual(f[name].lamps, ['busy', 'ready']);
  assert.deepEqual(f['use-busy'].lamps, ['busy', 'busy']);
  for (const name of ['use-clear', 'bell-clear']) assert.deepEqual(f[name].lamps, [null, null]);
});
