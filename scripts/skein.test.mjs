import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/skein/build.mjs';
import { measure, columns } from '../trials/addon-runtime/skein/measure.mjs';
import { reference } from '../trials/addon-runtime/skein/project.mjs';

const report = JSON.parse(readFileSync('trials/addon-runtime/results/skein.json'));
const f = report.images;
const pos = 'minecraft:particle_motion_parametric';
const init = 'minecraft:particle_initialization';
const life = 'minecraft:particle_lifetime_expression';
const instant = 'minecraft:emitter_rate_instant';
const excerpt = (name) =>
  JSON.parse(
    readFileSync('src/examples/Skein' + name + '.mdx', 'utf8')
      .trim()
      .replace(/^```json\s+|\s+```$/g, ''),
  );

function pack(t, id) {
  const folder = mkdtempSync(join(tmpdir(), 'skein-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const out = join(folder, id);
  build(id, out);
  assert.throws(() => build(id, out), /EEXIST/);
  const rp = id === 'cage';
  const variant = report.variants.find((v) => v.id === id);
  const archive = unzipSync(readFileSync(join(out, 'skein-' + id + (rp ? '.mcpack' : '.mcaddon'))));
  assert.equal(Object.keys(archive).length, variant.files);
  const json = (name) => JSON.parse(Buffer.from(archive[name]));
  const prefix = rp ? '' : 'RP/';
  const manifest = json(prefix + 'manifest.json');
  const manifests = rp ? [manifest] : [manifest, json('BP/manifest.json')];
  assert.deepEqual(
    manifests.flatMap((m) => m.modules.map((r) => r.type)),
    variant.modules,
  );
  for (const m of manifests) assert.deepEqual(m.header.min_engine_version, report.minEngine);
  if (!rp) {
    assert.deepEqual(manifests[1].dependencies, [
      { uuid: manifest.header.uuid, version: manifest.header.version },
    ]);
    const fn = 'BP/functions/skein/' + (id === 'bench' ? 'board' : id) + '.mcfunction';
    const commands = Buffer.from(archive[fn]).toString('utf8').trim().split('\n');
    assert.deepEqual(commands.slice(0, 4), [
      'tp @s 0.5 82 0.5 0 0',
      'fill -13 81 -13 13 107 13 black_concrete hollow',
      'hud @s hide all',
      'camera @s set minecraft:free pos 0.5 94 9.5 rot 0 180',
    ]);
    for (const line of commands.slice(4)) {
      const match = line.match(/^particle skein:([a-z0-9_]+) /);
      assert.ok(match && archive['RP/particles/' + match[1] + '.particle.json'], line);
    }
  }
  for (const [path, data] of Object.entries(archive)) {
    const loose = rp
      ? 'resource_packs/skein/' + path
      : path.replace(/^BP\//, 'behavior_packs/skein/').replace(/^RP\//, 'resource_packs/skein/');
    assert.deepEqual(readFileSync(join(out, loose)), Buffer.from(data));
    if (!path.endsWith('.particle.json')) continue;
    const { format_version, particle_effect: p } = json(path);
    assert.equal(format_version, report.formats.particle);
    assert.equal(
      path,
      prefix + 'particles/' + p.description.identifier.replace('skein:', '') + '.particle.json',
    );
    assert.ok(archive[prefix + p.description.basic_render_parameters.texture + '.png']);
  }
  return (name) => json(prefix + 'particles/' + name + '.particle.json').particle_effect.components;
}

test('Skein bench keeps the initial shape independent of the motion probes', (t) => {
  const p = pack(t, 'bench');
  assert.ok(!p('a1')[pos]);
  assert.deepEqual(p('b1')[pos].relative_position, [0, 0, 0]);
  assert.deepEqual(p('c1')[pos].relative_position, [0.42, 0, 0]);
  for (const key of ['a', 'b', 'c', 'd']) {
    for (const r of [2, 3]) {
      const c = p(key + r),
        swapped = p(key + (r + 2));
      assert.deepEqual(c, swapped);
      const before = (x) => Object.keys(x).indexOf(init) < Object.keys(x).indexOf(pos);
      assert.ok(before(c) && !before(swapped));
    }
    assert.equal(p(key + '6')['minecraft:emitter_local_space'], undefined);
    assert.deepEqual(p(key + '7')['minecraft:emitter_local_space'], { position: false });
  }
  const cells = f['bench-spread'].cells;
  assert.deepEqual(
    cells.a1[0].map((v) => v[1]),
    [0, 1, 2, 3, 4, 5],
  );
  assert.deepEqual(
    cells.d1[0].map((v) => v[1]),
    [5, 4, 3, 2, 1, 0],
  );
  assert.deepEqual(cells.b1, [[[680, 0]]]);
  assert.deepEqual(cells.c1, [[[1067, 0]]]);
  for (let r = 2; r <= 7; r++) {
    for (const key of ['a', 'b'])
      assert.deepEqual(
        cells[key + r][0].map((v) => v[1]),
        [0, 1, 2, 3, 4, 5],
      );
    for (const key of ['c', 'd']) {
      const points = cells[key + r][0];
      assert.equal(points.length, 1);
      assert.ok(Math.abs(points[0][0] - columns['abcd'.indexOf(key)] - 85) <= 1);
    }
  }
  for (const name of ['hold', 'return']) assert.deepEqual(f['bench-' + name], f['bench-spread']);
  assert.deepEqual(Object.values(f['bench-turned'].cells).flat(2), []);
});

test('Skein dial preserves all 288 tints and separates an X overlap from missing points', (t) => {
  const p = pack(t, 'dial');
  assert.equal(p('b3')[pos].relative_position[0], 'v.early');
  assert.equal(p('c3')[pos].relative_position[0], 'v.late');
  assert.deepEqual(p('b3')[init], p('c3')[init]);
  for (const [key, value] of Object.entries(excerpt('Line'))) assert.deepEqual(value, p('b3')[key]);
  assert.deepEqual(f['dial-early'], f['dial-early2']);
  for (const stamp of ['early', 'late', 'early2']) {
    const cells = f['dial-' + stamp].cells;
    assert.equal(Object.keys(cells).length, 16);
    for (const [key, lines] of Object.entries(cells)) {
      const r = Number(key[1]),
        col = 'abcd'.indexOf(key[0]);
      const sign = r === 2 || (r >= 3 && stamp === 'late') ? -1 : 1;
      assert.equal(lines.length, 6);
      lines.forEach((line, i) => {
        assert.equal(line.length, 1);
        const [[x, index]] = line;
        assert.equal(index, i);
        const expected = columns[col] + sign * (col === 2 ? 85 : (i - 2.5) * 34);
        assert.ok(Math.abs(x - expected) <= 2, stamp + ' ' + key + ' ' + x);
      });
    }
  }
});

test('Skein integer comparisons match the binary32 lifetime round trip at every position', (t) => {
  const p = pack(t, 'precision');
  const low = [],
    high = [];
  for (let n = 64; n < 256; n++) {
    const c = p('sec_' + n);
    assert.equal(c[instant].num_particles, 1);
    assert.equal(c[life].max_lifetime, 'v.i = v.i + 1; return ' + n + ' + v.i;');
    assert.equal(c['minecraft:particle_appearance_tinting'].color[1], 'v.result == ' + n + ' ? 0.85 : 0.22');
    const stored = Math.trunc(Math.fround(n * 1e9));
    const seconds = Math.fround(Math.fround(stored) / 1e9);
    if (seconds < n) low.push(n);
    if (seconds > n) high.push(n);
    assert.equal(Math.floor(seconds + 0.5), n);
  }
  assert.deepEqual(low, [72, 104, 144, 163, 195, 208, 227]);
  assert.equal(high.length, 8);
  for (const [name, phase, n, below, above] of [
    ['raw', 'A', 177, low, high],
    ['floor', 'B', 185, low, []],
    ['round', 'C', 192, [], []],
  ]) {
    const row = f['precision-' + name];
    assert.deepEqual([row.phase, row.equal, row.below, row.above, row.other], [phase, n, below, above, []]);
  }
  assert.deepEqual(f['precision-raw'], f['precision-again']);
});

test('Skein demo uses one RP, a round-trip index and an independent expiration expression', (t) => {
  const data = pack(t, 'cage')('cage');
  for (const [key, value] of Object.entries(excerpt('Index'))) assert.deepEqual(value, data[key]);
  assert.equal(data[instant].num_particles, 192);
  assert.deepEqual(data[life], {
    max_lifetime: 'v.i = v.i + 1; return 64 + v.i;',
    expiration_expression: 'v.particle_age >= 24',
  });
  const [x, y, z] = data[pos].relative_position;
  assert.ok(x.startsWith('v.step = math.floor(v.particle_lifetime + 0.5) - 64;'));
  assert.ok(x.includes('v.a = v.particle_age * 24;'));
  assert.equal(y, 'v.size0 * v.y0 + v.rise');
  assert.equal(z, 'v.size0 * (v.x0 * math.sin(v.a) + v.z0 * math.cos(v.a))');
  const points = reference();
  assert.equal(new Set(points.map((p) => p.xyz.join())).size, 176);
  assert.equal(points.filter((p) => p.colors.length === 3).length, 8);
});

test('Skein cage projections fit both cameras and two staggered emitters', () => {
  const { timing } = report;
  let sum = 0,
    total = 0,
    count = 0;
  for (const [image, reading] of Object.entries(f)) {
    for (const [view, m] of Object.entries(reading.fit ?? {})) {
      if ((image === 'field-left' && view === 'right') || (image === 'field-right' && view === 'left')) {
        assert.equal(m.hits, 0);
        continue;
      }
      assert.ok(m.hits >= 163 && m.outside <= 82);
      sum += m.hits;
      total += m.visible;
      count++;
      const field = ['left', 'right'].includes(view);
      const [start, end] = timing[field ? 'field' : view][image];
      const [delay0, delay1] = view === 'right' ? timing.field['field-fire'] : [0, 0];
      const ms = m.hundredths * 10;
      assert.ok(ms >= start - delay1 && ms <= end - delay0, image + ' ' + view);
    }
  }
  assert.deepEqual([sum, total, count], [2912, 2989, 17]);
  for (const tag of ['field-both', 'field-again']) {
    const { left, right } = f[tag].fit;
    assert.ok(Math.abs(left.hundredths - right.hundredths - 580) <= 4);
  }
  for (const label of ['left', 'both', 'again', 'right', 'clear', 'empty']) {
    const row = f['field-' + label];
    for (const side of ['left', 'right']) {
      const shown = [side, 'both', 'again'].includes(label);
      assert.ok(row[side].every((n) => (shown ? n > 500 : n === 0)));
    }
  }
  for (const [empty, a, b] of [
    ['cage-blank', 'cage-fade', 'cage-end'],
    ['near-empty', 'near-gone', 'near-late'],
  ]) {
    assert.equal(f[empty].bounds, null);
    assert.deepEqual(f[empty], f[a]);
    assert.deepEqual(f[empty], f[b]);
  }
});

test('Skein results match every retained PNG and both article excerpts', () => {
  assert.equal(Object.keys(f).length, 34);
  assert.deepEqual(measure(), f);
  for (const root of ['docs', 'i18n/en/docusaurus-plugin-content-docs/current']) {
    const page = readFileSync(root + '/rendering/particles.mdx', 'utf8');
    for (const name of ['Line', 'Index']) assert.ok(page.includes('<Skein' + name + ' />'));
    for (const [, name] of page.matchAll(/\/img\/rendering\/skein\/([a-z0-9-]+)\.png/g)) assert.ok(f[name]);
  }
});
