import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { build as switches } from '../trials/addon-runtime/graphics-switch.mjs';
import { build as meters } from '../trials/addon-runtime/graphics-meter.mjs';

const json = file => JSON.parse(readFileSync(file, 'utf8'));
const record = json('trials/addon-runtime/results/graphics-switch.json');
const data = new Map(record.rows.map(r => [r.name, r]));
const row = name => {
  assert.ok(data.has(name), name);
  return data.get(name);
};
const options = name => {
  const { mode, allow, savedMode, savedAllow } = row(name);
  return [mode, allow, savedMode, savedAllow];
};
function fixture(t, build) {
  const out = mkdtempSync(join(tmpdir(), 'graphics-switch-'));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  const root = join(out, 'cases');
  build(root);
  return (...parts) => join(root, ...parts);
}

test('graphics cases use the measured packs and separate lab controls from the sign', t => {
  const ui = fixture(t, switches);
  const meter = fixture(t, meters);
  for (const [key, active] of Object.entries(record.active)) {
    const isMeter = key.startsWith('meter');
    const path = isMeter ? meter : ui;
    for (const [index, dir] of ['behavior_packs', 'resource_packs'].entries()) {
      const manifest = json(path(key, 'world_' + dir + '.json'));
      if (active[index] === null) {
        assert.deepEqual(manifest, []);
        continue;
      }
      const pkg = json(path(key, dir, isMeter ? 'meter' : 'gfxprobe', 'manifest.json'));
      assert.equal(pkg.format_version, record.manifest);
      assert.deepEqual(pkg.header.min_engine_version, record.minEngine);
      assert.equal(pkg.header.uuid, active[index]);
      assert.deepEqual(manifest, [{ pack_id: active[index], version: pkg.header.version }]);
      if (index === 1) {
        assert.deepEqual(pkg.capabilities, key.endsWith('bare') ? undefined : ['pbr']);
      } else {
        assert.deepEqual(pkg.dependencies, [{ uuid: active[1], version: [1, 0, 0] }]);
      }
    }
  }
  const probe = (...parts) => json(meter('meterpad', 'resource_packs', 'meter', 'ui', ...parts));
  const ids = probe('hud_screen.json').hud_screen.button_mappings.map(m => m.to_button_id);
  assert.deepEqual(ids, ['button.graphics_mode', 'button.graphics_mode_switch', 'button.toggle_renderer',
    'button.menu_settings', 'button.slot_8']);
  const obj = probe('graphics_switch.json');
  ids.forEach((id, i) => assert.equal(obj['seen' + i].play_event, id));
  const inherited = obj.pad.controls.find(c => c.legacy).legacy.controls;
  const simple = inherited[0]['native_simple@settings_common.radio_with_label'];
  assert.equal(simple.$option_enabled_binding_name, '');
  assert.equal(simple.$toggle_state_binding_name, '#graphics_mode_radio_simple');
  assert.equal(inherited[1]['native_deferred@settings_common.radio_with_label'].$toggle_state_binding_name,
    '#graphics_mode_radio_deferred');
});

