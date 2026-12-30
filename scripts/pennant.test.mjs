import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/pennant/build.mjs';
import { materials, rooms, tilt, tilts } from '../trials/addon-runtime/pennant/effects.mjs';
import { scan } from '../trials/addon-runtime/pennant/measure.mjs';
import { compare, projected } from '../trials/addon-runtime/pennant/headings.mjs';

const result = JSON.parse(readFileSync('trials/addon-runtime/results/pennant.json'));
const f = result.frames;
const capture = name => readFileSync('static/img/rendering/pennant/' + name + '.png');
const example = name => JSON.parse(readFileSync('src/examples/Pennant' + name + '.mdx', 'utf8').trim()
  .replace(/^```json\s+|\s+```$/g, ''));
const billboard = 'minecraft:particle_appearance_billboard';
const space = 'minecraft:emitter_local_space';
const motion = 'minecraft:particle_motion_parametric';
const lifetime = 'minecraft:particle_lifetime_events';

function trial(t, stage) {
  const root = mkdtempSync(join(tmpdir(), 'pennant-')), out = join(root, stage);
  t.after(() => rmSync(root, { force: true, recursive: true }));
  build(stage, out);
  assert.throws(() => build(stage, out), /EEXIST/);
  const variant = result.variants.find(v => v.id === stage);
  const rp = variant.modules.length === 1;
  const files = unzipSync(readFileSync(join(out, 'pennant-' + stage + (rp ? '.mcpack' : '.mcaddon'))));
  const json = name => JSON.parse(Buffer.from(files[name]));
  assert.equal(Object.keys(files).length, variant.files);
  for (const [name, bytes] of Object.entries(files)) {
    const path = rp ? 'resource_packs/pennant/' + name :
      name.replace(/^BP\//, 'behavior_packs/pennant/').replace(/^RP\//, 'resource_packs/pennant/');
    assert.deepEqual(readFileSync(join(out, path)), Buffer.from(bytes), name);
    if (name.endsWith('.particle.json')) {
      const { format_version, particle_effect: effect } = json(name);
      assert.equal(format_version, result.formats.particle);
      const id = effect.description.identifier;
      assert.equal(name, (rp ? '' : 'RP/') + 'particles/' + id.replace('pennant:', '') + '.particle.json');
      assert.ok(files[(rp ? '' : 'RP/') + effect.description.basic_render_parameters.texture + '.png']);
    }
  }
  const resource = json((rp ? '' : 'RP/') + 'manifest.json');
  const behavior = rp ? null : json('BP/manifest.json');
  const manifests = [behavior, resource].filter(Boolean);
  assert.deepEqual(manifests.flatMap(m => m.modules.map(v => v.type)), variant.modules);
  if (behavior) assert.deepEqual(behavior.dependencies, [{ uuid: resource.header.uuid, version: resource.header.version }]);
  for (const [type, manifest] of [['behavior', behavior], ['resource', resource]]) {
    const list = JSON.parse(readFileSync(join(out, 'world_' + type + '_packs.json')));
    if (!manifest) { assert.deepEqual(list, []); continue; }
    const { uuid: pack_id, version, min_engine_version } = manifest.header;
    assert.deepEqual(min_engine_version, result.minEngine);
    assert.deepEqual(list, [{ pack_id, version }]);
  }
  const particle = id => json((rp ? '' : 'RP/') + 'particles/' + id + '.particle.json').particle_effect;
  return { files, json, particle, manifests };
}

test('Pennant packages exactly one stage, with no stock textures or scripts in the two standalone RPs', t => {
  const ids = [];
  for (const { id } of result.variants) {
    const { files, manifests } = trial(t, id);
    for (const m of manifests) ids.push(m.header.uuid, m.modules[0].uuid);
    if (manifests.length === 1) {
      assert.deepEqual(Object.keys(files).filter(p => !p.endsWith('.json')), ['textures/particle/pennant_arrow.png']);
    }
  }
  assert.equal(new Set(ids).size, ids.length);
  assert.throws(() => build('wrong', '.'), /Unknown Pennant/);
});

test('Only the three expected material columns draw the mirrored back, and flipping UV preserves visibility', t => {
  const { json, particle } = trial(t, 'bench');
  const { materials: custom } = json('RP/materials/particles.material');
  for (const [key, data] of Object.entries(example('Materials').materials)) assert.deepEqual(custom[key], data);
  for (const plane of ['xy', 'yz', 'xz']) {
    for (const [j, key] of [...'abcdefg'].entries()) {
      const name = plane + '_' + key;
      const props = row => particle(name + row).components[billboard];
      assert.equal(particle(name + '2').description.basic_render_parameters.material, materials[j]);
      assert.equal(props(2).facing_camera_mode, 'emitter_transform_' + plane);
      assert.deepEqual(props(3).direction.custom_direction, rooms[plane].normal);
      assert.deepEqual(props(4).direction.custom_direction, rooms[plane].normal.map(v => -v || 0));
      assert.deepEqual(props(6).uv.uv_size, [-32, 32]);
      assert.ok(props(7).size[0] < 0);
    }
    const plus = f['grid-' + plane + '-plus'], minus = f['grid-' + plane + '-minus'];
    assert.equal(plus.face[1], 'FFFFFFF');
    assert.equal(minus.face[1], '.MMM...');
    assert.equal(plus.face[5], 'MMMMMMM');
    assert.equal(minus.face[5], '.FFF...');
    assert.equal(plus.face[6] + minus.face[6], '.'.repeat(14));
    assert.equal(minus.face[0], 'FFFFFFF');
    assert.equal(plus.face[2], plane === 'xz' ? '.MMM...' : 'FFFFFFF');
    assert.equal(minus.face[2], plus.face[3]);
    assert.equal(minus.face[3], plus.face[2]);
  }
});

test('A 0.001 degree step switches the visible side near both poles, also for a scaled vector', t => {
  const { particle } = trial(t, 'tilt');
  assert.deepEqual(tilts, result.tilt.fromVerticalDegrees);
  const threshold = Math.acos(Math.fround(0.999)) * 180 / Math.PI;
  assert.ok(tilts[3] < threshold && tilts[4] > threshold);
  for (const [col, key] of [...'abcdefg'].entries()) for (let i = 0; i < 7; i++) {
    const { vector, material } = tilt(col, i);
    const effect = particle('xz_' + key + (i + 1));
    assert.equal(effect.description.basic_render_parameters.material, material);
    assert.deepEqual(effect.components[billboard].direction.custom_direction, vector);
    assert.ok(Math.abs(Math.hypot(...vector) - (i === 6 ? 6 : 1)) < 1e-10);
  }
  assert.deepEqual(f['tilt-xz-plus'].face, ['....FFF', '....FFF', 'FFFF...', 'FFFF...', 'MMMMFFF', 'FFFFMMM', '....FFF']);
  assert.deepEqual(f['tilt-xz-minus'].face, ['FFFF...', 'FFFF...', '....FFF', '....FFF', 'FFFFMMM', 'MMMMFFF', 'FFFF...']);
  assert.equal(f['tilt-xz-plus'].direction[4], '>>>>^^^');
});

test('The rack separates panel orientation from an explicit roll about the screen normal', t => {
  const { particle, json } = trial(t, 'bench');
  const components = key => particle('mark_' + key).components;
  assert.equal(components('a1')[space], undefined);
  assert.deepEqual(components('b1')[space], { position: true });
  assert.deepEqual(components('c1')[space], { position: true, rotation: true });
  assert.equal(components('c1')[motion], undefined);
  for (const [k, v] of Object.entries(example('Roll'))) assert.deepEqual(components('d1')[k], v);
  const geo = json('RP/models/entity/rig.geo.json');
  assert.equal(geo.format_version, result.formats.geometry);
  const bones = geo['minecraft:geometry'][0].bones;
  const pose = json('RP/animations/rig.animation.json').animations['animation.pennant.pose'];
  for (const [i, bone] of bones.entries()) {
    assert.deepEqual(bone.locators['tip' + i], bone.pivot);
    assert.equal(pose.bones[bone.name].rotation[2], components('d1')[motion].rotation);
  }
  assert.ok(f['rig-blank'].direction.every(row => row === '....'));
  assert.deepEqual(capture('rig-start'), capture('rig-rest'));
  assert.deepEqual(f['rig-rolled-plus'].direction.slice(0, 4), ['>>>^', '>vv<', '><<^', '>vv<']);
  assert.deepEqual(f['rig-roll'].direction.slice(0, 2), ['>>>^', '<vv>']);
  assert.equal(f['rig-turn'].direction[1], '>~~~');
  assert.equal(f['rig-pitch'].direction[1], '>~~~');
});

test('A delayed reverse emitter produces both faces at the sign. Immediate and manual controls are retained', t => {
  const { particle: early } = trial(t, 'signs'), { particle: later } = trial(t, 'post');
  assert.deepEqual(later('south').components[billboard], example('Billboard')[billboard]);
  for (const [name, back] of [['pair', 'north'], ['cross', 'west']]) {
    const a = early(name), b = later(name);
    assert.equal(a.components[space], undefined);
    assert.deepEqual(a.events.reverse.particle_effect, { effect: 'pennant:' + back, type: 'emitter' });
    assert.deepEqual(a.components[lifetime], { creation_event: 'reverse' });
    assert.deepEqual(b.components[lifetime], { timeline: { '0.1': 'reverse' } });
    a.components[lifetime] = b.components[lifetime];
    assert.deepEqual(a, b);
    assert.deepEqual(early(back), later(back));
  }
  assert.equal(f['instant-north'].direction[0], '.><.<>');
  assert.equal(f['post-north'].direction[0], '.><><>');
  assert.equal(f['instant-west'].direction[0], '..>');
  assert.equal(f['post-west'].direction[0], '.>>');
  for (const side of ['north', 'west']) {
    assert.equal(f['signs-joined-' + side].direction[0], f['post-' + side].direction[0]);
  }
  for (const axis of ['origin', 'origin-side']) {
    assert.equal(f['instant-' + axis].direction, '>');
    assert.equal(f['post-' + axis].direction, '.');
  }
  assert.deepEqual(capture('post-origin-before'), capture('instant-origin-before'));
  assert.deepEqual(capture('post-origin-before'), capture('post-origin'));
});

test('Random headings survive a camera round trip, including a one-pixel edge separate from an empty slot', t => {
  const { particle } = trial(t, 'post');
  const random = particle('random').components[billboard].direction;
  assert.deepEqual(random.custom_direction, ['math.sin(360 * v.particle_random_1)', 0, 'math.cos(360 * v.particle_random_1)']);
  for (const tag of ['instant', 'post', 'signs']) {
    assert.deepEqual(capture(tag + '-south'), capture(tag + '-again'));
    assert.notDeepEqual(f[tag + '-south'].widths[1], f[tag + '-north'].widths[1]);
  }
  assert.equal(f['instant-south'].widths[0][1], 0);
  assert.equal(f['instant-south'].widths[1][5], 1);
  assert.equal(f['instant-south'].direction[1][5], '~');
});

test('A single yaw reproduces both views of each random sign, unlike the camera-facing control', () => {
  const fit = compare(f);
  assert.deepEqual(fit, result.projection.result);
  assert.equal(Object.values(fit.random).flat().length, 18);
  for (const [degrees, error] of Object.values(fit.random).flat()) {
    assert.ok(degrees >= 0 && degrees < 360 && error < 1);
  }
  assert.ok(fit.mirror0 < 1 && fit.angle40 < 1);
  assert.ok(fit.look[1] > 60 && fit.pair[1] > 100);
  assert.deepEqual(projected(4, 40).map(Math.round), [58, -124]);
  const missing = structuredClone(f);
  missing['post-north'].widths[1][2] = 0;
  assert.throws(() => compare(missing), /No readable sign/);
});

test('Re-read every normalized direction, winding and sign width from the source crops', () => {
  assert.equal(Object.keys(f).length, 43);
  assert.deepEqual(scan(), f);
});
