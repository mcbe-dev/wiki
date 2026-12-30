import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { build, screens } from '../trials/addon-runtime/trail-note.mjs';

const source = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const script = source('trials/addon-runtime/trail-note.js');
const data = JSON.parse(source('trials/addon-runtime/results/trail-note.json'));
const rows = (variant, phase) => data.rows.filter(r => r.variant === variant && r.phase === phase);
const end = (v, stage) => rows(v, 'stop').find(r => r.stage === stage);
const marker = (v, name) => rows(v, 'note').find(r => r.detail === name);
const answered = (v, stage) => rows(v, 'answer').find(r => r.stage === stage);
const host = v => screens(v)['ui/server_form.json'].third_party_server_screen;
const submit = v => screens(v)['ui/server_form.json'].main_screen_content.controls[0].trail_stack;
const key = v => submit(v).controls[0].trail_submit;

test('Trail Note uses a behavior pack alone. Trail Marker includes the test form and leaves inventory alone', t => {
  const tmp = mkdtempSync(join(tmpdir(), 'trail-note-'));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const out = join(tmp, 'packs');
  build(out);
  assert.throws(() => build(out), { code: 'EEXIST' });
  for (const [name, ids] of Object.entries(data.active)) {
    for (const [i, type] of ['behavior_packs', 'resource_packs'].entries()) {
      const list = JSON.parse(readFileSync(join(out, name, 'world_' + type + '.json')));
      assert.deepEqual(list.map(r => r.pack_id), ids[i] ? [ids[i]] : []);
      if (!ids[i]) continue;
      const manifest = JSON.parse(readFileSync(join(out, name, type, name, 'manifest.json')));
      assert.equal(manifest.header.uuid, ids[i]);
      if (i === 0) {
        assert.deepEqual(manifest.dependencies.slice(0, 2), [
          { module_name: '@minecraft/server', version: data.server },
          { module_name: '@minecraft/server-ui', version: data.serverUi },
        ]);
        assert.equal(manifest.dependencies[2]?.uuid ?? null, ids[1]);
      }
    }
  }
  const guide = unzipSync(readFileSync(join(out, 'TrailNote.mcpack')));
  assert.deepEqual(Object.keys(guide).sort(), ['manifest.json', 'pack_icon.png', 'scripts/main.js', 'scripts/trail-note.js']);
  assert.equal(Buffer.from(guide['scripts/trail-note.js']).toString(), script);
  const pin = unzipSync(readFileSync(join(out, 'TrailMarker.mcaddon')));
  assert.ok(pin['MarkerRP/ui/server_form.json']);
  assert.equal(pin['MarkerRP/ui/inventory_screen.json'], undefined);
  assert.equal(pin['MarkerRP/ui/hud_screen.json'], undefined);
  for (const [path, bytes] of Object.entries(pin)) {
    const [prefix, ...parts] = path.split('/');
    const pack = prefix === 'MarkerBP' ? 'behavior_packs' : 'resource_packs';
    assert.deepEqual(readFileSync(join(out, 'pin', pack, 'pin', ...parts)), Buffer.from(bytes));
  }
  const overlay = unzipSync(readFileSync(join(out, 'TrailOverlay.mcaddon')));
  for (const [path, bytes] of Object.entries(overlay)) {
    const [prefix, ...parts] = path.split('/');
    const pack = prefix === 'MarkerBP' ? 'behavior_packs' : 'resource_packs';
    assert.deepEqual(readFileSync(join(out, 'overlay', pack, 'overlay', ...parts)), Buffer.from(bytes));
  }
  for (const files of [guide, pin, overlay]) {
    for (const name of Object.keys(files).filter(s => s.endsWith('.js'))) {
      assert.doesNotMatch(Buffer.from(files[name]).toString(), /aw:trail|AW-TRAIL|TRIAL_VARIANT/);
    }
  }
  for (const { img } of data.screens) {
    const jpg = readFileSync(new URL('../static/img/design/addon-runtime/trail-note-' + img + '.jpg', import.meta.url));
    assert.equal(jpg.readUInt16BE(0), 0xffd8);
    assert.equal(jpg.readUInt16BE(jpg.length - 2), 0xffd9);
  }
});

