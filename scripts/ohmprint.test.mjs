import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { inflateSync } from 'node:zlib';
import { unzipSync } from 'fflate';
import { files, generate } from '../trials/addon-runtime/ohmprint.mjs';
import { commands } from '../trials/addon-runtime/ohmprint-rp.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8');
const trial = 'trials/addon-runtime/';
const gallery = new URL('static/img/design/addon-runtime/ohmprint/', root);
const data = JSON.parse(read(trial + 'results/ohmprint.json'));
const rp = 'resource_packs/probe/';
const bp = 'behavior_packs/probe/';
const forward = Array.from({ length: 16 }, (_, i) => 15 - i);
const reverse = forward.toReversed();
const by = op => data.events.filter(row => row[1] === op);

// Read only the small set of unmodified, non-interlaced 8-bit RGBA captures in this trial.
function channels(name) {
  const buf = readFileSync(new URL(name, gallery));
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  const width = buf.readUInt32BE(16), height = buf.readUInt32BE(20);
  assert.deepEqual([width, height, ...buf.subarray(24, 29)], [1302, 720, 8, 6, 0, 0, 0]);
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
  return (x0, y, component) => reverse.map(i => {
    const x = Math.round(x0 + i * 71.27);
    const samples = [];
    for (let v = y - 3; v <= y + 3; v++) for (let u = x - 3; u <= x + 3; u++)
      samples.push(pixels[stride * v + 1 + u * 4 + component]);
    return samples.sort((a, b) => a - b)[24];
  });
}

test('the RP-only worlds have no behavior pack and the two arrays reverse independently of their assets', () => {
  const first = files('atlas'), last = files('reverse');
  for (const pack of [first, last, files('remap'), files('band')]) {
    assert.deepEqual(JSON.parse(pack['world_behavior_packs.json']), []);
    assert.ok(!Object.keys(pack).some(p => p.startsWith(bp)));
  }
  const textures = pack => JSON.parse(pack[rp + 'textures/terrain_texture.json']).texture_data;
  for (const k of ['redstone_dust_line', 'redstone_dust_cross']) {
    const paths = textures(first)[k].textures;
    assert.equal(new Set(paths).size, 16);
    assert.deepEqual(paths.toReversed(), textures(last)[k].textures);
    for (const path of paths) assert.deepEqual(first[rp + path + '.png'], last[rp + path + '.png']);
  }
  for (const kind of ['line', 'cross']) {
    assert.deepEqual(files('band')[rp + 'textures/blocks/aw_ohmprint_band_' + kind + '.png'],
      files('remap')[rp + 'textures/blocks/aw_ohmprint_' + kind + '_0.png']);
  }
});

test('median channels come from captured pixels, with both 16-cell confirmation strips lit', () => {
  assert.deepEqual(readdirSync(gallery).sort(), Object.keys(data.captures).sort());
  for (const [name, row] of Object.entries(data.captures)) {
    if (!row.expected) continue;
    const sample = channels(name);
    const phase = name.endsWith('-off.png') ? 'off' : name.endsWith('-reverse.png') ? 'reverse' : 'forward';
    const { verify } = commands(phase);
    assert.equal(verify.length, 32);
    for (const [i, command] of verify.entries()) {
      const x = i % 16 - 8, z = i < 16 ? 0 : 4;
      assert.equal(command, '/execute if block ' + x + ' 64 ' + z + ' redstone_wire ["redstone_signal"=' +
        row.expected[i % 16] + '] run setblock ' + x + ' 63 ' + (z ? 6 : 1) + ' lime_concrete');
    }
    assert.ok(row.verified);
    for (const y of [310, 683]) {
      assert.ok(sample(80.5, y, 1).every(v => v > 130));
      assert.ok(sample(80.5, y, 0).every(v => v < 140));
    }
    assert.deepEqual(sample(58.5, 240, 0), row.lineRed);
    assert.deepEqual(sample(80.5, 240, 1), row.centerGreen);
    assert.deepEqual(sample(80.5, 535, 1), row.crossGreen);
    for (const [i, n] of row.expected.entries()) {
      const f = n / 15;
      assert.ok(Math.abs(row.lineRed[i] - (n === 0 ? 0.3 : 0.4 + 0.6 * f) * 251) < 2);
      if (/^(band|remap)/.test(name)) {
        assert.equal(row.centerGreen[i], row.crossGreen[i]);
        assert.equal(row.centerGreen[i], n > 12 ? [6, 27, 49][n - 13] : 0);
        assert.ok(Math.abs(row.centerGreen[i] - Math.max(0, 0.7 * f * f - 0.5) * 251) < 2);
      }
    }
  }
});

