import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { chimeFiles, writeChime } from '../trials/addon-runtime/chime.mjs';

const log = JSON.parse(readFileSync('trials/addon-runtime/results/chime.json'));
const rows = [...log.a, ...log.b].map((row) => {
  assert.equal(row.length, log.columns.length);
  return Object.fromEntries(log.columns.map((k, i) => [k, row[i]]));
});
const byName = new Map(rows.map((row) => [row.capture, row]));
const bp = 'behavior_packs/chime/',
  rp = 'resource_packs/chime/';
const json = (pack, file) => JSON.parse(pack.get(file));
const bell = chimeFiles();
const example = ['Chime', 'ChimeEvents', 'ChimeDefinition'].map(name =>
  JSON.parse(readFileSync('src/examples/' + name + '.mdx', 'utf8').split('```json')[1].split('```')[0]),
);

test('counter bell article matches the script-free BP event and both RP files', () => {
  const actor = json(bell, bp + 'entities/bell.json')['minecraft:entity'];
  assert.deepEqual(example, [
    actor.components['minecraft:interact'].interactions[0],
    json(bell, rp + 'sounds.json'),
    json(bell, rp + 'sounds/sound_definitions.json'),
  ]);
  const name = example[0].play_sounds[0],
    cue = example[1].entity_sounds.entities[actor.description.identifier].events[name].sound;
  assert.equal(name, log.demo.event);
  assert.equal(cue, log.demo.definition);
  assert.equal(actor.events['aw:press'].set_property['aw:pressed'], "!q.property('aw:pressed')");
  const def = example[2].sound_definitions[cue];
  assert.equal(
    bell
      .get(rp + def.sounds[0] + '.ogg')
      .subarray(0, 4)
      .toString(),
    'OggS',
  );
  assert.ok(
    bell
      .get(rp + 'texts/ko_KR.lang')
      .toString()
      .includes(def.subtitle + '=' + log.demo.subtitle),
  );
  assert.deepEqual(
    json(bell, bp + 'manifest.json').modules.map((x) => x.type),
    ['data'],
  );
  assert.equal(
    json(bell, bp + 'manifest.json').dependencies[0].uuid,
    json(bell, rp + 'manifest.json').header.uuid,
  );
});

test('archive includes exactly the checked demonstration pack files', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'aw-chime-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const name = join(dir, 'example.mcaddon');
  assert.throws(() => writeChime(name, 'a'), /lab worlds/);
  writeChime(name);
  assert.throws(() => writeChime(name), { code: 'EEXIST' });
  const entries = unzipSync(readFileSync(name));
  assert.equal(Object.keys(entries).length, 13);
  for (const [path, bytes] of bell) {
    if (!path.includes('/')) continue;
    const key = path.replace(bp, 'BellBP/').replace(rp, 'BellRP/');
    assert.deepEqual(Buffer.from(entries[key]), bytes);
  }
});

test('only lab B supplies the custom file and plays it from the press callback', () => {
  const a = chimeFiles('a'),
    b = chimeFiles('b');
  assert.equal(a.size, 42);
  assert.equal(b.size, 54);
  assert.ok(!a.has(rp + 'sounds/aw_chime.ogg'));
  assert.deepEqual(b.get(rp + 'sounds/aw_chime.ogg'), bell.get(rp + 'sounds/aw_chime.ogg'));
  assert.doesNotMatch(a.get(bp + 'scripts/main.js').toString(), /dimension.playSound\('aw.chime'/);
  assert.match(b.get(bp + 'scripts/main.js').toString(), /dimension.playSound\('aw.chime'/);
  assert.equal(
    json(a, bp + 'entities/custom.json')['minecraft:entity'].events['aw:press'].play_sound.sound,
    'vault.open',
  );
  for (const [p, cases] of [
    [a, log.a],
    [b, log.b],
  ])
    for (const row of cases) assert.ok(p.has(bp + 'entities/' + row[3] + '.json'));
});

test('124 aimed clicks pair callbacks with transactions independently of event and subtitle', () => {
  assert.equal(byName.size, 124);
  assert.equal(rows.filter((r) => r.before !== null).length, 81);
  assert.equal(rows.filter((r) => r.pressed).length, 79);
  assert.equal(rows.filter((r) => r.subtitleInk > 0).length, 66);
  for (const r of rows) {
    assert.equal(r.raySelected, true);
    assert.equal(r.before, r.after);
    assert.equal(r.before !== null, r.transactionIndex !== null);
    assert.equal(r.press !== null, r.pressed);
    assert.equal(r.pressed, r.before !== null && r.actor !== 'inert');
    if (r.pressed) assert.equal(r.press, r.before);
    if (r.before !== null)
      assert.ok(r.ready <= r.before && r.before < r.read && r.spawnIndex < r.transactionIndex);
    for (const [i] of r.sounds) assert.ok(r.transactionIndex !== null && r.transactionIndex < i);
    const recognized = r.sounds.some((a) => a[2] !== 'undefined');
    assert.ok(
      recognized
        ? r.subtitleShade >= 8900 && r.subtitleInk >= 330
        : r.subtitleShade === 0 && r.subtitleInk === 0,
    );
  }
});

test('event, definition and direct sound controls stay separate', () => {
  assert.deepEqual(
    byName.get('d-pair-3').sounds.map((a) => a.slice(1)),
    [
      ['LevelSoundEvent', 'milk'],
      ['PlaySound', 'aw.chime'],
    ],
  );
  for (const n of ['d-bare-3', 'd-barearr-3', 'd-own-3', 'd-original-4']) {
    const r = byName.get(n);
    assert.ok(r.pressed);
    assert.deepEqual(
      r.sounds.map((a) => a.slice(1)),
      [['LevelSoundEvent', 'undefined']],
    );
  }
  assert.deepEqual(
    log.controls.b.map((r) => r.slice(3, 5)),
    ['vault.open', 'aw.chime', 'vault.open_shutter'].map((s) => ['PlaySound', s]),
  );
  assert.deepEqual(
    log.demo.rows.map((r) => r[3]),
    [7487, 0, 7487, 0],
  );
  for (const [i, tx, sound] of log.demo.rows) {
    assert.ok(tx < sound);
    assert.equal(
      readFileSync('static/img/design/addon-runtime/chime-demo-' + i + '.jpg').readUInt16BE(0),
      0xffd8,
    );
  }
});

test('front face gaps distinguish survival from creative and include the scaled width', () => {
  for (const [s, limit] of [
    ['array', 1],
    ['fixed', 2],
  ]) {
    const sample = rows.filter((r) => r.actor === s && ['h', 'g'].includes(r.capture[0]));
    for (const [mode, pass, fail] of [
      ['survival', s === 'array' ? 2.9999 : 2.999, 3],
      ['creative', 5.69, 5.7],
    ]) {
      const which = sample.filter((r) => r.mode === mode);
      const gap = (r) => Number((r.z - limit).toFixed(5));
      assert.equal(Math.max(...which.filter((r) => r.pressed).map(gap)), pass);
      assert.equal(Math.min(...which.filter((r) => !r.pressed).map(gap)), fail);
      for (const r of which) assert.ok(Math.abs(gap(r) - 0.1 - r.hitDistance) < 1e-5);
    }
  }
});
