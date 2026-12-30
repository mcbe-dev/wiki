import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build, versions } from '../trials/addon-runtime/gleam/build.mjs';
import { measure } from '../trials/addon-runtime/gleam/measure.mjs';
import { swaps } from '../trials/addon-runtime/gleam/dual.mjs';

const results = JSON.parse(readFileSync('trials/addon-runtime/results/gleam.json'));
const lines = readFileSync('trials/addon-runtime/results/gleam-content.txt', 'utf8').trim().split(/\r?\n/);
const mark = 'AW gleam ';
const events = lines.filter((x) => x.includes(mark)).map((x) => JSON.parse(x.split(mark)[1]));
const records = (stage, type) => events.filter((x) => x.stage === stage && x.type === type);
const row = (name, r) => results.images[name].rows[r - 1].split(' ');
const repeated = (x) => Array(12).fill(x);
const swatches = swaps.map((x) => Buffer.from(x.rgb).toString('hex'));
const pink = repeated('e33595');
function pair(t, stage) {
  const root = mkdtempSync(join(tmpdir(), 'gleam-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const folder = join(root, stage);
  build(stage, folder);
  assert.throws(() => build(stage, folder), /EEXIST/);
  const zip = unzipSync(readFileSync(join(folder, 'gleam-' + stage + '.mcaddon')));
  const json = (path) => JSON.parse(Buffer.from(zip[path]));
  const bp = json('BP/manifest.json'),
    rp = json('RP/manifest.json');
  assert.equal(bp.dependencies[0].uuid, rp.header.uuid);
  for (const p of [bp, rp]) assert.deepEqual(p.header.min_engine_version, [1, 26, 70]);
  for (const [path, bytes] of Object.entries(zip)) {
    const rel = path.replace(/^BP\//, 'behavior_packs/gleam/').replace(/^RP\//, 'resource_packs/gleam/');
    assert.deepEqual(Buffer.from(bytes), readFileSync(join(folder, rel)));
  }
  return { json, zip, bp, rp };
}

test('Gleam isolates nine BP/RP pairs and holds the two mode boards constant', (t) => {
  const ids = new Set(),
    modes = [];
  for (const stage of [
    'channels',
    'media',
    'coding',
    'change',
    'syntax',
    'matched',
    'deferred',
    'versions',
    'beacon',
  ]) {
    const { zip, bp, rp } = pair(t, stage);
    for (const p of [bp, rp]) {
      for (const item of [p.header, ...p.modules]) {
        assert(!ids.has(item.uuid));
        ids.add(item.uuid);
      }
    }
    assert.deepEqual(rp.capabilities, stage === 'deferred' ? ['pbr'] : undefined);
    if (stage !== 'beacon')
      assert.deepEqual(bp.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
    if (stage === 'deferred' || stage === 'matched')
      modes.push(
        Object.fromEntries(
          Object.entries(zip).filter(([k]) => !k.endsWith('manifest.json') && !k.endsWith('/cases.js')),
        ),
      );
  }
  assert.deepEqual(...modes);
  assert.throws(() => build('unknown', 'unused'), /Unknown/);
});

test('Gleam preserves complete script evidence and counts each collapsed diagnostic', () => {
  let offset = 0;
  for (const { variants, input, stored, diagnostics } of results.content.sessions) {
    const entries = lines.slice(offset, (offset += stored));
    const issues = entries.filter((s) => !s.includes(mark) && /\[(warning|error)\]/.test(s));
    assert.equal(issues.length, diagnostics.length);
    assert.deepEqual(
      [...new Set(entries.filter((s) => s.includes(mark)).map((s) => JSON.parse(s.split(mark)[1]).stage))],
      variants,
    );
    assert.equal(entries.length + diagnostics.reduce((a, b) => a + b - 1, 0), input);
  }
  assert.equal(offset, lines.length);
  assert.deepEqual(results.content.sessions[2].diagnostics, [1, ...Array(6).fill(3696)]);
  assert.deepEqual(results.content.sessions[1].diagnostics, [1, 1, 11, 11, 11]);
  assert(!events.some((e) => e.type === 'error'));
  for (const { stage, ids } of events.filter((e) => e.type === 'actors')) {
    const summons = records(stage, 'summon');
    assert.equal(ids.length + records(stage, 'missing').length, 12);
    for (const id of ids) assert(summons.some((s) => s.actor === id));
  }
});

test('Gleam isolates the short colour load failures by BP entity version', (t) => {
  const { json } = pair(t, 'versions');
  const short = records('versions', 'missing').map((r) => r.id);
  assert.deepEqual(short, ['age_2_0', 'age_2_1', 'age_3_0', 'age_3_1']);
  assert.equal(records('versions', 'summon').length, 16);
  for (const [i, { id }] of versions.entries()) {
    const data = json('BP/entities/' + id + '.json');
    assert.equal(data.format_version, ['1.21.50', '1.26.30', '1.26.40', '1.26.70'][Math.floor(i / 3)]);
    const goal = data['minecraft:entity'].components['minecraft:behavior.summon_entity'];
    assert.deepEqual(
      goal.summon_choices[0].particle_color,
      [[255, 0, 0], '#FF0000', [255, 0, 0, 255]][i % 3],
    );
    if (short.includes(id)) continue;
    assert.equal(row('versions-first', 2)[i], 'ff0000');
    assert.equal(row('versions-first', 4)[i], i % 3 === 1 ? '000000' : 'ffffff');
  }
});

test('Gleam resolves RGBA bytes, ARGB strings and channel member arrays', () => {
  assert.deepEqual(
    records('coding', 'missing').map((r) => r.id),
    ['plain'],
  );
  assert.deepEqual(row('coding-first', 2).slice(0, 5), ['ff0000', '00ff00', '0000ff', 'ff0000', '0000ff']);
  assert.equal(row('coding-first', 4)[7], '000000');
  assert.deepEqual(row('coding-first', 3).slice(7, 10), ['ff0000', '010000', 'ff0000']);
  assert.deepEqual(row('channels-first', 2).slice(-2), ['d65b25', '5b2580']);
  assert.deepEqual(row('channels-first', 4).slice(-2), ['808080', 'd6d6d6']);
  assert.equal(row('channels-first', 4)[8], '808080');
  for (const r of [1, 3, 7]) assert.deepEqual(row('syntax-first', r), swatches);
  assert.deepEqual(row('syntax-first', 2), repeated('ffffff'));
  assert(
    lines.some((x) => x.includes('struct.particle.json') && x.includes('Color value string has problems!')),
  );
  assert.equal(row('syntax-first', 5)[0], '010000');
});

test('Gleam separates background and material contributions to red', () => {
  assert.deepEqual(row('matched-first', 3).slice(0, 6), [
    'ff0000',
    'ff0000',
    '800000',
    '80007f',
    '400000',
    '4000bf',
  ]);
  assert.deepEqual(row('matched-first', 5).slice(0, 6), [
    'ff0000',
    'ff00ff',
    '800000',
    '8000ff',
    '400000',
    '4000ff',
  ]);
  assert.deepEqual(row('matched-first', 6).slice(0, 6), Array(6).fill('ff0000'));
  assert.equal(row('matched-first', 7)[0], '800000');
  assert.equal(results.images['matched-first'].badge, '8a48cf');
  assert.equal(results.images['deferred-first'].badge, 'e7c5b2');
  assert.deepEqual(row('deferred-first', 5).slice(0, 2), ['e90000', 'de0060']);
});

test('Gleam separates selected spells from properties and cast flags across 36 children', () => {
  const summons = records('change', 'summon');
  assert.equal(summons.length, 36);
  const request = records('change', 'requested');
  assert.deepEqual(
    request.map((q) => [q.message, q.tick]),
    [
      ['rose', 27256],
      ['reset', 27548],
    ],
  );
  const shared = records('change', 'observed');
  assert.deepEqual(
    shared.map((x) => x.tick),
    [27259, 27551],
  );
  assert.deepEqual(shared[0].values, Array(12).fill([227, 53, 149]));
  assert.deepEqual(
    shared[1].values,
    swaps.map((s) => s.rgb),
  );
  for (const [index, name] of ['first', 'flip', 'old'].entries()) {
    const batch = summons.slice(index * 12, index * 12 + 12);
    assert.deepEqual([batch[0].tick, batch.at(-1).tick], [27280 + 160 * index, 27289 + 160 * index]);
    const observed = swaps.map(({ id }, i) => {
      const hits = batch.filter((q) => q.actor === id || q.actor === id + '_rose');
      assert.equal(hits.length, 1);
      return hits[0].actor === id ? swatches[i] : pink[i];
    });
    assert.deepEqual(
      observed,
      index === 0 ? swatches : index === 1 ? pink : pink.map((c, i) => (i === 7 ? '00ff00' : c)),
    );
    assert.deepEqual(row('change-' + name, 1), observed);
    assert.deepEqual(row('change-' + name, 8), observed);
    assert.deepEqual(row('change-' + name, 5), repeated('000000'));
  }
  assert.deepEqual(row('change-armed', 1), swatches);
  assert.deepEqual(row('change-armed', 4), pink);
  assert.deepEqual(row('change-armed', 6), [...Array(6).fill('11ea93'), ...Array(6).fill('2d3dff')]);
  assert.deepEqual(row('change-no-target', 1), swatches);
  assert.deepEqual(row('change-no-target', 6), repeated('2d3d51'));
});

test('Gleam sample is scriptless, restricted to its own target and matches the wiki', (t) => {
  const { zip, json, bp } = pair(t, 'beacon');
  assert.deepEqual(
    bp.modules.map((m) => m.type),
    ['data'],
  );
  assert(!Object.keys(zip).some((k) => /\.(?:js|mcfunction)$/.test(k)));
  for (const id of ['prism', 'dummy', 'echo_prism', 'echo_prism_rose']) {
    const actor = json('BP/entities/' + id + '.json')['minecraft:entity'];
    const timer = actor.components['minecraft:timer'];
    assert.equal(timer.time.max, id.startsWith('echo_') ? 1 : 90);
    assert.equal(timer.time_down_event.event, 'gleam:remove');
    assert.deepEqual(actor.component_groups['gleam:gone'], { 'minecraft:instant_despawn': {} });
  }
  const a = json('BP/entities/prism.json')['minecraft:entity'];
  assert.deepEqual(
    a.components['minecraft:behavior.nearest_attackable_target'].entity_types.map((t) => t.filters.value),
    ['gleam_dummy'],
  );
  assert.deepEqual(
    a.components['minecraft:behavior.summon_entity'].summon_choices.map((s) => s.sequence[0].entity_type),
    ['gleam:echo_prism', 'gleam:echo_prism_rose'],
  );
  for (const [id, name] of [
    ['upper', 'Live'],
    ['lower', 'Properties'],
  ]) {
    const { components, description } = json('RP/particles/' + id + '.particle.json').particle_effect;
    const clip = JSON.parse(
      readFileSync('src/examples/Gleam' + name + '.mdx', 'utf8')
        .trim()
        .split('\n')
        .slice(1, -1)
        .join('\n'),
    );
    assert.deepEqual(clip, {
      'minecraft:particle_appearance_tinting': components['minecraft:particle_appearance_tinting'],
    });
    assert.equal(description.basic_render_parameters.material, 'particles_blend');
  }
  const lights = (k) => {
    const { upper, lower, crown } = results.images['beacon-' + k];
    return [upper, lower, crown];
  };
  for (const id of ['front-rose', 'armed']) assert.deepEqual(lights(id), ['1ae79b', 'e33595', 'ffd649']);
  for (const id of ['front-pink', 'pink']) assert.deepEqual(lights(id), ['e33595', 'e33595', 'ffd649']);
  for (const id of ['front-reset', 'reset']) assert.deepEqual(lights(id), ['e33595', '1ae79b', 'ffd649']);
  assert.deepEqual(lights('front-final'), ['1ae79b', '1ae79b', 'ffd649']);
  assert.notEqual(lights('stopped')[2], 'ffd649');
});

test('Gleam re-reads all 97 unscaled captures, including both orientations', () => {
  const names = [];
  for (const [k, list] of Object.entries(results.sequences)) {
    let prev = -1;
    for (const [suffix, start, at, end] of list) {
      assert(prev <= start && start <= at && at <= end);
      prev = end;
      names.push(({ extra: 'channels', front: 'beacon' }[k] ?? k) + '-' + suffix);
    }
  }
  assert.equal(names.length, 97);
  assert.deepEqual(names.sort(), Object.keys(results.images).sort());
  assert.deepEqual(measure(), results.images);
});