test('ModeMeter.mcaddon matches the embedded packs and the shared render controller', t => {
  const path = fixture(t, meters);
  const files = unzipSync(readFileSync(path('ModeMeter.mcaddon')));
  const expected = [];
  for (const [pack, dir] of [['MeterBP', 'behavior_packs'], ['MeterRP', 'resource_packs']]) {
    const folder = path('meter', dir, 'meter');
    for (const file of readdirSync(folder, { recursive: true, withFileTypes: true })) {
      if (!file.isFile()) continue;
      const disk = join(file.parentPath, file.name);
      const key = pack + disk.slice(folder.length).replaceAll('\\', '/');
      expected.push(key);
      assert.deepEqual(Buffer.from(files[key]), readFileSync(disk));
      assert.doesNotMatch(key, /\/(?:ui|scripts)\//);
    }
  }
  assert.deepEqual(Object.keys(files).sort(), expected.sort());
  const textures = expected.filter(key => key.endsWith('.png'));
  assert.equal(textures.length, 4);
  assert.equal(new Set(textures.map(key => Buffer.from(files[key]).toString('base64'))).size, 4);
  for (const key of textures) assert.equal(Buffer.from(files[key]).toString('hex', 0, 8), '89504e470d0a1a0a');
  const source = readFileSync('src/examples/GraphicsMode.mdx', 'utf8').trim().split('\n').slice(1, -1).join('\n');
  const rc = JSON.parse(source);
  for (const key of ['meter', 'meterbare', 'meterpad']) {
    assert.deepEqual(json(path(key, 'resource_packs/meter/render_controllers/meter.render_controllers.json')), rc);
  }
  const ctrl = rc.render_controllers['controller.render.aw_mode_meter'];
  assert.deepEqual(ctrl.arrays.textures['Array.modes'], ['Texture.other', 'Texture.simple', 'Texture.fancy', 'Texture.deferred']);
  assert.deepEqual(ctrl.textures, [
    "Array.modes[q.graphics_mode_is_any('simple') + 2 * q.graphics_mode_is_any('fancy') + 3 * q.graphics_mode_is_any('deferred')]",
  ]);
});

test('vanilla choice, live mode and saved mode have different observation times', () => {
  assert.equal(row('title-focused').green, 'simple');
  assert.deepEqual(options('title-focused'), [2, 0, 2, 0]);
  assert.deepEqual(options('title-committed'), [0, 0, 0, 0]);
  assert.deepEqual(options('title-allow-click'), [0, 1, 0, 0]);
  assert.deepEqual(options('title-allow'), [0, 1, 0, 1]);
  assert.deepEqual(options('plain-confirm-vv'), [2, 1, 0, 1]);
  assert.deepEqual(options('plain-resume-vv'), [2, 1, 2, 1]);
  assert.equal(row('pbr-vv-pick').green, 'simple');
  assert.equal(row('pbr-vv-close').mode, 0);
  assert.equal(row('pbr-vv-again').green, 'deferred');
  assert.equal(row('pbr-vv-again').mode, 0);
  assert.equal(row('pbr-vv-again-close').mode, 2);
});

test('HUD remaps, pause actions and semicolon preserve the observed mode', () => {
  for (const state of ['off', 'on']) {
    for (const [screen, kind, numbers] of [['hud', 'key', [1, 2, 3, 4, 5]], ['pause', 'action', [0, 1, 2]]]) {
      for (const i of numbers) {
        const key = ['pbr', state, kind, i].join('-');
        assert.equal(row(key).screen, screen);
        assert.deepEqual(options(key), state === 'off' ? [0, 0, 0, 0] : [2, 1, 2, 1]);
      }
    }
    assert.equal(row('pbr-' + state + '-open').screen, 'other');
  }
  for (const [name, mode] of [['plain-key-off', 0], ['plain-on-key-simple', 0], ['plain-on-key-vv', 2], ['pbr-on-key', 2]]) {
    assert.equal(row(name).action, 'vk:0xBA');
    assert.equal(row(name).mode, mode);
  }
  assert.equal(row('plain-chat').sent, false);
});

test('the same sign changes only after Video, and the no-pbr pair reads Fancy', () => {
  for (const mode of ['simple', 'deferred']) {
    assert.deepEqual(row('clean-' + mode).checked, [mode]);
    assert.deepEqual(row('clean-' + mode + '-inherited').inherited, [mode]);
  }
  assert.deepEqual(options('clean-pick'), [2, 1, 2, 1]);
  assert.deepEqual(options('clean-back'), [0, 1, 2, 1]);
  assert.deepEqual(options('clean-vv-pick'), [0, 1, 0, 1]);
  for (const [phase, value, word] of [['simple', 2, 'VIBRANT'], ['video', 0, 'SIMPLE'],
    ['deferred', 0, 'SIMPLE'], ['vv', 2, 'VIBRANT']]) {
    const key = 'meter-' + phase + '-probe';
    assert.deepEqual(options(key), [value, 1, value, 1]);
    assert.equal(row(key).word, word);
  }
  assert.equal(row('bare-fallback').green, 'fancy');
  assert.deepEqual(options('meter-pack'), [2, 0, 2, 0]);
  assert.deepEqual(options('meter-bare'), options('meter-pack'));
  assert.equal(row('meter-pack').word, 'VIBRANT');
  assert.equal(row('meter-bare').word, 'FANCY');
});

test('all public captures resolve and all three runs end at their initial values', () => {
  assert.equal(data.size, 137);
  assert.equal(record.rows.length, data.size);
  assert.equal(record.runs.length, 3);
  let first = 0;
  for (const { from, through } of record.runs) {
    assert.equal(record.rows[first].name, from);
    first = record.rows.indexOf(row(through)) + 1;
    assert.deepEqual(options(from), [2, 0, 2, 0]);
    assert.deepEqual(options(through), options(from));
  }
  assert.equal(first, data.size);
  assert.ok(record.rows.every(r => r.preset === 0));
  const shots = new Set(record.rows.map(r => r.capture).filter(Boolean));
  assert.equal(shots.size, 19);
  assert.deepEqual(shots, new Set(record.images));
  for (const key of shots) {
    const image = readFileSync('static/img/design/addon-runtime/graphics-' + key + '.jpg');
    assert.equal(image.toString('hex', 0, 3), 'ffd8ff');
    assert.equal(image.toString('hex', image.length - 2), 'ffd9');
  }
});
