import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { inflateSync } from 'node:zlib';
import { unzipSync } from 'fflate';
import { headingsOf } from './page-checks.mjs';
import { cases, files, generate, model } from '../trials/addon-runtime/leafmask.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const trial = 'trials/addon-runtime/';
const gallery = new URL('static/img/design/addon-runtime/leafmask/', root);
const data = JSON.parse(read(trial + 'results/leafmask.json'));
const rp = 'resource_packs/probe/', bp = 'behavior_packs/probe/';
const attach = (pack, key) => JSON.parse(pack[rp + 'attachables/leafmask_' + key + '.json'])['minecraft:attachable'].description;

// Read only the small set of unmodified, non-interlaced 8-bit RGBA captures in this trial.
function channels(name) {
  const buf = readFileSync(new URL(name, gallery));
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  const width = buf.readUInt32BE(16), height = buf.readUInt32BE(20);
  assert.deepEqual([width, height, ...buf.subarray(24, 29)], [1120, 619, 8, 6, 0, 0, 0]);
  const chunks = [];
  for (let at = 8; at < buf.length;) {
    const size = buf.readUInt32BE(at);
    if (buf.toString('ascii', at + 4, at + 8) === 'IDAT') chunks.push(buf.subarray(at + 8, at + 8 + size));
    at += size + 12;
  }
  const pixels = inflateSync(Buffer.concat(chunks));
  const stride = 1 + width * 4;
  assert.equal(pixels.length, stride * height);
  function paeth(left, above, diagonal) {
    const a = Math.abs(above - diagonal), b = Math.abs(left - diagonal);
    const c = Math.abs(left + above - 2 * diagonal);
    return a <= b && a <= c ? left : b <= c ? above : diagonal;
  }
  for (let row = 0; row < pixels.length; row += stride) {
    const f = pixels[row];
    assert.ok(f >= 0 && f <= 4);
    if (!f) continue;
    for (let n = row + 1; n < row + stride; n++) {
      const a = n > row + 4 ? pixels[n - 4] : 0;
      const b = row ? pixels[n - stride] : 0;
      const c = row && n > row + 4 ? pixels[n - stride - 4] : 0;
      pixels[n] += f === 1 ? a : f === 2 ? b : f === 3 ? (a + b) >> 1 : paeth(a, b, c);
    }
  }
  return (x, y) => [0, 1, 2].map(k => {
    const values = [];
    for (let v = y - 3; v <= y + 3; v++) for (let u = x - 3; u <= x + 3; u++)
      values.push(pixels[stride * v + 1 + u * 4 + k]);
    return values.sort((a, b) => a - b)[24];
  });
}

test('the documented cube is the generated headpiece and the transparent fringe has exactly two faces', () => {
  const code = read('src/examples/Leafmask.mdx').split('```json\n')[1].split('```')[0];
  const cube = shape => model(shape)['minecraft:geometry'][0].bones[0].cubes[0];
  assert.deepEqual(JSON.parse(code), cube('baked'));
  assert.deepEqual(Object.keys(cube('mask').uv), ['north', 'east']);
  assert.equal(cube('mask').inflate, 0.08);
  const vanilla = files('vanilla'), match = files('match');
  for (const pack of [vanilla, match]) {
    assert.deepEqual(JSON.parse(pack['world_behavior_packs.json']), []);
    assert.equal(attach(pack, 'baked').item, 'minecraft:grass_block');
  }
  assert.equal(attach(vanilla, 'baked').identifier, 'aw:leafmask_grass');
  assert.equal(attach(match, 'baked').identifier, 'minecraft:grass_block');
  assert.deepEqual(readFileSync(new URL('linkedproof.png', gallery)), readFileSync(new URL('match.png', gallery)));
});

test('all 40 equipment writes and head-slot assertions succeeded on the generated lab items', () => {
  const lab = files('lab');
  assert.equal(data.events[0][1], 'ready');
  assert.equal(data.events.length, 11);
  const seen = new Set();
  for (const [, op, kind, row] of data.events.slice(1)) {
    assert.equal(kind, op === 'mob' ? 'minecraft:husk' : 'minecraft:armor_stand');
    assert.equal(row.length, 4);
    for (const [name, , written, readBack] of row) {
      assert.deepEqual([written, readBack], [1, 1]);
      assert.equal(attach(lab, name).identifier, 'aw:leafmask_' + name);
      seen.add(name);
    }
    if (['turn', 'trim', 'leaves'].includes(op)) assert.deepEqual(row.map(r => r[1]), [0, 90, 180, -90]);
  }
  assert.deepEqual([...seen].sort(), Object.keys(cases).sort());
  for (const [key, path] of [['raw', 'grass_side'], ['car', 'grass_side_carried']])
    assert.equal(attach(lab, key).textures.sides, 'textures/blocks/' + path);
  assert.equal(JSON.parse(lab[bp + 'manifest.json']).dependencies[0].version, '2.12.0');
});

