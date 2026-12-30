import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build, guide, observe, remember } from '../trials/addon-runtime/waypoint.mjs';

const file = name => readFileSync(new URL('../' + name, import.meta.url));
const data = JSON.parse(file('trials/addon-runtime/results/waypoint.json'));
const shot = img => data.screens.find(s => s.img === img);
const run = id => data.runs.find(r => r.run === id);
const record = phase => data.rows.find(r => r.run === 'relay' && r.phase === phase);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

test('The practice pack contains only the measured resource pack', t => {
  const temp = mkdtempSync(join(tmpdir(), 'waypoint-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const out = join(temp, 'packs');
  build(out);
  assert.throws(() => build(out), { code: 'EEXIST' });
  const kit = unzipSync(readFileSync(join(out, 'Waypoint.mcpack')));
  assert.deepEqual(Object.keys(kit).sort(), [
    'manifest.json', 'pack_icon.png', 'textures/aw_way/star.png', 'ui/hud_screen.json',
  ]);
  for (const [name, bytes] of Object.entries(kit)) {
    assert.deepEqual(Buffer.from(bytes), readFileSync(join(out, 'way', 'resource_packs', 'way', name)));
  }
  const scenario = (...parts) => readFileSync(join(out, ...parts));
  assert.deepEqual(JSON.parse(scenario('way', 'world_behavior_packs.json')), []);
  const manifest = JSON.parse(Buffer.from(kit['manifest.json']).toString());
  assert.equal(manifest.header.uuid, run('way').ids[1]);
  assert.deepEqual(manifest.modules.map(r => r.type), ['resources']);
  assert.equal(sha(kit['ui/hud_screen.json']), run('way').ui);
  const bp = JSON.parse(scenario('relay', 'behavior_packs', 'relay', 'manifest.json'));
  assert.deepEqual(bp.dependencies[0], { module_name: '@minecraft/server', version: '2.12.0' });
  assert.equal(sha(scenario('relay', 'resource_packs', 'relay', 'ui', 'hud_screen.json')), run('relay').ui);
  assert.equal(sha(scenario('relay', 'behavior_packs', 'relay', 'scripts', 'observe.js')), run('relay').script);
});

test('The stored value and the display that follows F1 are independent controls', () => {
  const mdx = file('src/examples/Waypoint.mdx').toString().replaceAll('\r\n', '\n');
  const [storage, gate] = mdx.split('```json\n').slice(1).map(s => JSON.parse(s.split('\n```')[0]));
  assert.deepEqual(storage, remember);
  assert.deepEqual(remember.bindings.slice(0, 2).map(b => b.binding_condition), ['always', 'visibility_changed']);
  const [store, card] = guide.hud_content.modifications[0].value;
  assert.deepEqual(store.aw_way_latch, remember);
  assert.match(card.aw_way_card.bindings[0].source_property_name, /WP:OFF/);
  assert.equal(card.aw_way_card.bindings[0].source_control_name, 'aw_way_latch');
  assert.doesNotMatch(JSON.stringify(guide), /#hud_visible|#hotbar_visible/);
  const [outside, follow, mirror] = observe.hud_content.modifications[0].value;
  const inside = observe.root_panel.modifications[0].value[0].aw_root_box;
  assert.deepEqual(inside.controls.find(c => c.aw_root_latch).aw_root_latch, remember);
  assert.deepEqual(outside.aw_content_box.controls.find(c => c.aw_content_latch).aw_content_latch, remember);
  assert.deepEqual(follow.aw_follow.bindings, [gate]);
  assert.equal(follow.aw_follow.controls[2].aw_follow_pin.bindings[0].source_control_name, 'aw_content_latch');
  assert.equal(mirror.aw_echo.controls[2].aw_echo_pin.bindings[0].source_control_name, 'aw_root_latch');
});

test('Incoming titles, last matching text and visible controls diverge while F1 hides the HUD', () => {
  for (const s of data.screens.filter(s => s.run === 'relay')) {
    assert.equal(s.root, !s.hidden);
    assert.equal(s.follow, !s.hidden);
    assert.ok(s.content && s.mirror);
    assert.equal(s.contentEdge, '');
    const messages = data.packets.filter(p => p.run === 'relay' && p.packet <= s.packet && p.action === 2);
    assert.equal(messages.at(-1).text, s.live);
    assert.equal(messages.filter(p => p.text.startsWith('WP:')).at(-1).text, s.contentPin);
  }
  for (const img of ['hill', 'bay', 'rain', 'return']) assert.equal(shot(img).rootPin, 'WP:DOCK');
  assert.equal(shot('return').rootEdge, 'Rain');
  assert.equal(shot('return').contentPin, 'WP:BAY');
  assert.equal(shot('west-back').rootPin, 'WP:WEST');
  for (const [img, title] of [['clear-back', 'WP:LAKE'], ['post-api', 'WP:WOOD']]) {
    const s = shot(img);
    assert.equal(data.packets.find(r => r.run === s.run && r.packet === s.packet).action, 0);
    assert.equal(s.center, title);
  }
  assert.equal(shot('clear-visible').center, '');
  assert.equal(shot('erase').center, '');
  assert.equal(shot('peak-back').center, 'WP:PEAK');
  assert.equal(shot('short-release').center, '');
  assert.ok(record('elapsed').tick - record('flash-WP:RIDGE').tick > 20);
});

test('Both server queries track command and script overrides across F1', () => {
  for (const row of data.rows) {
    assert.deepEqual(row.hidden, row.forced);
    assert.equal(row.hidden.includes(5), row.hotbar);
    assert.equal(row.hidden.includes(4), row.cross);
  }
  for (const [before, during, expected] of [
    ['base', 'reset-f1', []],
    ['command', 'command-f1', [5]],
    ['hide-pair', 'pair-f1', [4, 5]],
    ['command-all', 'command-all-f1', Array.from({ length: 13 }, (_, i) => i)],
  ]) {
    for (const phase of [before, during]) {
      assert.deepEqual(record(phase).hidden, expected);
      assert.deepEqual(record(phase + '-later').hidden, expected);
    }
  }
  assert.deepEqual(record('done').hidden, []);
  const overrides = data.packets.filter(r => r.run === 'relay' && r.name === 'SetHud');
  assert.deepEqual(overrides.map(p => p.elements.length), [1, 1, 2, 2, 13, 13]);
  assert.deepEqual(overrides.map(p => p.visibility), [0, 1, 0, 1, 0, 1]);
});

test('The standalone waypoint responds to an explicit off token and needs a resend after rejoining', () => {
  assert.equal(shot('creek').hidden, true);
  assert.equal(shot('normal').center, 'Dusk');
  assert.equal(shot('cleared').center, '');
  for (const img of ['creek', 'dusk', 'normal', 'cleared', 'replay']) assert.equal(shot(img).value, 'Blue Creek');
  for (const img of ['off', 'disabled', 'rejoin']) assert.equal(shot(img).card, false);
  assert.equal(shot('resend').card, true);
  assert.equal(shot('replay').card, true);
});

test('Every screenshot matches the recorded file and linked packet', () => {
  assert.equal(new Set(data.screens.map(r => r.img)).size, 44);
  for (const s of data.screens) {
    const jpeg = file('static/img/design/addon-runtime/waypoint-' + s.img + '.jpg');
    assert.equal(jpeg.length, s.size);
    assert.equal(sha(jpeg), s.sha256);
    if (s.phase) assert.ok(record(s.phase), s.phase);
    if (s.packet) assert.ok(data.packets.some(p => p.run === s.run && p.packet === s.packet));
  }
});