test('One mapped row has the same collection and mappings in the menu and walk experiments', () => {
  assert.deepEqual({ ...host('menu'), is_showing_menu: false }, host('walk'));
  assert.deepEqual({ ...host('walk'), should_steal_mouse: true }, host('grab'));
  assert.deepEqual(host('grab'), host('pin'));
  assert.deepEqual(screens('menu')['ui/server_form.json'].main_screen_content,
    screens('walk')['ui/server_form.json'].main_screen_content);
  for (const v of ['menu', 'walk', 'grab', 'bag', 'pin']) {
    assert.equal(submit(v).collection_name, 'form_buttons');
    assert.equal(key(v).collection_index, 0);
    assert.equal(key(v).bindings[0].binding_type, 'collection_details');
    assert.deepEqual(key(v).button_mappings.at(-1), {
      from_button_id: 'button.scoreboard', to_button_id: 'button.form_button_click', mapping_type: 'global',
    });
  }
});

test('A new movement key works in the walking form. Tab submits the first row, clicking does not', () => {
  for (const variant of ['plain', 'menu', 'walk', 'grab']) {
    assert.ok(end(variant, 'free').moving > 0);
    assert.equal(end(variant, 'free').slot, 4);
    const sample = end(variant, 'form');
    assert.equal(sample.slot, 1);
    if (['walk', 'grab'].includes(variant)) {
      assert.ok(sample.moving > 0 && sample.xyz[2] > 3 && sample.look[1] > 20);
      assert.equal(answered(variant, 'click'), undefined);
    } else {
      assert.equal(sample.moving, 0);
      assert.deepEqual(sample.xyz, [0.5, -60, 0.5]);
      assert.deepEqual(sample.look, [0, 0]);
      assert.equal(answered(variant, 'click').detail, '0');
    }
  }
  for (const stage of ['tab', 'walk-stride', 'walk-repeat', 'walk-cycle-submit', 'w-submit', 'after-open']) {
    assert.equal(answered('walk', stage).detail, '0');
  }
  assert.equal(answered('grab', 'second-tab').detail, '0');
  assert.equal(answered('menu', 'enter').detail, '0');
});

test('Keeping W down during opening or submission differs from the Tab-only control', () => {
  const displacement = key => marker('walk', key + '-held').xyz[2] - marker('walk', key + '-plus').xyz[2];
  assert.ok(displacement('w-key') > 3);
  assert.ok(Math.abs(displacement('w-submit')) < 0.01);
  assert.ok(Math.abs(displacement('w-open')) < 0.01);
  assert.ok(end('walk', 'repress').moving > 0);
});

test('HUD actions, busy inventory and a stacked form are separate observations', () => {
  assert.equal(rows('badge', 'request').length, 0);
  assert.equal(rows('badge', 'answer').length, 0);
  assert.equal(end('badge', 'badge-click').slot, 1);
  assert.equal(end('badge', 'badge-slot').slot, 8);
  for (const name of ['menu', 'plain']) {
    assert.equal(rows(name, 'canceled').find(r => r.stage === 'bag').detail, 'UserBusy');
  }
  assert.equal(answered('walk', 'walk-cycle-tab'), undefined);
  assert.equal(answered('walk', 'walk-cycle-submit').detail, '0');
  assert.equal(answered('bag', 'bag-tab').detail, '0');
  assert.equal(answered('bag', 'bag-submit').detail, '0');
  assert.equal(rows('plain', 'instant')[0].stage, 'clock');
  assert.ok(end('plain', 'clock').moving > 0);
  assert.equal(rows('plain', 'request').some(r => r.stage === 'swap'), false);
  assert.equal(answered('plain', 'angle').detail, '1');
});

