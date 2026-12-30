import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { files, generate } from '../trials/addon-runtime/aftermark.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8').replaceAll('\r', '');
const trial = 'trials/addon-runtime/';
const data = JSON.parse(read(trial + 'results/aftermark.json'));
const gallery = new URL('static/img/design/addon-runtime/aftermark/', root);
const rp = 'resource_packs/probe/', bp = 'behavior_packs/probe/';

test('the standalone Aftermark archive has just its own actors, art and script', () => {
  const dir = mkdtempSync(join(tmpdir(), 'aftermark-'));
  try {
    const path = join(dir, 'Aftermark.mcaddon');
    generate(path, true);
    assert.throws(() => generate(path, true), { code: 'EEXIST' });
    const outer = unzipSync(readFileSync(path));
    const value = (pack, key) => JSON.parse(Buffer.from(pack[key]).toString());
    const b = unzipSync(outer['Aftermark-BP.mcpack']), r = unzipSync(outer['Aftermark-RP.mcpack']);
    const manifest = value(b, 'manifest.json');
    assert.equal(manifest.dependencies[0].uuid, value(r, 'manifest.json').header.uuid);
    assert.deepEqual(manifest.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
    assert.equal(manifest.modules[1].entry, 'scripts/aftermark.js');
    assert.equal(Buffer.from(b[manifest.modules[1].entry]).toString().replaceAll('\r', ''), read(trial + 'aftermark.js'));
    assert.ok(![...Object.keys(b), ...Object.keys(r)].some(k => /lab|shutter|mcfunction/.test(k)));
    for (const k of Object.keys(b).filter(k => k.startsWith('entities/'))) {
      const id = value(b, k)['minecraft:entity'].description.identifier;
      assert.ok(id.startsWith('aw:aftermark_'));
      const visual = value(r, k.replace('entities/', 'entity/').replace('.json', '.entity.json'));
      assert.equal(visual['minecraft:client_entity'].description.identifier, id);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('both localized pages link the original PNG captures and share one example', () => {
  const images = readdirSync(gallery);
  assert.ok(images.length >= 2);
  for (const prefix of ['docs/', 'i18n/en/docusaurus-plugin-content-docs/current/']) {
    const text = read(prefix + 'content/entities.mdx');
    assert.ok(text.includes('<Aftermark />'));
    for (const file of images) {
      assert.ok(text.includes('/img/design/addon-runtime/aftermark/' + file), file);
      const bytes = readFileSync(new URL(file, gallery));
      assert.equal(bytes.readUInt32BE(16), 1120);
      assert.equal(bytes.toString('ascii', 1, 4), 'PNG');
    }
  }
});

const grid = data.events.filter(r => r[3] === 'begin' && r[7] === 'grid');
const rows = (id, name) => data.events.filter(r => r[1] === id && r[3] === name);
const first = (id, name) => rows(id, name)[0];
const lab = files(false);
const projectile = (pack, key) => JSON.parse(pack[bp + 'entities/' + key + '.json'])['minecraft:entity'];

test('migration controls stay separate and every measured shot has a matching generated entity', () => {
  assert.equal(data.earlyErrors.length, 4);
  assert.deepEqual(grid.map(r => r[1]), Array.from({ length: 58 }, (_, i) => i + 1));
  for (const row of grid) {
    const desc = projectile(lab, row[4]).description;
    assert.equal(desc.identifier, 'aw:aftermark_' + row[4]);
    assert.equal(rows(row[1], 'end').length, 1);
  }
  assert.ok(!data.events.some(r => r[1] === 'failed'));
  const legacy = projectile(lab, 'snow'), current = projectile(lab, 'normal');
  const impact = e => e.components['minecraft:projectile'].on_hit.impact_damage;
  const format = key => JSON.parse(lab[bp + 'entities/' + key + '.json']).format_version;
  assert.deepEqual([format('snow'), format('normal')], ['1.21.120', '1.26.70']);
  assert.equal(impact(legacy).damage, 3);
  assert.deepEqual(impact(current).damage, { min: 3, max: 3 });
  assert.ok(!('semi_random_diff_damage' in impact(current)));
  assert.ok(!('minecraft:pushable' in current.components));
  assert.equal(current.components['minecraft:projectile'].anchor, 'middle');
  assert.equal(projectile(lab, 'fixed').components['minecraft:projectile'].isolated_physics, false);
  const changed = structuredClone(legacy);
  changed.description.identifier = 'aw:aftermark_cut';
  impact(changed).destroy_on_hit = true;
  assert.deepEqual(changed, projectile(lab, 'cut'));
});

test('a hit, damage, entity trigger and queued commands have distinct observable outcomes', () => {
  assert.deepEqual(rows(1, 'hit').map(r => r[2]), [6, 7, 8]);
  assert.deepEqual(rows(1, 'queued').map(r => r[2]), [6, 7, 8]);
  assert.equal(rows(53, 'queued').length, 2);
  assert.equal(rows(21, 'hurt').length, 0);
  assert.equal(rows(21, 'queued').length, 3);
  assert.equal(rows(23, 'event').length, 0);
  assert.equal(rows(23, 'hit').length, 3);
  assert.equal(grid.filter(r => rows(r[1], 'hit').length > 1).length, 15);
  const drops = grid.filter(([, i]) => first(i, 'remove') && !first(i, 'queued')).map(r => r[1]);
  assert.deepEqual(drops, [13, 14, 15, 35, 36, 43, 57]);
  for (const i of drops) {
    const hit = first(i, 'hit') ?? first(i, 'block');
    assert.equal(hit[7], false);
    assert.equal(first(i, 'event')[4], 'aw:impact');
    assert.equal(first(i, 'event')[0], first(i, 'remove')[0]);
    assert.equal(first(i, 'end')[7][2], 'gray_concrete');
  }
  for (const i of [2, 16, 44]) assert.equal(first(i, 'end')[7][2], 'emerald_block');
  for (const i of [25, 27, 49, 51]) {
    assert.equal(first(i, 'event')[5], 'shot');
    assert.equal(first(i, 'queued')[5], 'shot');
  }
  for (const i of [6, 20]) {
    assert.equal(first(i, 'end')[6][2], 1.25);
    assert.equal(rows(i, 'block').length, 0);
  }
});

test('the world marker follows the moving projectile and the hit point stays on the target', () => {
  assert.equal(first(39, 'hit')[5][2], 1);
  assert.equal(first(39, 'queued')[6][2], -2.5);
  assert.equal(first(40, 'block')[5][2], 1);
  assert.equal(first(40, 'queued')[6][2], 1);
  const comparisons = data.events.filter(r => r[3] === 'map');
  assert.equal(comparisons.length, 4);
  for (const [, i, , , cells] of comparisons) {
    const target = first(i, 'begin')[5];
    assert.equal(cells[1][1], 'diamond_block');
    assert.equal(cells[target === 'wall' ? 1 : 0][0], 'lime_concrete');
  }
});

test('the short example ignores unrelated hits, consumes an ID once, and expires misses', () => {
  const code = read('src/examples/Aftermark.mdx').split('```js\n')[1].split('```')[0];
  const api = {}, jobs = [], spawned = [], fired = [];
  const subscribe = key => ({ subscribe: f => { api[key] = f; } });
  const sandbox = { system: { runTimeout: (f, t) => jobs.push([f, t]) }, world: {
    afterEvents: { projectileHitEntity: subscribe('entity'), projectileHitBlock: subscribe('wall') }
  } };
  runInNewContext(code.replace(/^import .*$/m, '').replace('export ', ''), sandbox);
  const dimension = { id: 'overworld' };
  const player = { isValid: true, dimension, spawnParticle: (...args) => spawned.push(args) };
  const projectile = { id: 'one', getComponent: () => ({ shoot: v => fired.push(v) }) };
  const e = { projectile, dimension, location: { x: 0, y: 1, z: 4 } };
  api.entity(e);
  sandbox.launch(projectile, player, { x: 0, y: 0, z: 1 });
  api.entity(e);
  api.wall(e);
  sandbox.launch({ ...projectile, id: 'two' }, player, { x: 0, y: 0, z: 1 });
  assert.equal(jobs[1][1], 22);
  jobs[1][0]();
  api.wall({ ...e, projectile: { id: 'two' } });
  assert.deepEqual(spawned, [['aw:aftermark_actor', e.location]]);
  assert.equal(fired.length, 2);
  const sample = files(true);
  assert.ok(sample[rp + 'particles/aftermark_actor.particle.json']);
  const components = JSON.parse(sample[bp + 'entities/ping.json'])['minecraft:entity'].components;
  assert.deepEqual(components['minecraft:projectile'].on_hit, { remove_on_hit: {} });
  assert.deepEqual(components['minecraft:timer'].time, { min: 1, max: 1 });
});
