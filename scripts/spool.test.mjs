import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/spool/build.mjs';
import { measure } from '../trials/addon-runtime/spool/measure.mjs';

const results = JSON.parse(readFileSync('trials/addon-runtime/results/spool.json'));
const f = results.images;
const logs = readFileSync('trials/addon-runtime/results/spool-content.txt', 'utf8').trim().split(/\r?\n/);
const snippet = (name) =>
  JSON.parse(
    readFileSync('src/examples/Spool' + name + '.mdx', 'utf8')
      .trim()
      .replace(/^```json\s+|\s+```$/g, ''),
  );
function pair(t, stage) {
  const folder = mkdtempSync(join(tmpdir(), 'spool-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const destination = join(folder, stage);
  build(stage, destination);
  assert.throws(() => build(stage, destination), /EEXIST/);
  const files = unzipSync(readFileSync(join(destination, 'spool-' + stage + '.mcaddon')));
  assert.equal(Object.keys(files).length, results.variants.find((v) => v.id === stage).files);
  const json = (file) => JSON.parse(Buffer.from(files[file]));
  const bp = json('BP/manifest.json'),
    rp = json('RP/manifest.json');
  assert.deepEqual(bp.dependencies, [{ uuid: rp.header.uuid, version: rp.header.version }]);
  assert.deepEqual(
    bp.modules.map((m) => m.type),
    ['data'],
  );
  assert.deepEqual(
    rp.modules.map((m) => m.type),
    ['resources'],
  );
  for (const m of [bp, rp]) assert.deepEqual(m.header.min_engine_version, results.minEngine);
  for (const [name, bytes] of Object.entries(files)) {
    assert.deepEqual(
      Buffer.from(bytes),
      readFileSync(
        join(
          destination,
          name.replace(/^RP\//, 'resource_packs/spool/').replace(/^BP\//, 'behavior_packs/spool/'),
        ),
      ),
    );
    if (name.endsWith('.particle.json')) {
      const data = json(name);
      assert.equal(data.format_version, results.formats.particle);
      assert.equal(
        data.particle_effect.description.identifier,
        'spool:' + name.split('/').pop().split('.')[0],
      );
      assert.ok(files['RP/' + data.particle_effect.description.basic_render_parameters.texture + '.png']);
    }
    if (name.endsWith('.entity.json')) {
      const data = json(name);
      assert.equal(data.format_version, results.formats.clientEntity);
      const def = data['minecraft:client_entity'].description;
      const actor = json('BP/entities/' + def.identifier.split(':')[1] + '.json');
      assert.equal(actor.format_version, results.formats.entity);
      assert.equal(actor['minecraft:entity'].description.identifier, def.identifier);
      for (const id of Object.values(def.particle_effects))
        assert.ok(files['RP/particles/' + id.split(':')[1] + '.particle.json']);
    }
    if (stage === 'arm') assert.ok(!name.endsWith('.mcfunction'));
  }
  return {
    json,
    particle: (id) => json('RP/particles/' + id + '.particle.json').particle_effect.components,
    client: (id) => json('RP/entity/' + id + '.entity.json')['minecraft:client_entity'].description,
  };
}

const pose = { reverse: 180, minus: -30, left: -90, flat: 0, small: 30, tilt: 60, right: 90, over: 120 };
const delta = (a, b) => Math.abs(((a - b + 900) % 360) - 180);
function check(frame, expected, sides, limit) {
  const { rows } = f[frame];
  assert.equal(rows.length, 7);
  for (const [r, row] of rows.entries()) {
    assert.equal(row.length, frame.startsWith('syntax-') ? 1 : 4);
    for (const value of row) {
      assert.ok(value, frame + ' missing arrow in row ' + (r + 1));
      const [angle, side] = value;
      assert.ok(delta(angle, expected[r]) <= limit[r], frame + ' row ' + (r + 1) + ' angle ' + angle);
      assert.equal(side, sides[r], frame + ' row ' + (r + 1) + ' notch');
    }
  }
}

test('Spool uses the same reader and expression across four geometry declarations', (t) => {
  const { json, client, particle } = pair(t, 'probe');
  const actors = [...'abcd'].map((key) => client('read_' + key));
  assert.deepEqual(
    actors.map((a) => a.queryable_geometry),
    [undefined, 'geometry.spool.reader', 'default', 'geometry.default'],
  );
  for (const a of actors) {
    assert.deepEqual(a.geometry, { default: 'geometry.spool.reader' });
    assert.deepEqual(a.scripts, actors[0].scripts);
    assert.match(a.scripts.pre_animation[0], /v\.sample = v\.trs\.r\.z/);
  }
  const key = json('RP/animations/reader.animation.json').animations['animation.spool.emit'].particle_effects[
    '0.2'
  ];
  assert.equal(key.length, 7);
  assert.equal(key[3].pre_effect_script, 'v.angle = v.sample ?? 0;');
  assert.equal(
    key[4].pre_effect_script,
    "v.sample_trs = q.bone_orientation_trs('leftarm'); v.angle = v.sample_trs.r.z;",
  );
  assert.equal(key[5].pre_effect_script, "v.angle = q.property('spool:pose');");
  assert.equal(particle('readback')['minecraft:particle_initial_spin'].rotation, '(v.angle ?? 0)');
  assert.match(particle('continuous')['minecraft:particle_motion_parametric'].rotation, /q\.is_alive/);
});

test('Spool distinguishes syntax errors, missing animation context and failed bone lookup', (t) => {
  const { particle } = pair(t, 'syntax');
  const spin = (n) => particle('row' + n)['minecraft:particle_initial_spin'].rotation;
  for (const r of [1, 2, 5]) {
    const match = logs.filter(
      (s) =>
        s.includes('row' + r + '.particle.json') && s.includes(spin(r)) && s.includes('multiple operations'),
    );
    assert.equal(match.length, 1);
  }
  for (const r of [3, 4])
    assert.ok(logs.some((s) => s.includes(spin(r)) && s.includes('without an animation component')));
  assert.ok(logs.some((s) => s.includes(spin(6)) && s.includes('Could not find specified bone')));
  assert.equal(
    logs.filter((s) => s.includes('pre_effect_script') && s.includes('without an animation component'))
      .length,
    8,
  );
  assert.ok(!logs.some((s) => /Users|APPDATA|Spool\d+|[CD]:[\\/]/.test(s)));
  for (const name of ['syntax-tilt', 'syntax-left'])
    check(name, [0, 0, 0, 0, 0, 0, 60], [1, 1, 1, 1, 1, 1, 1], [5, 5, 5, 5, 6, 7, 4]);
});

test('Spool records the previous sample before each event and the new angle afterwards', () => {
  const signs = [-1, -1, -1, 1, 1, 1, 1],
    limits = [1, 1.5, 0.5, 3, 5, 5, 9];
  let previous = 60;
  check('probe-start', [-60, -60, 0, 0, 0, 60, 60], signs, limits);
  for (const [key, z] of Object.entries(pose)) {
    check('probe-' + key + '-before', [-z, -previous, 0, 0, 0, 60, z], signs, limits);
    check('probe-' + key + '-after', [-z, -z, 0, 0, 0, 60, z], signs, limits);
    previous = z;
  }
  assert.ok(f['probe-late'].rows.flat().every((v) => v === null));
});

test('Spool separates a mirrored UV from a second spin in both views', (t) => {
  const { particle } = pair(t, 'facing');
  const bill = (n) => particle('row' + n)['minecraft:particle_appearance_billboard'];
  assert.deepEqual(bill(2).uv.uv_size, [32, -32]);
  assert.equal(bill(5).facing_camera_mode, 'rotate_xyz');
  for (const [key, z] of Object.entries(pose)) {
    const limits = [1, 1.5, 4, 5, 1, 1, 1];
    check('facing-south-' + key, [-z, -z, z, -z, -z, -2 * z, 0], [-1, 1, 1, 1, 1, -1, -1], limits);
    check(
      'facing-north-' + key,
      [180 + z, 180 + z, z, -z, -z, 180 + 2 * z, 180],
      [1, -1, 1, 1, 1, 1, 1],
      limits,
    );
  }
});

test('Spool trial snippets come from the guarded pair with two locator attachments', (t) => {
  const before = pair(t, 'arm'),
    early = pair(t, 'early'),
    ready = pair(t, 'ready');
  const { json, client, particle } = ready;
  for (const k of 'abcd') assert.deepEqual(early.client('early_' + k).scripts, before.client('arm').scripts);
  const source = before.client('arm').scripts.pre_animation[0];
  assert.ok(client('arm').scripts.pre_animation[0].includes(source));
  assert.equal(client('arm').queryable_geometry, undefined);
  assert.deepEqual(snippet('Read'), { scripts: client('arm').scripts });
  const draw = json('RP/animation_controllers/run.json').animation_controllers[
    'controller.animation.spool.run'
  ].states.draw;
  assert.deepEqual(snippet('Attach'), draw);
  const slots = json('RP/models/entity/rig.geo.json')['minecraft:geometry'][0].bones.map(
    (b) => Object.keys(b.locators)[0],
  );
  assert.deepEqual(
    draw.particle_effects.map((e) => e.locator),
    slots,
  );
  const components = particle('arrow');
  for (const [k, v] of Object.entries(snippet('Plate'))) assert.deepEqual(components[k], v);
  assert.ok(
    !components['minecraft:particle_initial_spin'] && !components['minecraft:particle_motion_parametric'],
  );
  const entity = json('BP/entities/arm.json')['minecraft:entity'];
  assert.deepEqual(entity.components['minecraft:timer'].time, { min: 90, max: 90 });
  assert.ok(entity.component_groups['spool:removed']['minecraft:instant_despawn']);
  assert.equal(components['minecraft:particle_lifetime_expression'].max_lifetime, 90);
});

test('Spool defers the first lookup, tracks both arrows and clears the markers', () => {
  assert.equal(logs.filter((s) => s.includes('[error]')).length, 22);
  assert.equal(logs.filter((s) => s.includes('arm.entity.json') && s.includes("couldn't find")).length, 2);
  for (const k of 'abcd')
    assert.equal(
      logs.filter((s) => s.includes('early_' + k + '.entity.json') && s.includes("couldn't find")).length,
      1,
    );
  let visible = 0,
    largest = 0;
  for (const [name, { arms }] of Object.entries(f)) {
    if (!arms) continue;
    if (/-(removed|timer-end)$/.test(name)) {
      assert.deepEqual(arms, [null, null]);
      continue;
    }
    const [[a, s], [b, t]] = arms;
    assert.equal(s, name.includes('rear') ? -1 : 1);
    assert.equal(s, t);
    assert.ok(delta(a, b) < 2.1);
    if (name.startsWith('ready-')) {
      largest = Math.max(largest, delta(a, b));
      visible++;
    }
  }
  assert.equal(visible, 11);
  assert.equal(Math.round(largest * 10), 19);
});

test('Spool remeasures all original regions and their digests', () => {
  assert.equal(Object.keys(f).length, 74);
  assert.deepEqual(measure(), f);
});