test('Movement, draw order and inventory input remain independent switches', () => {
  const hud = v => screens(v)['ui/hud_screen.json'].hud_screen;
  assert.deepEqual({ ...hud('bars'), $use_loading_bars: false }, hud('quiet'));
  for (const v of ['bars', 'quiet']) {
    assert.equal(host(v).$use_loading_bars, false);
    assert.equal(host(v).force_render_below, false);
    assert.equal(rows(v, 'answer')[0].detail, '0');
  }
  assert.deepEqual({ ...host('below'), always_accepts_input: true }, host('both'));
  assert.deepEqual(screens('below')['ui/inventory_screen.json'], undefined);
  assert.deepEqual(screens('both')['ui/inventory_screen.json'], undefined);
  assert.equal(answered('below', 'after-close').detail, '0');
  assert.equal(answered('below', 'bag-tab'), undefined);
  const examples = source('src/examples/TrailNoteForm.mdx').trim().split('\n\n')
    .map(text => JSON.parse(text.split('\n').slice(1, -1).join('\n')));
  assert.deepEqual(examples[0].third_party_server_screen, host('pin'));
  assert.deepEqual(examples[1].bindings, key('pin').bindings);
  assert.deepEqual(examples[1].button_mappings, key('pin').button_mappings.slice(-1));
  assert.equal(examples[1].collection_index, key('pin').collection_index);
});

test('The recorded script responses match request order and the measured form IDs', () => {
  for (const { variant, sequence } of data.pairs) {
    const requests = rows(variant, 'request');
    const replies = data.rows.filter(r => r.variant === variant && ['canceled', 'answer'].includes(r.phase));
    assert.equal(sequence.length, requests.length);
    assert.equal(sequence.length, replies.length);
    for (const [i, item] of sequence.entries()) {
      assert.deepEqual([item.sent, item.received, item.reply], [requests[i].tick, replies[i].tick, replies[i].detail]);
      assert.ok(item.received >= item.sent);
      assert.equal(item.form, i + 1);
    }
  }
  assert.equal(data.rows.filter(r => r.phase === 'unavailable').length, 0);
});

test('The inventory overlay has a real pending form. A copied local button does not request one', () => {
  for (const action of ['bag-tab', 'bag-repeat-click', 'before-tab']) {
    assert.equal(answered('both', action).detail, '0');
  }
  assert.equal(rows('dummy', 'request').length, 1);
  assert.equal(answered('dummy', 'positive-tab').detail, '0');
  for (const screen of ['hud_screen', 'inventory_screen']) {
    const group = screens('dummy')['ui/' + screen + '.json'];
    const parent = group.root_panel ?? group.recipe_inventory_screen_content;
    const clone = parent.modifications[0].value[0].static_form;
    assert.equal(clone.collection_name, 'form_buttons');
    const child = clone.controls[0].trail_submit;
    assert.equal(child.collection_index, 0);
    assert.deepEqual(child.bindings, key('dummy').bindings);
    assert.deepEqual(child.button_mappings, key('dummy').button_mappings);
  }
  const excerpt = JSON.parse(source('src/examples/TrailNoteLayer.mdx').trim().split('\n').slice(1, -1).join('\n'));
  assert.deepEqual({ ...host('pin'), should_steal_mouse: false, ...excerpt }, host('both'));
  assert.deepEqual(screens('overlay'), screens('both'));
});

test('One recorded selection, two outgoing responses, and a successful inventory transfer in between', () => {
  const { sequence } = data.pairs.find(group => group.variant === 'both');
  assert.deepEqual(sequence.map(row => row.responsePackets.length), [1, 2, 1]);
  const [first, second] = sequence[1].responsePackets;
  const next = sequence[2];
  assert.equal(sequence[1].reply, '0');
  assert.equal(answered('both', 'inventory-repeat'), undefined);
  assert.deepEqual(data.stack.map(r => r.status), [0, 0, 0, 0]);
  for (const r of data.stack.slice(0, 2)) assert.ok(first < r.packet && r.packet < second);
  for (const r of data.stack.slice(2)) assert.ok(next.requestPacket < r.packet && r.packet < next.responsePackets[0]);
  assert.deepEqual(data.stack.map(r => [r.from.slot, r.to.slot]), [[0, 0], [0, 1], [1, 0], [0, 0]]);
  assert.deepEqual(data.actionBars[0].messages.filter(row =>
    row.packet > sequence[1].requestPacket && row.packet < next.requestPacket).map(r => r.text),
  ['Trail  |  0  /  -60  /  0']);
});

