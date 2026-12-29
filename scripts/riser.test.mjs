import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/riser/build.mjs';
import { measure, views } from '../trials/addon-runtime/riser/measure.mjs';
import { blocks, sets } from '../trials/addon-runtime/riser/spec.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const log = JSON.parse(read('trials/addon-runtime/results/riser.json'));
const json = bytes => JSON.parse(Buffer.from(bytes).toString('utf8'));
const liquid = components => components['minecraft:liquid_detection'].detection_rules[0];
const getBlock = (files, name) => json(files['BP/blocks/' + name + '.json'])['minecraft:block'];
const axes = ['north', 'south', 'west', 'east'];

function make(t, name) {
  const root = mkdtempSync(join(tmpdir(), 'riser-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const out = join(root, 'build');
  build(name, out);
  assert.throws(() => build(name, out), { code: 'EEXIST' });
  const files = unzipSync(readFileSync(join(out, 'riser-' + name + '.mcaddon')));
  for (const [path, bytes] of Object.entries(files)) {
    const loose = path.replace(/^BP\//, 'behavior_packs/riser/').replace(/^RP\//, 'resource_packs/riser/');
    assert.deepEqual(Buffer.from(bytes), readFileSync(join(out, loose)), path);
  }
  const bp = json(files['BP/manifest.json']), rp = json(files['RP/manifest.json']);
  for (const [role, pack] of [['behavior', bp], ['resource', rp]]) {
    const entries = json(readFileSync(join(out, 'world_' + role + '_packs.json')));
    assert.deepEqual(entries, [{ pack_id: pack.header.uuid, version: pack.header.version }]);
    assert.deepEqual(pack.header.min_engine_version, [1, 26, 70]);
  }
  assert.deepEqual(bp.dependencies[0], { uuid: rp.header.uuid, version: rp.header.version });
  assert.equal(bp.modules.some(m => m.type === 'script'), name !== 'step');
  if (name !== 'step') assert.deepEqual(bp.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
  else assert.equal(bp.dependencies.length, 1);
  return files;
}

test('The script-free step and all four wet permutations match the bench', t => {
  const step = make(t, 'step'), bench = make(t, 'bench');
  assert.equal(Object.keys(step).filter(p => p.startsWith('BP/blocks/')).length, 1);
  assert.ok(!Object.keys(step).some(p => p.startsWith('BP/scripts/')));
  for (const path of ['BP/blocks/step.json', 'RP/textures/blocks/riser_wood.png', 'RP/textures/terrain_texture.json']) {
    assert.deepEqual(step[path], bench[path], path);
  }
  const models = pack => json(pack['RP/models/blocks/riser.geo.json'])['minecraft:geometry'];
  assert.deepEqual(models(step), models(bench).filter(m => m.description.identifier === 'geometry.riser.step'));
  const data = getBlock(step, 'step');
  assert.equal(data.description.identifier, 'riser:step');
  assert.deepEqual(data.description.traits['minecraft:placement_direction'].enabled_states, ['minecraft:cardinal_direction']);
  const entries = [data, ...data.permutations];
  const west = JSON.parse(read('src/examples/RiserWest.mdx').split('```json')[1].split('```')[0]);
  assert.deepEqual(west, entries[2]);
  assert.deepEqual(data.components['minecraft:collision_box'], [
    { min: [0, 0, 0], max: [16, 8, 16] }, { min: [0, 8, 0], max: [16, 16, 8] },
  ]);
  assert.equal(entries.length, axes.length);
  for (const [i, { condition, components }] of entries.entries()) {
    if (i) assert.equal(condition, "q.block_state('minecraft:cardinal_direction') == '" + axes[i] + "'");
    assert.equal(components['minecraft:transformation']?.rotation[1] ?? 0, [0, 180, 90, -90][i]);
    assert.deepEqual(liquid(components).stops_liquid_flowing_from_direction, [axes[i], 'down']);
    assert.equal(liquid(components).can_contain_liquid, true);
    assert.equal(liquid(components).use_liquid_clipping, true);
  }
});

test('The rig changes collision independently and leaves all six directions sealed for optical controls', t => {
  const pack = make(t, 'bench');
  assert.equal(Object.keys(blocks).length, 37);
  const components = id => getBlock(pack, id).components;
  const boxes = id => components(id)['minecraft:collision_box'];
  for (const [group, clip] of [['omit', undefined], ['off', false], ['on', true]]) {
    assert.equal(sets[group].length, 6);
    for (const id of sets[group]) {
      const rule = liquid(components(id));
      assert.equal(rule.use_liquid_clipping, clip);
      assert.deepEqual(rule.stops_liquid_flowing_from_direction, [...axes, 'up', 'down']);
    }
    assert.deepEqual(boxes('trim_' + group), boxes('half_' + group));
    assert.notDeepEqual(boxes('trim_' + group), boxes('step_' + group));
  }
  for (const id of [...sets.edges, 'alpha', 'blend']) assert.deepEqual(boxes(id), boxes('step'));
  const models = json(pack['RP/models/blocks/riser.geo.json'])['minecraft:geometry'];
  const cubes = id => models.find(m => m.description.identifier === 'geometry.riser.' + id).bones[0].cubes;
  assert.deepEqual(cubes('trim_on'), cubes('step_on'));
  assert.deepEqual(cubes('full_on'), cubes('half_on'));
  assert.deepEqual(sets.edges.map(id => cubes(id)[0].inflate ?? 0), [0, 0, 0.001, 0.03, 0.125, 0]);
  assert.equal(cubes('lip')[0].origin[2], -8.125);
  assert.equal(cubes('lip')[0].size[2], 16.125);
  assert.deepEqual(JSON.parse(Buffer.from(pack['BP/scripts/sets.js']).toString().split(' = ')[1].split(';')[0]), sets);
});

test('All 20 channels report four horizontal arms and an independent center', () => {
  const modes = ['out', ...axes, 'pair', 'across', 'still'];
  assert.equal(log.flow.length, 20 * modes.length);
  for (const mode of modes) {
    const rows = log.flow.filter(row => row.from === mode);
    assert.deepEqual(rows.map(r => r.id), sets.flow);
    for (const row of rows) {
      assert.deepEqual(row.ticks, [0, 8, 24, 60]);
      assert.equal(row.samples.length, 4);
      assert.match(row.allows, /^[01]{6}$/);
      for (const sample of row.samples) assert.equal(sample.length, 5);
    }
    if (mode in log.frames.channels) {
      const flags = rows.map(row => row.samples.at(-1).slice(1).map(v => +Number.isInteger(v)).join(''));
      assert.deepEqual(log.frames.channels[mode], flags, mode);
    }
  }
});

const find = (mode, id) => log.flow.find(row => row.from === mode && row.id === id);
const last = (mode, id) => find(mode, id).samples.at(-1);

test('Direct filling respects the explicit stop list, even when model, state or touch reaction differs', () => {
  for (const id of sets.flow) {
    const row = find('out', id);
    const arms = Array.from(row.allows.slice(0, 4), flag => flag === '1' ? 1 : '-');
    assert.deepEqual(last('out', id), [id === 'air' ? 0 : true, ...arms], id);
  }
  for (const [i, name] of axes.entries()) {
    const arms = [1, 1, 1, 1];
    arms[i] = '-';
    assert.deepEqual(last('out', 'step_' + name), [true, ...arms]);
  }
  for (const name of ['backed', 'clipped', 'turned', 'westward', 'solid', 'gate', 'oak_3']) {
    assert.deepEqual(last('out', name), [true, '-', 1, 1, 1], name);
  }
  assert.deepEqual(last('out', 'corrected'), [true, 1, '-', 1, 1]);
  assert.deepEqual(last('out', 'alternate'), [true, 1, 1, '-', 1]);
});

test('A moving source can enter open faces of a no-reaction step and reach depth two in the outlet', () => {
  for (const [dir, mode] of axes.entries()) {
    for (const id of sets.flow) {
      const row = find(mode, id);
      const wet = !row.blocking && row.allows[dir] === '1';
      const arms = Array.from(row.allows.slice(0, 4), (flag, side) =>
        side === dir ? 0 : wet && flag === '1' ? 2 : '-');
      assert.deepEqual(last(mode, id), [id === 'air' ? 1 : wet, ...arms], mode + ' ' + id);
    }
  }
  for (const id of sets.flow) assert.deepEqual(last('still', id), [false, '-', 0, '-', '-']);
  assert.deepEqual(last('south', 'clipped'), [true, '-', 0, 2, 2]);
  assert.deepEqual(last('south', 'solid'), [false, '-', 0, '-', '-']);
  for (const id of ['solid', 'oak_0', 'oak_2', 'oak_3']) {
    const row = find('south', id);
    assert.ok(row.can && row.blocking);
  }
});

test('Two opposite sources leave a different depth than one, even with one blocked face', () => {
  const pair = find('pair', 'step_north');
  assert.deepEqual(pair.samples, [[false, 0, 0, '-', '-'], [true, 0, 0, '-', '-'], [true, 0, 0, 1, 1], [true, 0, 0, 1, 1]]);
  assert.deepEqual(find('south', 'step_north').samples, [
    [false, '-', 0, '-', '-'], [true, '-', 0, '-', '-'], [true, '-', 0, 2, 2], [true, '-', 0, 2, 2],
  ]);
  assert.deepEqual(last('north', 'step_north'), [false, 0, '-', '-', '-']);
  assert.deepEqual(last('across', 'step_north'), [true, '-', 1, 0, 0]);
  assert.deepEqual(last('pair', 'solid'), [false, 0, 0, '-', '-']);
  assert.deepEqual(last('pair', 'air'), [0, 0, 0, 1, 1]);
});

test('Each sealed panel keeps six centers and no wet neighbors, including mismatched shape controls', () => {
  const seen = new Set();
  for (const panel of log.panels) {
    const key = panel.group + '/' + panel.view + '/' + panel.wet;
    seen.add(key);
    const expected = sets[panel.group].map(() => [panel.wet, '-', '-', '-', '-']);
    assert.deepEqual(panel.samples, expected, key);
  }
  for (const group of ['off', 'on', 'omit', 'edges', 'paint']) {
    for (const view of ['north', 'side']) assert.ok(seen.has(group + '/' + view + '/true'));
  }
  assert.deepEqual(log.warnings, []);
});

test('Unscaled captures reproduce the water surface, air beside the post and all four arms', () => {
  const photos = [...Object.keys(log.photos), ...log.supplement.cleanup, ...log.hand.frames, ...log.duplicate.frames];
  const paths = readdirSync(new URL('../static/img/rendering/riser/', import.meta.url));
  assert.deepEqual(paths.sort(), photos.map(name => name + '.png').sort());
  for (const name of [...Object.keys(views), ...Object.values(views).flat()]) assert.ok(name in log.photos);
  const data = measure();
  assert.deepEqual(data, log.frames);
  const hand = data.channels.hand;
  assert.deepEqual(hand['hand-dry'], ['0000', '0000', '0000', '0000']);
  assert.deepEqual(hand['hand-wet'], ['0111', '1011', '1101', '1110']);
  const { points, panels, aligned } = data;
  for (const mode of ['omit', 'off', 'on']) {
    assert.deepEqual(points[mode].back, points.dry.back);
    assert.ok(points[mode].lowerSide[2] > points[mode].lowerSide[0]);
    assert.ok(panels[mode][0][0] > 300);
  }
  assert.ok(points.dry.lowerSide[0] > points.dry.lowerSide[2]);
  assert.deepEqual(points.on.postRight, points.dry.postRight);
  assert.ok(points.off.postRight[0] < 80 && points.omit.postRight[0] < 80);
  assert.ok(panels['off-side'][5][0] > panels['on-side'][5][0] * 3);
  assert.equal(new Set(Object.values(aligned).map(v => v[1])).size, 1);
  assert.ok(aligned.off[0] > 0 && aligned.on[0] > 0);
  assert.ok(aligned.micro[0] > 0 && aligned.small[0] < aligned.micro[0] && aligned.large[0] < aligned.micro[0]);
  assert.ok(aligned.blend[0] > aligned.on[0]);
});

test('The malformed control repeats only north in the fourth well and uses separate pack IDs', t => {
  const files = make(t, 'duplicate');
  const rule = liquid(getBlock(files, 'clipped').components);
  assert.deepEqual(rule.stops_liquid_flowing_from_direction, ['north', 'down', 'north']);
  const bench = make(t, 'bench');
  for (const [path, bytes] of Object.entries(files)) {
    if (path.endsWith('manifest.json')) {
      assert.notEqual(json(bytes).header.uuid, json(bench[path]).header.uuid);
    } else if (path !== 'BP/blocks/clipped.json') assert.deepEqual(bytes, bench[path], path);
  }
  const bad = log.duplicate;
  assert.deepEqual(bad.errors, []);
  assert.deepEqual(bad.diagnostic, ['Detected duplicate direction in "stops_liquid_flowing_from_direction" field: "north"']);
  for (const mode of ['north', 'out']) {
    const byId = id => bad.rows.find(row => row.from === mode && row.id === id);
    const clipped = byId('clipped');
    assert.equal(clipped.allows, '111111');
    assert.deepEqual(clipped.samples, byId('open').samples);
    assert.deepEqual(byId('backed'), find(mode, 'backed'));
    assert.equal(find(mode, 'clipped').allows, '011101');
    const regular = log.frames.channels[mode];
    const changed = log.frames.channels['duplicate-' + mode];
    assert.deepEqual(changed, regular.map((bits, i) => i === 3 ? '1111' : bits));
  }
});

test('Clearing exposed water distinguishes single, paired and directly filled centers in the photos', () => {
  const extra = log.supplement;
  assert.equal(log.preClear.length, 80);
  for (const mode of extra.modes) {
    const before = log.frames.channels['before-' + mode];
    const after = log.frames.channels['drain-' + mode];
    const rows = log.preClear.filter(row => row.from === mode);
    assert.deepEqual(rows.map(row => row.id), sets.flow);
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      assert.deepEqual(row.samples.at(-1), last(mode, row.id));
      assert.equal(before[i], row.samples.at(-1).slice(1).map(c => +Number.isInteger(c)).join(''));
      const dry = mode === 'south' || row.id === 'air' || (mode !== 'out' && row.blocking);
      assert.equal(after[i], dry ? '0000' : row.allows.slice(0, 4), mode + ' ' + row.id);
    }
  }
});
