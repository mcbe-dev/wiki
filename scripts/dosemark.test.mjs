import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { files, generate } from '../trials/addon-runtime/dosemark.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8').replaceAll('\r', '');
const trial = 'trials/addon-runtime/';
const data = JSON.parse(read(trial + 'results/dosemark.json'));
const gallery = new URL('static/img/design/addon-runtime/dosemark/', root);
const rp = 'resource_packs/probe/', bp = 'behavior_packs/probe/';

test('the standalone Dosemark archive has just its own actors, art and script', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dosemark-'));
  try {
    const path = join(dir, 'Dosemark.mcaddon');
    generate(path, true);
    assert.throws(() => generate(path, true), { code: 'EEXIST' });
    const outer = unzipSync(readFileSync(path));
    const value = (pack, key) => JSON.parse(Buffer.from(pack[key]).toString());
    const b = unzipSync(outer['Dosemark-BP.mcpack']), r = unzipSync(outer['Dosemark-RP.mcpack']);
    const manifest = value(b, 'manifest.json');
    assert.equal(manifest.dependencies[0].uuid, value(r, 'manifest.json').header.uuid);
    assert.deepEqual(manifest.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
    assert.equal(manifest.modules[1].entry, 'scripts/dosemark.js');
    assert.equal(Buffer.from(b[manifest.modules[1].entry]).toString().replaceAll('\r', ''), read(trial + 'dosemark.js'));
    assert.ok(![...Object.keys(b), ...Object.keys(r)].some(k => /lab|shutter|mcfunction/.test(k)));
    for (const k of Object.keys(b).filter(k => k.startsWith('entities/'))) {
      const id = value(b, k)['minecraft:entity'].description.identifier;
      assert.ok(id.startsWith('aw:dosemark_'));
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
    assert.ok(text.includes('<Dosemark />'));
    for (const file of images) {
      assert.ok(text.includes('/img/design/addon-runtime/dosemark/' + file), file);
      const bytes = readFileSync(new URL(file, gallery));
      assert.equal(bytes.readUInt32BE(16), 1120);
      assert.equal(bytes.toString('ascii', 1, 4), 'PNG');
    }
  }
});

const lab = files();
const entity = (pack, k) => JSON.parse(pack[bp + 'entities/' + k + '.json'])['minecraft:entity'];
const projectile = k => entity(lab, k).components['minecraft:projectile'];
const speed = [0.5, 1, 1.5, 2, 2.5, 3];
const base = [6, 6, 6, 6, 6, 6];
const slope = [7, 8, 9, 10, 11, 12];

function group(rows, mode, key) {
  const numbers = new Set(rows.filter(g => g[1] === 'group' && g[3] === mode && g[4] === key).map(g => g[2]));
  return rows.filter(l => l[1] === 'lane' && numbers.has(l[2]));
}
function amounts(key, mode = 'format', rows = data.primary) {
  return group(rows, mode, key).map(r => r[6][0]?.[1]);
}

test('879 shots include one short flight and 878 matching target and damage records', () => {
  for (const [rows, total] of [[data.primary, 789], [data.boundary, 90]]) {
    const lanes = rows.filter(l => l[1] === 'lane');
    assert.equal(rows.filter(l => l[1] === 'failed').length, 0);
    assert.equal(lanes.length, total);
    assert.equal(lanes.filter(l => !l[5].length).length, total === 789 ? 1 : 0);
    for (const l of lanes) {
      assert.equal(l[8], 1);
      assert.ok(l[4].length >= 2);
      if (!l[5].length) {
        assert.deepEqual(l[6], []);
        assert.equal(l[7], 40);
        assert.equal(l, group(rows, 'extra', 'drag')[0]);
        continue;
      }
      const [[tick, amount, cause, i]] = l[6];
      assert.deepEqual(l[5], [[tick, l[3]]]);
      assert.equal(i, l[3]);
      assert.equal(l[6].length, 1);
      assert.equal(cause, 'projectile');
      assert.ok(Math.abs(l[7] + amount - 40) < 0.00002);
    }
  }
});

test('the 1.26.39 and 1.26.40 transition is independent of the 1.26.50 range schema', () => {
  for (const v of [120, 0, 10, 20, 29, 30, 39, 40, 41, 49, 50, 70]) {
    const run = tag => v === 39 ? amounts('v39' + tag, 'window', data.boundary) : amounts('v' + v + tag);
    const old = v < 40 || v === 120;
    assert.deepEqual(run('plain'), base);
    assert.deepEqual(run('zero'), base);
    assert.deepEqual(run('two'), old ? base : slope);
    if (v < 50 || v === 120) for (const tag of ['off', 'on', 'both']) {
      const hits = run(tag);
      assert.equal(hits.length, 6);
      if (old) assert.ok(hits.every((a, i) => Math.abs(a - (tag === 'both' ? 6 : slope[i])) < 1.2));
      else assert.deepEqual(hits, base);
    }
  }
  assert.deepEqual(amounts('v40two', 'window', data.boundary), slope);
  assert.deepEqual(amounts('v40off', 'window', data.boundary), base);
  assert.deepEqual(amounts('v40alias', 'window', data.boundary), slope);
  assert.deepEqual(amounts('aliaspower', 'extra'), slope);
  assert.ok(amounts('override', 'extra').some(x => x !== 6));
  const sample = JSON.parse(read('src/examples/Dosemark.mdx').split('\x60\x60\x60')[1].replace(/^json/, ''));
  assert.deepEqual(sample['minecraft:projectile'], projectile('steady'));
  for (const key of ['steady', 'powered']) assert.deepEqual(amounts(key, 'extra'), base);
  assert.deepEqual(amounts('slope', 'extra'), speed.map(x => 6 + x));
  assert.deepEqual(amounts('stair', 'extra'), speed.map(x => Math.ceil(6 + x)));
  assert.deepEqual(amounts('nofloor', 'extra'), speed.map(x => x * 2));
  for (const l of group(data.primary, 'extra', 'drag').slice(1))
    assert.ok(Math.abs(6 + 2 * l[4].at(-1) * 0.9 - l[6][0][1]) < 0.00002);
});

test('repeated difficulty samples distinguish a fixed value, an interval and the old additive field', () => {
  for (const key of ['steady', 'variable', 'v120plain', 'v120off', 'v120both', 'additive']) {
    const groups = data.primary.filter(r => r[1] === 'group' && r[3] === 'repeat' && r[4] === key);
    for (const d of ['Easy', 'Normal', 'Hard']) assert.equal(groups.filter(g => g[5] === d).length, 3);
    const list = amounts(key, 'repeat');
    assert.equal(list.length, 54);
    if (['steady', 'v120plain'].includes(key)) assert.ok(list.every(x => x === 6));
    if (key === 'variable') assert.deepEqual([Math.min(...list), Math.max(...list)], [6.001, 6.97086]);
    if (key === 'v120both') assert.deepEqual([Math.min(...list), Math.max(...list)], [5.66231, 6.86922]);
    if (key === 'v120off') assert.ok(list.every((n, i) => Math.abs(n - slope[i % 6]) < 1.2));
  }
});

test('automatic shots follow shooter power at cruise speed in this fixture', () => {
  assert.equal(projectile('powered').power, 3);
  assert.equal(projectile('steady').power, 1);
  for (const [name, v, damage] of [['slow', 1, 6], ['fast', 1, 6], ['quick', 2, 6], ['extra', 1, 8], ['twice', 2, 10]]) {
    assert.equal(entity(lab, name).component_groups['aw:active']['minecraft:shooter'].power, v);
    const rows = group(data.primary, 'automatic', name);
    assert.equal(rows.length, 3);
    assert.ok(rows.every(l => l[4].at(-1) === v && l[6][0][1] === damage));
  }
});

test('malformed definitions stay in the reject kit, out of both working packs', () => {
  const reject = files(false, true), demo = files(true);
  assert.equal(data.errors.length, 7);
  assert.equal(data.invalid.filter(r => r[1] === 'definition').length, 6);
  for (const [, , key, result] of data.invalid.filter(r => r[1] === 'definition')) {
    assert.equal(result, 'InvalidArgumentError');
    assert.equal(entity(reject, key).description.identifier, 'aw:dosemark_' + key);
    assert.ok(data.errors.some(line => line.startsWith('aw:dosemark_' + key + ' |')));
    assert.ok(!lab[bp + 'entities/' + key + '.json'] && !demo[bp + 'entities/' + key + '.json']);
  }
});

test('the demo groups one tick of contact, damage and health changes without firing a weapon', () => {
  const demo = files(true);
  assert.deepEqual(Object.keys(demo).filter(k => k.startsWith(bp + 'entities/')), [bp + 'entities/target.json']);
  const t = entity(demo, 'target');
  assert.deepEqual(t.components['minecraft:timer'].time, { min: 30, max: 30 });
  assert.ok(!t.components['minecraft:projectile']);
  const code = demo[bp + 'scripts/dosemark.js'].toString();
  assert.doesNotMatch(code, /runCommand|applyDamage|setCurrentValue|setBlock|triggerEvent/);
  let later;
  const src = code.slice(code.indexOf('const owners'), code.indexOf('world.afterEvents.projectileHitEntity'));
  const api = runInNewContext(src + '\n({ record, targets })', { system: {
    currentTick: 12, runTimeout: callback => { later = callback; }
  } });
  let text;
  const actor = { id: 'a', isValid: true };
  const owner = { isValid: true, onScreenDisplay: { setActionBar: msg => { text = msg; } } };
  api.targets.set('a', { entity: actor, owner, hp: 40 });
  assert.equal(api.record({ id: 'foreign' }), undefined);
  const sample = api.record(actor);
  sample.contacts++;
  assert.equal(sample, api.record(actor));
  sample.amount = 0;
  sample.hurt++;
  later();
  assert.match(text, /Contact 1 +Hurt 0\.00 +HP 40\.00 > 40\.00/);
});