test('The standalone examples display positions and a heading, then accept cancellation', () => {
  assert.deepEqual(data.starter.map(r => [r.variant, r.form, r.action]), [
    ['pin', 1, 'walk-tab'], ['pin', 2, 'repeat-open-cancel'],
    ['guide', 1, 'click-angle'], ['guide', 2, 'esc'],
    ['overlay', 1, 'bag-click'], ['overlay', 2, 'bag-tab'],
  ]);
  assert.deepEqual(data.actionBars[0].messages.slice(-3).map(r => r.text), [
    'Marked  |  0  /  -60  /  3', 'Trail  |  0  /  -60  /  1', 'View  |  0 deg',
  ]);
  assert.deepEqual(data.actionBars[1].messages.map(r => r.text), Array(2).fill('Marked  |  0  /  -60  /  0'));
});

function sandbox() {
  const hooks = {}, jobs = [], pending = [], messages = [];
  const tap = key => ({ subscribe(fn) { hooks[key] = fn; } });
  const api = {
    ButtonState: { Pressed: 'Pressed', Released: 'Released' },
    InputButton: { Sneak: 'Sneak' }, EntityComponentTypes: { Inventory: 'inventory' },
    world: { afterEvents: {
      playerButtonInput: tap('button'), playerHotbarSelectedSlotChange: tap('slot'),
      playerSpawn: tap('spawn'), playerLeave: tap('leave'),
    } },
    system: { run(fn) { jobs.push(fn); } },
    ActionFormData: class {
      title() { return this; }
      body() { return this; }
      button() { return this; }
      show() { return new Promise(resolve => pending.push(resolve)); }
    },
  };
  const install = runInNewContext(script.replace(/^import .*$/gm, '').replace(/^export /gm, '') + '\ninstall', api);
  install();
  const player = {
    id: 'a', isValid: true, selectedSlotIndex: 0,
    getComponent: () => ({ container: { getItem: i => [{ typeId: 'minecraft:clock' }, { typeId: 'minecraft:compass' }][i] } }),
    onScreenDisplay: { setActionBar: text => messages.push(text) },
    location: { x: 4.79, y: -0.05, z: 12 }, getRotation: () => ({ y: 63.5 }),
  };
  const button = state => hooks.button({ player, button: 'Sneak', newButtonState: state });
  return { hooks, player, pending, messages, jobs, button,
    press() { button('Pressed'); button('Released'); jobs.shift()?.(); },
  };
}

test('Mocked item swaps, spawn and a stale Sneak release do not open a form', () => {
  const { player, button, press, hooks, jobs, messages, pending } = sandbox();
  button('Released');
  button('Pressed');
  player.selectedSlotIndex = 1;
  hooks.slot({ player });
  button('Released');
  button('Pressed');
  hooks.spawn({ player });
  button('Released');
  assert.equal(jobs.length, 0);
  player.selectedSlotIndex = 0;
  press();
  assert.deepEqual(messages, ['Trail  |  4  /  -1  /  12']);
  assert.equal(pending.length, 0);
});

test('Mocked late replies cannot act on a replaced menu and UserBusy does not trigger a retry', async () => {
  const { player, press, hooks, messages, pending, jobs } = sandbox();
  player.selectedSlotIndex = 1;
  press();
  press();
  assert.equal(pending.length, 1);
  hooks.leave({ playerId: 'a' });
  press();
  assert.equal(pending.length, 2);
  pending.shift()({ selection: 0 });
  await new Promise(resolve => setImmediate(resolve));
  press();
  assert.equal(pending.length, 1);
  pending.shift()({ canceled: true, cancelationReason: 'UserBusy' });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(jobs.length, 0);
  assert.deepEqual(messages, []);
  press();
  pending.shift()({ selection: 1 });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(messages, ['View  |  64 deg']);
});