test('recompute the unmodified screen medians and check gray controls and the three rotations', () => {
  const { x, y, screens } = data.medians;
  for (const [key, expected] of Object.entries(screens)) {
    const read = channels(key + '.png');
    for (const part of Object.keys(y)) assert.deepEqual(x.map(u => read(u, y[part])), expected[part]);
  }
  const green = ([r, g, b]) => g > r + 25 && g > b + 25;
  const gray = ([r, g, b]) => r === g && g === b;
  for (const key of ['entity', 'armor']) assert.ok(screens[key].edge.slice(0, 3).every(gray));
  assert.ok(screens.fringe.edge.slice(1).every(gray));
  assert.deepEqual(screens.layers.edge.map(green), [false, true, true, false]);
  for (const key of ['turn', 'trim', 'leaves']) {
    assert.deepEqual(screens[key].edge.map(green), [true, false, false, true]);
    assert.ok(screens[key].top.every(green));
    assert.ok(!screens[key].soil.some(green));
  }
});

test('exported samples use head-only render controllers and contain no scripts or lab item overrides', () => {
  const dir = mkdtempSync(join(tmpdir(), 'leafmask-'));
  try {
    const out = join(dir, 'Leafmask.mcaddon'), single = join(dir, 'LeafmaskGrass.mcpack');
    generate(out, 'demo');
    generate(single, 'grass');
    assert.throws(() => generate(out, 'demo'), { code: 'EEXIST' });
    assert.throws(() => generate(single, 'grass'), { code: 'EEXIST' });
    const demo = unzipSync(readFileSync(out)), grass = unzipSync(readFileSync(single));
    const behavior = unzipSync(demo['Leafmask-BP.mcpack']), resources = unzipSync(demo['Leafmask-RP.mcpack']);
    const value = (pack, key) => JSON.parse(Buffer.from(pack[key]).toString());
    assert.deepEqual(Object.keys(behavior).sort(), ['items/leafmask_baked.json', 'items/leafmask_split.json', 'manifest.json']);
    assert.equal(value(behavior, 'manifest.json').dependencies[0].uuid, value(resources, 'manifest.json').header.uuid);
    for (const [pack, names] of [[grass, ['baked']], [resources, ['baked', 'split']]]) {
      assert.deepEqual(value(pack, 'manifest.json').modules.map(m => m.type), ['resources']);
      assert.deepEqual(Object.keys(pack).filter(p => p.startsWith('attachables/')).sort(),
        names.map(k => 'attachables/leafmask_' + k + '.json'));
      const all = value(pack, 'render_controllers/leafmask.json').render_controllers;
      for (const key of names) {
        const d = value(pack, 'attachables/leafmask_' + key + '.json')['minecraft:attachable'].description;
        assert.equal(d.item, pack === grass ? 'minecraft:grass_block' : undefined);
        assert.equal(d.render_controllers.length, key === 'baked' ? 1 : 3);
        for (const row of d.render_controllers) {
          const [id, condition] = Object.entries(row)[0];
          assert.equal(condition, "c.item_slot == 'head'");
          assert.ok(all[id]);
        }
      }
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('both articles share the cube and link the comparison screenshots', () => {
  for (const root of ['docs/', 'i18n/en/docusaurus-plugin-content-docs/current/']) {
    const doc = read(root + 'rendering/attachables-and-items.mdx');
    assert.ok(doc.includes('](#grass-on-selected-faces)'));
    assert.doesNotMatch(doc, /^#{1,6} .*\{#[^}]+\}\s*$/m);
    if (root.startsWith('i18n/')) {
      assert.equal(headingsOf(doc).filter(h => h.id === 'grass-on-selected-faces').length, 1);
    }
    assert.ok(doc.includes('<Leafmask />'));
    assert.ok(doc.includes("c.item_slot == 'head'"));
    for (const picture of readdirSync(gallery)) {
      assert.match(picture, /^[a-z]+\.png$/);
      assert.ok(doc.includes('/img/design/addon-runtime/leafmask/' + picture), picture);
    }
  }
});
