import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/brass/build.mjs';
import { measure } from '../trials/addon-runtime/brass/measure.mjs';

const results = JSON.parse(readFileSync('trials/addon-runtime/results/brass.json'));
const f = results.images;
const logs = readFileSync('trials/addon-runtime/results/brass-content.txt', 'utf8').trim().split(/\r?\n/);
const snippet = (name) =>
  JSON.parse(
    readFileSync('src/examples/Brass' + name + '.mdx', 'utf8')
      .trim()
      .replace(/^```json\s+|\s+```$/g, ''),
  );
function pair(t, stage) {
  const folder = mkdtempSync(join(tmpdir(), 'brass-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const destination = join(folder, stage);
  build(stage, destination);
  assert.throws(() => build(stage, destination), /EEXIST/);
  const files = unzipSync(readFileSync(join(destination, 'brass-' + stage + '.mcaddon')));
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
          name.replace(/^RP\//, 'resource_packs/brass/').replace(/^BP\//, 'behavior_packs/brass/'),
        ),
      ),
    );
    if (name.endsWith('.particle.json')) {
      const data = json(name);
      assert.equal(data.format_version, results.formats.particle);
      assert.equal(
        data.particle_effect.description.identifier,
        'brass:' + name.split('/').pop().split('.')[0],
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
    if (['tap', 'fountain'].includes(stage)) assert.ok(!name.endsWith('.mcfunction'));
  }
  return {
    json,
    particle: (id) => json('RP/particles/' + id + '.particle.json').particle_effect.components,
    client: (id) => json('RP/entity/' + id + '.entity.json')['minecraft:client_entity'].description,
  };
}

const effects = ['raw', 'drop', 'emitter', 'both', 'gate', 'gate_kill', 'pause'];
const empty = '.. .. .. .. .. .. ..',
  full = 'FF FF FF FF FF FF FF';
const paint = (name) =>
  f[name].rows
    .map((row) => row.map((line) => (!line ? '.' : line[0] > 34 ? 'T' : line[1] < 180 ? 'N' : 'F')).join(''))
    .join(' ');
const births = (name) =>
  f[name].births.map((row) => row.map((line) => (line ? '*' : '.')).join('')).join(' ');
const enabled = (name) => f[name].flags.map((flag) => flag[0]).join('/');
const feeds = (name) => f[name].streams.map((s) => (s ? '*' : '.')).join('');
const stages = ['bench', 'local', 'witness', 'world', 'bound', 'long'];
test('Brass gives the sensor and the direct event the same switch', (t) => {
  const { json, client, particle } = pair(t, 'fountain');
  const gate = json('RP/animation_controllers/body.json').animation_controllers[
    'controller.animation.brass.tap'
  ];
  assert.deepEqual(snippet('Gate'), gate);
  assert.deepEqual(gate.states.idle.transitions, [{ active: "!q.property('brass:off')" }]);
  assert.deepEqual(gate.states.active.transitions, [{ idle: "q.property('brass:off')" }]);
  for (const id of ['manual', 'tagged']) {
    const entity = json('BP/entities/' + id + '.json')['minecraft:entity'];
    const { properties } = entity.description;
    assert.deepEqual(snippet('Switch'), {
      description: { properties },
      events: { 'brass:on': entity.events['brass:on'], 'brass:off': entity.events['brass:off'] },
    });
    assert.ok(properties['brass:off'].client_sync);
    const sensor = entity.components['minecraft:environment_sensor'];
    if (id === 'tagged') {
      assert.deepEqual(snippet('Sensor'), { 'minecraft:environment_sensor': sensor });
      assert.deepEqual(
        sensor.triggers.map((x) => x.filters.all_of.map((k) => k.test)),
        [
          ['has_tag', 'bool_property'],
          ['has_tag', 'bool_property'],
        ],
      );
    } else assert.equal(sensor, undefined);
    assert.deepEqual(entity.components['minecraft:timer'].time, { min: 90, max: 90 });
    assert.equal(client(id).particle_effects.stream, 'brass:' + id);
    const c = particle(id);
    assert.deepEqual(snippet('Expiry'), {
      'minecraft:particle_lifetime_expression': c['minecraft:particle_lifetime_expression'],
    });
    assert.equal(
      c['minecraft:particle_lifetime_expression'].expiration_expression,
      "q.is_alive ? q.property('brass:off') : 1",
    );
    assert.deepEqual(c['minecraft:emitter_shape_point'].direction, [0, -1, 0]);
  }
  const down = pair(t, 'tap');
  for (const id of ['manual', 'tagged']) {
    const c = down.particle(id);
    c['minecraft:emitter_shape_point'].direction[1] = -1;
    assert.deepEqual(c, particle(id));
  }
});

test('Brass isolates the load error and the two lifetime components', (t) => {
  const packs = Object.fromEntries(stages.map((id) => [id, pair(t, id)]));
  const expiry = "q.is_alive ? q.property('brass:off') : 1";
  for (const { json, particle } of Object.values(packs)) {
    const c = effects.map(particle);
    assert.deepEqual(
      c.map((v) => v['minecraft:particle_lifetime_expression'].max_lifetime),
      Array(7).fill(5),
    );
    assert.deepEqual(
      c.map((v) => v['minecraft:particle_lifetime_expression'].expiration_expression),
      ["q.any_tag('off')", expiry, undefined, expiry, undefined, expiry, expiry],
    );
    assert.deepEqual(
      c.map((v) => v['minecraft:emitter_lifetime_expression']?.expiration_expression),
      [undefined, undefined, expiry, expiry, undefined, undefined, 0],
    );
    assert.equal(
      c[6]['minecraft:emitter_lifetime_expression'].activation_expression,
      "q.is_alive ? !q.property('brass:off') : 0",
    );
    const ac = json('RP/animation_controllers/body.json').animation_controllers;
    assert.deepEqual(
      ac['controller.animation.brass.switch'].states.active.particle_effects.map((e) => e.effect),
      ['gate', 'gate_kill'],
    );
    assert.ok(!ac['controller.animation.brass.constant'].states.active.transitions);
  }
  assert.equal(logs.length, 12);
  assert.ok(
    logs.every(
      (s) =>
        s.includes("expiration_expression | q.any_tag('off')") && s.includes('particles/raw.particle.json'),
    ),
  );
  assert.equal(logs.filter((s) => s.includes('Failed to resolve query')).length, 6);
  assert.equal(logs.filter((s) => s.includes('unrecognized token')).length, 6);
  assert.ok(!logs.some((s) => /Users|APPDATA|[CD]:[\\/]/.test(s)));
  const child = packs.witness.particle('witness');
  child['minecraft:emitter_lifetime_once'].active_time = 120;
  assert.deepEqual(child, packs.long.particle('witness'));
  for (const id of effects) assert.deepEqual(packs.witness.particle(id), packs.long.particle(id));
});

test('Brass shows two draining trails and an irreversible stop on the held controller state', () => {
  for (const stage of stages) {
    const name = (k) => stage + '-' + k;
    const read = (k) => paint(name(k));
    assert.equal(read('baseline'), full);
    assert.equal(enabled(name('baseline')), 'on/on');
    assert.equal(read('tag-early'), 'FF F. FT F. FT F. F.');
    assert.equal(read('tag-late'), 'FF F. F. F. F. F. F.');
    assert.equal(enabled(name('tag-late')), 'on/off');
    assert.equal(read('both-late'), 'FF .. .. .. .. .. ..');
    assert.equal(enabled(name('both-late')), 'off/off');
    assert.equal(read('resume-late'), 'FF FF .. .. FF FF FF');
    assert.equal(enabled(name('resume-late')), 'on/on');
    assert.equal(read('removed'), empty);
  }
  for (const stage of ['bench', 'local', 'witness']) {
    const read = (k) => paint(stage + '-' + k);
    assert.equal(read('both-early'), 'FF .. T. .. T. .. ..');
    assert.equal(read('untag-early'), 'FF .N .. .. .N .N .N');
    assert.equal(read('untag-late'), 'FF .F .. .. .F .F .F');
    assert.equal(read('resume-early'), 'FF NF .. .. NF NF NF');
    assert.equal(read('repeat-off'), read('both-late'));
    assert.equal(read('repeat-on'), read('resume-late'));
  }
  assert.equal(paint('bench-remove-early'), 'TT .. .. .. TT .. ..');
  assert.equal(paint('local-remove-early'), empty);
  assert.equal(paint('local-unbound'), 'F. .. .. .. F. .. ..');
});

test('Brass tracks child creation even after parent dots vanish', () => {
  for (const stage of ['long', 'bound']) {
    assert.equal(births(stage + '-baseline'), '** ** ** ** ** ** **');
    assert.equal(births(stage + '-tag-late'), '** ** *. *. *. *. *.');
    assert.equal(births(stage + '-both-late'), '** ** .. .. .. .. ..');
    assert.equal(births(stage + '-resume-late'), '** ** .. .. ** ** **');
    assert.equal(births(stage + '-removed'), empty);
  }
  assert.equal(births('world-first'), '*. *. *. *. *. *. *.');
  assert.equal(births('world-second'), empty);
  assert.equal(births('witness-both-late'), empty);
  assert.equal(births('witness-manual'), '.. .. .. .* .. .. ..');
  assert.equal(f['witness-origin'].white, 0);
});
test('Brass fountains can be stopped and restarted separately', () => {
  for (const stage of ['tap', 'fountain']) {
    const read = (key) => feeds(stage + '-' + key);
    assert.equal(read('before'), '**');
    assert.equal(read('tag'), '*.');
    assert.equal(read('off'), '..');
    assert.equal(read('off-long'), '..');
    assert.equal(read('restart-tag'), '.*');
    assert.equal(read('tag-full'), '.*');
    assert.equal(read('on'), '**');
    assert.equal(read('cross'), '**');
    assert.equal(read('removed'), '..');
  }
  assert.equal(feeds('fountain-timer-active'), '**');
  assert.equal(feeds('fountain-timer-end'), '..');
  assert.equal(feeds('tap-down-stop'), '..');
  for (const k of ['tap-down', 'fountain-before'])
    assert.ok(f[k].streams.every(([a, b]) => a < 30 && b > 360));
});
test('All Brass captures match the recorded pixel spans and digests', () => {
  assert.equal(Object.keys(f).length, 96);
  assert.deepEqual(measure(), f);
});
