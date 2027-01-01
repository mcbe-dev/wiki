import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/lumen/build.mjs';
import { measure, probes } from '../trials/addon-runtime/lumen/measure.mjs';
import { demos, matrix, levels, ramp, variants } from '../trials/addon-runtime/lumen/probes.mjs';
import { paths } from '../trials/addon-runtime/lumen/paths.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const record = JSON.parse(read('trials/addon-runtime/results/lumen.json'));
const frames = record.frames;
const json = bytes => JSON.parse(Buffer.from(bytes).toString('utf8'));

function unpack(t, stage) {
  const temp = mkdtempSync(join(tmpdir(), 'lumen-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const out = join(temp, stage);
  build(stage, out);
  const demo = stage === 'sparks';
  const archive = unzipSync(readFileSync(join(out, 'lumen-' + stage + (demo ? '.mcpack' : '.mcaddon'))));
  for (const [name, bytes] of Object.entries(archive)) {
    const file = demo ? 'resource_packs/lumen/' + name
      : name.replace(/^BP\//, 'behavior_packs/lumen/').replace(/^RP\//, 'resource_packs/lumen/');
    assert.deepEqual(Buffer.from(bytes), readFileSync(join(out, file)), name);
  }
  const active = pack => json(readFileSync(join(out, 'world_' + pack + '_packs.json')));
  const rp = json(archive[demo ? 'manifest.json' : 'RP/manifest.json']);
  assert.deepEqual(active('resource'), [{ pack_id: rp.header.uuid, version: rp.header.version }]);
  assert.deepEqual(rp.header.min_engine_version, [1, 26, 70]);
  assert.deepEqual(rp.capabilities, stage === 'noflag' ? undefined : ['pbr']);
  if (demo) {
    assert.deepEqual(active('behavior'), []);
    assert.deepEqual(rp.modules.map(m => m.type), ['resources']);
    assert.ok(Object.keys(archive).every(k => /^(manifest\.json|particles\/|textures\/particle\/)/.test(k)));
  } else {
    const bp = json(archive['BP/manifest.json']);
    assert.deepEqual(active('behavior'), [{ pack_id: bp.header.uuid, version: bp.header.version }]);
    assert.deepEqual(bp.dependencies, [
      { uuid: rp.header.uuid, version: rp.header.version }, { module_name: '@minecraft/server', version: '2.12.0' },
    ]);
  }
  return archive;
}

test('Lumen RP alone carries the six measured effects and both article examples', t => {
  const demo = unpack(t, 'sparks'), room = unpack(t, 'room');
  const ids = record.sparks.commands.map(s => s.split(' ')[1].split(':')[1]);
  assert.deepEqual(ids, Object.keys(demos));
  assert.deepEqual(ids, record.columns.parade);
  for (const [name, data] of Object.entries(demo)) {
    if (name !== 'manifest.json') assert.deepEqual(data, room['RP/' + name], name);
  }
  for (const id of ids) {
    const { description, components } = json(demo['particles/' + id + '.json']).particle_effect;
    assert.equal(description.identifier, 'lumen:' + id);
    assert.ok(demo[description.basic_render_parameters.texture + '.png']);
    assert.equal(components['minecraft:emitter_rate_instant'].num_particles, id === 'stack' ? 6 : 1);
    assert.equal(components['minecraft:particle_lifetime_expression'].max_lifetime, 16);
    assert.equal('minecraft:particle_appearance_lighting' in components, id === 'shade');
  }
  const examples = [...read('src/examples/LumenParticle.mdx').matchAll(/```json\s+([\s\S]*?)```/g)];
  assert.deepEqual(examples.map(m => JSON.parse(m[1])), [
    json(demo['textures/particle/lumen_hot.texture_set.json']),
    json(demo['particles/ember.json']).particle_effect.description.basic_render_parameters,
  ]);
});

test('Removing only pbr leaves the same grids, colors, mode sign and zero-light controls', t => {
  const room = unpack(t, 'room'), noflag = unpack(t, 'noflag');
  assert.deepEqual(Object.keys(room).sort(), Object.keys(noflag).sort());
  for (const [name, bytes] of Object.entries(room)) {
    if (name === 'RP/manifest.json') {
      const { capabilities, ...rest } = json(bytes);
      assert.deepEqual(capabilities, ['pbr']);
      assert.deepEqual(rest, json(noflag[name]));
    } else assert.deepEqual(bytes, noflag[name], name);
  }
  const rc = Buffer.from(room['RP/render_controllers/indicator.json']).toString();
  assert.match(rc, /graphics_mode_is_any\('deferred'\).*graphics_mode_is_any\('fancy'\)/);
  for (const key of ['zero', 'hot']) {
    assert.equal(json(room['BP/blocks/' + key + '.json'])['minecraft:block'].components['minecraft:light_emission'], 0);
  }
  assert.deepEqual(levels, record.columns.ramp);
  assert.deepEqual(variants.map(v => 'particles_' + v.material + (v.light ? ' lighting' : ' plain')), record.rows);
  for (const grid of [matrix, ramp]) {
    for (const [r, row] of grid.entries()) {
      for (const name of row) {
        const { components, description } = json(room['RP/particles/' + name + '.json']).particle_effect;
        assert.equal(description.basic_render_parameters.material, 'particles_' + variants[r].material);
        assert.equal('minecraft:particle_appearance_lighting' in components, variants[r].light);
        assert.deepEqual(room['RP/' + description.basic_render_parameters.texture + '.png'], room['RP/textures/particle/lumen_hot.png']);
      }
    }
  }
});

test('Path lab compares matching, deliberately misnamed and unlinked texture sets on every row', t => {
  const pack = unpack(t, 'paths');
  for (const [col, [path, test]] of paths.entries()) {
    const base = 'RP/textures/' + path;
    assert.deepEqual(pack[base + '.png'], pack['RP/textures/particle/lumen_hot.png']);
    assert.equal(Boolean(pack[base + '.texture_set.json']), !['misnamed', 'orphan'].includes(test));
    if (test === 'orphan') assert.ok(pack[base + '_mer.png']);
    else {
      const set = json(pack[base + (test === 'misnamed' ? '_other' : '') + '.texture_set.json']);
      assert.equal(set.format_version, test === 'legacy' ? '1.16.100' : '1.21.30');
      assert.equal(set['minecraft:texture_set'].color, path.split('/').at(-1));
      assert.deepEqual(set['minecraft:texture_set'].metalness_emissive_roughness, [0, 255, 0]);
    }
    for (const [r, variant] of variants.entries()) {
      const { description, components } = json(pack['RP/particles/route_' + r + '_' + col + '.json']).particle_effect;
      assert.equal(description.basic_render_parameters.texture, 'textures/' + path);
      assert.equal(description.basic_render_parameters.material, 'particles_' + variant.material);
      assert.equal('minecraft:particle_appearance_lighting' in components, variant.light);
    }
  }
});

test('All original image patches reproduce the recorded RGB data and have a source view', () => {
  const names = ['room', 'paths', 'noflag'].flatMap(k => record[k].flatMap(v => v.frames ?? []));
  names.push(...record.sparks.frames);
  assert.equal(names.length, 26);
  assert.deepEqual(names.sort(), Object.keys(frames).sort());
  assert.deepEqual(probes, record.captures.single);
  assert.deepEqual(measure(), frames);
});

test('All eight rows distinguish a valid VV set, the emissive ramp, and Fancy lighting', () => {
  for (const [name, data] of Object.entries(frames)) {
    if (name === 'sparks') continue;
    const [red, , blue] = data.badge;
    assert.equal(blue > red, /^(fancy|noflag)-/.test(name), name);
  }
  assert.deepEqual(frames['noflag-matrix'].centers, frames['fancy-matrix'].centers);
  assert.deepEqual(frames['fancy-blocks'].tiles[0], frames['fancy-blocks'].tiles[1]);
  assert.ok(frames['vv-blocks'].tiles[0][0] < 40 && frames['vv-blocks'].tiles[1][0] > 240);
  for (let i = 0; i < 8; i++) {
    for (const name of ['vv-matrix', 'vv-matrix-bloom0', 'vv-repeat', 'vv-repeat-bloom0']) {
      const row = frames[name].centers[i];
      assert.ok(row.slice(0, 2).every(([r]) => r < 50));
      assert.ok(row.slice(2).every(([r]) => r > 235));
    }
    for (const name of ['paths-bloom0', 'paths-bloom1']) {
      const row = frames[name].centers[i];
      assert.ok(row.slice(0, 5).every(([r]) => r > 235));
      assert.ok(row.slice(5).every(([r]) => r < 50));
    }
    const rampRow = frames['vv-ramp'].centers[i].map(rgb => rgb[1]);
    assert.equal(rampRow.length, 7);
    assert.ok(rampRow.every((v, j) => !j || v > rampRow[j - 1]));
    const fancy = frames['fancy-matrix'].centers[i];
    for (const rgb of fancy) assert.deepEqual(rgb, fancy[0]);
    assert.ok(i % 2 ? fancy[0][0] < 40 : fancy[0][0] > 235);
    assert.ok(frames['fancy-day'].centers[i][0][0] > 210);
  }
});

test('The sign, bloom, painted halo and measured light levels remain distinct observations', () => {
  for (const key of ['room', 'paths', 'noflag']) {
    const log = record[key];
    assert.equal(log[0].bulb, 'minecraft:light_block_15');
    assert.deepEqual(log.at(-1), { kind: 'finish', cleared: true });
    for (const { action, count, before, after } of log.slice(1, -1)) {
      const open = ['build', 'open', 'day'].includes(action);
      const lamp = ['lamp', 'lit'].includes(action);
      const expected = lamp ? [[15, 0], [14, 0], [13, 0], [11, 0], [13, 0]] : Array(5).fill(open ? [15, 15] : [0, 0]);
      assert.deepEqual(before, expected);
      assert.deepEqual(after, expected);
      if (action === 'matrix') assert.equal(count, key === 'paths' ? 56 : 48);
      if (['ember', 'lit'].includes(action)) assert.equal(count, 1);
    }
  }
  const off = frames['ember-bloom0'], on = frames['ember-bloom1'];
  assert.ok(off.source[0] > 240 && on.source[0] > 240);
  assert.equal(probes.outside[0] - probes.source[0], 135);
  assert.deepEqual(off.outside, [15, 14, 13]);
  assert.deepEqual(on.outside, [104, 81, 43]);
  assert.ok(on.floor[0] > off.floor[0] && frames['lit-bloom0'].floor[0] > on.floor[0]);
  const { diagonal } = frames['vv-parade-bloom0'];
  assert.ok(diagonal[3][0] < 15 && diagonal[4][0] > 200);
  for (const name of ['vv-parade', 'vv-parade-bloom0', 'sparks']) {
    const [zero, ember, shade, star, halo, stack] = frames[name].centers;
    assert.ok(zero[0] < 40 && [ember, shade, star, halo].every(rgb => rgb[0] > 235));
    assert.ok(stack[2] > halo[2] && stack[2] > 225);
  }
});
