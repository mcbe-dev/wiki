import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/braid/build.mjs';
import { measure } from '../trials/addon-runtime/braid/measure.mjs';

const results = JSON.parse(readFileSync('trials/addon-runtime/results/braid.json'));
const f = results.images;
const rows = (name) => f[name].rows.map((row) => row.map(([mark]) => mark).join(''));
const logs = readFileSync('trials/addon-runtime/results/braid-content.txt', 'utf8').trim().split(/\r?\n/);
const snippet = (name) =>
  JSON.parse(
    readFileSync('src/examples/Braid' + name + '.mdx', 'utf8')
      .trim()
      .replace(/^```json\s+|\s+```$/g, ''),
  );
const shape = 'minecraft:emitter_shape_point';
function pair(t, stage) {
  const folder = mkdtempSync(join(tmpdir(), 'braid-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const destination = join(folder, stage);
  build(stage, destination);
  assert.throws(() => build(stage, destination), /EEXIST/);
  const files = unzipSync(readFileSync(join(destination, 'braid-' + stage + '.mcaddon')));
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
          name.replace(/^RP\//, 'resource_packs/braid/').replace(/^BP\//, 'behavior_packs/braid/'),
        ),
      ),
    );
    if (name.endsWith('.particle.json')) {
      const data = json(name);
      assert.equal(data.format_version, results.formats.particle);
      assert.equal(
        data.particle_effect.description.identifier,
        'braid:' + name.split('/').pop().split('.')[0],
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
    if (['scalar', 'lamp'].includes(stage)) assert.ok(!name.endsWith('.mcfunction'));
  }
  return {
    json,
    particle: (id) => json('RP/particles/' + id + '.particle.json').particle_effect.components,
    client: (id) => json('RP/entity/' + id + '.entity.json')['minecraft:client_entity'].description,
  };
}

test('Braid comparisons isolate public declarations and missing-variable fallbacks', (t) => {
  const normal = pair(t, 'bench'),
    lit = pair(t, 'bright'),
    strict = pair(t, 'strict');
  const original = lit.client('plain').scripts,
    shared = lit.client('open').scripts;
  assert.deepEqual(shared, { ...original, variables: { 'variable.movement_sign': 'public' } });
  assert.deepEqual(normal.client('plain'), lit.client('plain'));
  assert.equal(lit.particle('plain')[shape].direction[2], '(v.movement_sign ?? 0)');
  assert.equal(strict.particle('plain')[shape].direction[2], 'v.movement_sign');
  const key = (pack) =>
    pack.json('RP/animations/body.animation.json').animations['animation.braid.emit'].particle_effects[
      '0.2'
    ][1];
  assert.equal(key(lit).pre_effect_script, 'v.side = v.movement_sign ?? 0;');
  assert.equal(key(strict).pre_effect_script, 'v.side = v.movement_sign;');
  assert.equal(logs.filter((x) => x.includes('pre_effect_script')).length, 4);
  assert.equal(logs.filter((x) => x.includes('particles/plain.particle.json')).length, 168);
  assert.ok(logs.every((x) => !/%APPDATA%|Users|\d{10}/.test(x)));
  assert.deepEqual(rows('strict-start'), rows('bright-start'));
});

test('Braid distinguishes persistent time-key trails from state emitters in both rooms', () => {
  const start = 'ULULURUR',
    swap = 'URURULUL',
    both = 'UVUVUVUV',
    up = 'UIUIUIUI',
    none = '....';
  const expect = {
    ready: Array(6).fill(none),
    start: [up, up, start, start, start, start],
    turn: [up, up, start, both, both, both],
    swap: [up, up, start, swap, swap, swap],
    off: [up, up, start, swap, none, none],
    renew: [up, up, both, swap, swap, swap],
    return: [up, up, both, start, start, start],
    removed: Array(6).fill(none),
  };
  for (const [phase, marks] of Object.entries(expect)) {
    for (const room of ['bench', 'bright']) assert.deepEqual(rows(room + '-' + phase), marks);
    const side = phase === 'removed' ? none : ['ready', 'start', 'return'].includes(phase) ? 'LLRR' : 'RRLL';
    assert.equal(f['bright-' + phase].sliders.map((v) => v[0]).join(''), side);
  }
  assert.deepEqual(
    f['bench-world'].lines.map((v) => v[0]),
    ['DR', 'DL'],
  );
});

test('Braid controls separate actor heading, local position, local rotation and detachment', (t) => {
  const p = pair(t, 'axis');
  for (const [tag, sign] of [
    ['up', 1],
    ['down', -1],
  ]) {
    const ac = p.json('RP/animation_controllers/axis.json').animation_controllers[
      'controller.animation.braid.axis_' + tag
    ];
    const keys = ac.states.on.particle_effects;
    assert.ok(!keys[0].locator);
    assert.equal(keys[4].bind_to_actor, false);
    for (let i = 0; i < 6; i++) {
      const def = p.particle('axis_' + tag + i);
      assert.deepEqual(def[shape].direction, [0, -1, sign]);
      assert.deepEqual(
        def['minecraft:emitter_local_space'],
        i === 3 ? { position: true } : i === 4 ? { position: true, rotation: true } : undefined,
      );
    }
  }
  const world = 'DRDRDLDL',
    fixed = 'URURULUL';
  assert.deepEqual(rows('axis-start'), [world, 'DLDRDRDL', 'ULURURUL', fixed, 'ULURURUL', world]);
  assert.deepEqual(rows('axis-spin'), [world, 'DRDLDLDR', 'URULULUR', fixed, 'URULULUR', world]);
  assert.deepEqual(rows('axis-spin'), rows('axis-again'));
  for (const tag of ['ready', 'off'])
    assert.deepEqual(rows('axis-' + tag), [world, ...Array(5).fill('....')]);
});

test('Lamp demos differ at the entity timer and keep a single particle alias', (t) => {
  const demo = pair(t, 'lamp'),
    rejected = pair(t, 'scalar');
  const file = 'BP/entities/lamp.json';
  const earlier = rejected.json(file);
  const timer = earlier['minecraft:entity'].components['minecraft:timer'];
  assert.equal(timer.time, 48);
  timer.time = { min: 48, max: 48 };
  assert.deepEqual(earlier, demo.json(file));
  assert.equal(logs.filter((v) => v.includes('time: expected an object')).length, 4);
  assert.deepEqual(demo.client('lamp').particle_effects, { bus: 'braid:bus' });
  const gate = demo.json('RP/animation_controllers/body.json').animation_controllers[
    'controller.animation.braid.switcher'
  ];
  assert.deepEqual(gate, snippet('Switch'));
  for (const [state, sign] of [
    ['positive', 1],
    ['negative', -1],
  ])
    assert.deepEqual(gate.states[state].particle_effects, [
      { effect: 'bus', locator: 'out5', pre_effect_script: 'v.movement_sign = ' + sign + ';' },
    ]);
  for (const [k, v] of Object.entries(snippet('Jet'))) assert.deepEqual(demo.particle('bus')[k], v);
  const expected = {
    empty: ['.', '.'],
    first: ['UL', 'L'],
    change: ['UV', 'R'],
    next: ['UR', 'R'],
    back: ['UL', 'L'],
    pulse: ['UR', 'R'],
    tail: ['UR', 'R'],
    gone: ['.', '.'],
  };
  for (const [key, [dir, side]] of Object.entries(expected)) {
    const shot = f['lamp-' + key];
    assert.equal(shot.lines[0][0], dir);
    assert.equal(shot.slider[0], side);
    assert.equal(shot.postBlue > 85, side !== '.');
  }
  assert.ok(results.timings.lamp.tail[1] < 48000 && results.timings.lamp.gone[0] > 48000);
});

test('All retained Braid crops match measured readings and both articles', () => {
  assert.equal(Object.keys(f).length, 33);
  assert.deepEqual(measure(), f);
  for (const root of ['docs', 'i18n/en/docusaurus-plugin-content-docs/current']) {
    const page = readFileSync(root + '/rendering/particles.mdx', 'utf8');
    for (const name of ['Switch', 'Jet']) assert.ok(page.includes('<Braid' + name + ' />'));
    for (const [, name] of page.matchAll(/\/img\/rendering\/braid\/([a-z0-9-]+)\.png/g)) assert.ok(f[name]);
  }
});
