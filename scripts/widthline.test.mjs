import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { files, generate } from '../trials/addon-runtime/widthline.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8').replaceAll('\r', '');
const trial = 'trials/addon-runtime/';
const data = JSON.parse(read(trial + 'results/widthline.json'));
const gallery = new URL('static/img/design/addon-runtime/widthline/', root);
const rp = 'resource_packs/probe/', bp = 'behavior_packs/probe/';

test('the standalone Widthline archive has just its own actors, art and script', () => {
  const dir = mkdtempSync(join(tmpdir(), 'widthline-'));
  try {
    const path = join(dir, 'Widthline.mcaddon');
    generate(path, true);
    assert.throws(() => generate(path, true), { code: 'EEXIST' });
    const outer = unzipSync(readFileSync(path));
    const value = (pack, key) => JSON.parse(Buffer.from(pack[key]).toString());
    const b = unzipSync(outer['Widthline-BP.mcpack']), r = unzipSync(outer['Widthline-RP.mcpack']);
    const manifest = value(b, 'manifest.json');
    assert.equal(manifest.dependencies[0].uuid, value(r, 'manifest.json').header.uuid);
    assert.deepEqual(manifest.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
    assert.equal(manifest.modules[1].entry, 'scripts/widthline.js');
    assert.equal(Buffer.from(b[manifest.modules[1].entry]).toString().replaceAll('\r', ''), read(trial + 'widthline.js'));
    assert.ok(![...Object.keys(b), ...Object.keys(r)].some(k => /lab|shutter|mcfunction/.test(k)));
    for (const k of Object.keys(b).filter(k => k.startsWith('entities/'))) {
      const id = value(b, k)['minecraft:entity'].description.identifier;
      assert.ok(id.startsWith('aw:widthline_'));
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
    assert.ok(text.includes('<Widthline />'));
    for (const file of images) {
      assert.ok(text.includes('/img/design/addon-runtime/widthline/' + file), file);
      const bytes = readFileSync(new URL(file, gallery));
      assert.equal(bytes.readUInt32BE(16), 1120);
      assert.equal(bytes.toString('ascii', 1, 4), 'PNG');
    }
  }
});

function groups(rows) {
  return rows.filter(r => r[1] === 'group').map(([, , id, mode, key, distance, target, speed, box]) => {
    const lanes = rows.filter(r => r[1] === 'lane' && r[2] === id);
    const hp = rows.find(r => r[1] === 'health' && r[2] === id)?.[3];
    return { id, mode, key, distance, target, speed, box, lanes, hp };
  });
}
function sample(rows, mode, key, distance = 10, target = 'dummy', speed = 1) {
  return groups(rows).filter(g => g.mode === mode && g.key === key && g.distance === distance &&
    g.target === target && g.speed === speed).flatMap(g => g.lanes);
}
const contact = r => r[7].length > 0;
const limits = shots => [shots.filter(contact).at(-1)[4], shots.find(r => !contact(r))[4]];

test('1,400 launches include all seven lanes, no X drift, cross-lane contact or block strikes', () => {
  for (const [rows, count] of [[data.primary, 90], [data.filters, 44], [data.controls, 66]]) {
    const runs = groups(rows);
    assert.equal(runs.length, count);
    assert.ok(rows.every(r => r[1] !== 'failed'));
    assert.equal(rows.filter(r => r[1] === 'lane').length, count * 7);
    for (const g of runs) {
      assert.deepEqual(g.lanes.map(r => r[3]), [0, 1, 2, 3, 4, 5, 6]);
      for (const l of g.lanes) {
        assert.equal(l[11], 0);
        assert.deepEqual(l[12], []);
        assert.ok(l[7].every(h => h[1] === l[3]));
        assert.ok(l[8].every(h => h[2] === 'projectile' && h[3] === l[3]));
      }
    }
  }
});

test('an enlarged projectile box leaves the contact window unchanged at matched flight time', () => {
  const widths = { absent: 0.6, zero: 0.005, small: 0.2, one: 1, two: 2, large: 3,
    scaled: 4, contact: 4, modern: 2, thin: 0.2 };
  for (const [key, width] of Object.entries(widths)) {
    const shots = sample(data.primary, 'width', key);
    assert.equal(shots.length, 21);
    assert.ok(shots.every(r => r[5][1] === width && r[6][1] === width));
    assert.deepEqual(limits(shots), [0.79, 0.81], key);
    assert.ok(shots.every(r => contact(r) === (r[4] < 0.8) && r[9] === (contact(r) ? 37 : 40)));
    assert.equal(shots[0][7][0][0], 10);
  }
  const classic = sample(data.primary, 'width', 'classic');
  assert.equal(classic[0][7][0][0], 7);
  assert.deepEqual(limits(classic), [0.69, 0.71]);
  for (const key of ['scaled', 'small', 'modern']) {
    assert.deepEqual(limits(sample(data.primary, 'mirror', key)), [-0.79, -0.81]);
    assert.deepEqual(limits(sample(data.primary, 'height', key)), [0.29, 0.31]);
    for (const d of [2, 6, 10]) {
      const tests = sample(data.controls, 'edge', key, d);
      assert.equal(tests.length, 14);
      const boundary = d === 2 ? 0.5 : d === 6 ? 0.7 : 0.8;
      for (const l of tests) if (Math.abs(l[4]) !== boundary)
        assert.equal(contact(l), Math.abs(l[4]) < boundary);
    }
  }
  assert.deepEqual(limits(sample(data.primary, 'body', 'scaled', 10, 'slim')), [0.59, 0.61]);
  assert.deepEqual(limits(sample(data.primary, 'body', 'scaled', 10, 'wide')), [1.29, 1.31]);
  for (let d = 2; d <= 9; d++) {
    const shots = sample(data.primary, 'range', 'scaled', d);
    assert.equal(shots[0][7][0][0], d);
    assert.ok(shots.every(r => contact(r) === (r[4] < 0.5 + Math.min(0.3, 0.05 * (d - 2)))));
  }
  for (const [v, bounds] of [[0.5, [0.79, 0.81]], [2, [0.54, 0.56]]])
    assert.deepEqual(limits(sample(data.primary, 'speed', 'scaled', 6, 'dummy', v)), bounds);
});

test('filter changes HP loss independently of knockback or contact', () => {
  const all = files();
  const impact = name => JSON.parse(all[bp + 'entities/' + name + '.json'])['minecraft:entity']
    .components['minecraft:projectile'].on_hit.impact_damage;
  assert.deepEqual({ ...impact('open'), filter: 'blaze' }, impact('source'));
  assert.deepEqual({ ...impact('source'), knockback: false }, impact('still'));
  for (const name of ['source', 'pushed', 'still', 'open', 'family', 'short', 'full']) {
    for (const target of ['dummy', 'flame']) {
      const hits = sample(data.filters, 'filter', name, 10, target).filter(contact);
      assert.equal(hits.length, 14);
      const loss = ['source', 'pushed', 'still'].includes(name) ? 0 : 3;
      assert.ok(hits.every(r => r[9] === 40 - loss && r[8][0][1] === loss));
      assert.ok(hits.every(r => (r[10] > 0.02) === (name !== 'still')));
    }
  }
  const known = groups(data.controls).filter(g => g.mode === 'known');
  assert.equal(known.length, 42);
  for (const g of known) {
    const applies = ['source', 'named'].includes(g.key) ? ['blazelike', 'minecraft:blaze'].includes(g.target) :
      g.key === 'pig' ? ['piglike', 'minecraft:pig'].includes(g.target) : true;
    for (const l of g.lanes) {
      assert.ok(contact(l));
      assert.equal(g.hp[l[3]] - l[9], applies ? 3 : 0);
    }
  }
});

test('the same segment routine drives a sight-checked, non-damaging preview', () => {
  const demo = files(true), src = demo[bp + 'scripts/widthline.js'].toString().replaceAll('\\r', '');
  const fn = read('src/examples/Widthline.mdx').split('\x60\x60\x60')[1].replace(/^js\s*/, '').trim();
  assert.ok(src.includes(fn));
  assert.doesNotMatch(src, /applyDamage|runCommand|spawnEntity|setBlock|setType/);
  assert.equal(Object.keys(demo).filter(k => k.startsWith(bp + 'entities/')).length, 0);
  for (const name of ['actor', 'block']) {
    const art = JSON.parse(demo[rp + 'particles/widthline_' + name + '.particle.json']);
    assert.equal(art.particle_effect.description.identifier, 'aw:widthline_' + name);
  }
  const { scan, entry } = runInNewContext(src.slice(src.indexOf('function entry'), src.indexOf('const cooling')) +
    '\n({ scan, entry })');
  const pos = (x, y, z) => ({ x, y, z }), start = pos(0, 0, 0), dir = pos(0, 0, 1);
  const box = { center: pos(1.1, 0, 7), extent: pos(0.3, 1, 0.3) };
  assert.equal(entry(start, dir, box, 0.1, 12), undefined);
  assert.equal(entry(start, dir, box, 1, 12), 5.7);
  assert.equal(entry(start, dir, box, 1, 5), undefined);
  assert.equal(entry(start, pos(0, 0, -1), box, 1, 12), undefined);
  const actor = { isValid: true, getComponent: () => true, getAABB: () => box, typeId: 'test' };
  const dim = { getEntities: () => [actor], getBlockFromRay: () => undefined };
  const check = () => scan({ dimension: dim }, start, dir, 1);
  assert.equal(check().selected, 'test');
  const wall = { block: { location: pos(0, 0, 3) }, faceLocation: pos(0, 0, 0) };
  dim.getBlockFromRay = (_, direction) => direction.x > 0 ? wall : undefined;
  assert.equal(check().selected, undefined);
  assert.equal(check().blocked, false);
  dim.getBlockFromRay = () => wall;
  assert.equal(check().distance, 3);
  assert.equal(check().selected, undefined);
  assert.equal(check().blocked, true);
});