test('384 state and net-power readings match before, during and after using the meter', () => {
  assert.deepEqual(by('done').map(r => r[2]), [1, 2]);
  assert.equal(by('failed').length, 0);
  const expected = { forward, reverse, both: reverse.map(i => Math.max(i, 15 - i)), off: Array(16).fill(0) };
  let readings = 0;
  for (const [key, values] of Object.entries(expected)) for (const phase of ['before', 'held', 'after']) {
    const records = by(key + '/' + phase);
    assert.equal(records.length, 2);
    for (const [, , state, power, visible, noPass, pass, item] of records) {
      assert.deepEqual(state, values);
      assert.deepEqual(power, values);
      assert.deepEqual(noPass, ['minecraft:white_concrete', 0, 63, 0]);
      assert.deepEqual(pass, ['minecraft:redstone_wire', 0, 64, 0]);
      assert.equal(item, phase === 'held' ? 'aw:ohmprint' : null);
      const cells = visible.toSorted((a, b) => a[0] - b[0]);
      assert.deepEqual(cells, phase === 'held' ? state.map((n, i) => [i - 8, 0, n]) : []);
      readings += state.length;
    }
  }
  assert.equal(readings, 384);
  for (const r of by('z')) assert.deepEqual(r[4].toSorted((a, b) => a[1] - b[1]).map(c => c[2]), forward);
  for (const r of by('gap')) assert.deepEqual(r[4].map(c => c[0]), [0, -1, -2, 1, 2, 3]);
  for (const r of by('miss')) assert.deepEqual(r[4], []);
});

test('the article and the probe preserve zero, reject invalid states, stop at a gap and bound each arm', () => {
  const src = read(trial + 'ohmprint-probe.js').replaceAll('\r', '');
  const snippet = read('src/examples/Ohmprint.mdx').split('```js')[1].split('```')[0].replaceAll('\r', '');
  assert.ok(snippet.includes(src.split('export function scan')[0].split('\n').slice(1).join('\n').trim()));
  const { scan, signal } = runInNewContext(src.replaceAll('export function', 'function') + '\n({scan,signal})');
  const wire = n => ({ typeId: 'minecraft:redstone_wire', permutation: { getState: k => k === 'redstone_signal' ? n : undefined } });
  assert.equal(signal(wire(0)), 0);
  for (const n of [null, -1, 16, NaN, 1.5, '0']) assert.equal(signal(wire(n)), undefined);
  assert.equal(signal({ typeId: 'minecraft:stone' }), undefined);
  const center = wire(9);
  center.offset = ({ x }) => wire(7);
  assert.equal(scan(center, 'x').length, 17);
  center.offset = ({ x }) => {
    if (x < -1) throw Error('unloaded');
    return x === 3 ? { typeId: 'minecraft:air' } : wire(7);
  };
  assert.equal(scan(center, 'x').length, 4);
  assert.equal(scan(center, 'y').length, 0);
});

test('the standalone sample has 16 atlas cells and uses only a personal particle on a five-tick interval', () => {
  const demo = files('demo');
  assert.equal(demo[bp + 'scripts/ohmprint-lab.js'], undefined);
  const src = demo[bp + 'scripts/ohmprint.js'].toString() + demo[bp + 'scripts/ohmprint-probe.js'].toString();
  assert.match(src, /player.spawnParticle/);
  assert.match(src, /includePassableBlocks: true, maxDistance: 8/);
  assert.match(src, /EquipmentSlot.Mainhand/);
  assert.match(src, /}, 5\);/);
  assert.doesNotMatch(src, /setType|setPermutation|spawnEntity|runCommand|setEquipment|teleport|gameRules/);
  for (const n of reverse) {
    const file = JSON.parse(demo[rp + 'particles/ohmprint_' + n + '.particle.json']).particle_effect;
    assert.equal(file.description.identifier, 'aw:ohmprint_' + n);
    assert.equal(file.components['minecraft:particle_lifetime_expression'].max_lifetime, 0.32);
    const uv = file.components['minecraft:particle_appearance_billboard'].uv;
    assert.deepEqual(uv.uv, [32 * (n % 4), 32 * Math.floor(n / 4)]);
    assert.deepEqual(uv.uv_size, [32, 32]);
  }
});

test('fresh archives keep the RP and the meter separate and refuse to overwrite', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ohmprint-'));
  try {
    const addon = join(dir, 'Ohmprint.mcaddon'), band = join(dir, 'OhmprintBand.mcpack');
    generate(addon, 'demo');
    generate(band, 'band');
    assert.throws(() => generate(addon, 'demo'), { code: 'EEXIST' });
    assert.throws(() => generate(band, 'band'), { code: 'EEXIST' });
    const meter = unzipSync(readFileSync(addon)), rpOnly = unzipSync(readFileSync(band));
    const manifest = p => JSON.parse(Buffer.from(p['manifest.json']).toString());
    assert.deepEqual(Object.keys(meter).sort(), ['Ohmprint-BP.mcpack', 'Ohmprint-RP.mcpack']);
    const behavior = manifest(unzipSync(meter['Ohmprint-BP.mcpack']));
    assert.equal(behavior.dependencies[0].version, '2.12.0');
    assert.equal(behavior.dependencies[1].uuid, manifest(unzipSync(meter['Ohmprint-RP.mcpack'])).header.uuid);
    assert.equal(Object.keys(rpOnly).length, 4);
    assert.deepEqual(manifest(rpOnly).modules.map(m => m.type), ['resources']);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
