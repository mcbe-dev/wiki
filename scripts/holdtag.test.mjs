import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/holdtag.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const source = read('trials/addon-runtime/holdtag.js');
const result = JSON.parse(read('trials/addon-runtime/results/holdtag.json'));
const cases = ['hud', 'pointer', 'early', 'menu'];
const all = cases.flatMap(name => result[name]);
const stops = new Map(all.filter(row => row.kind === 'stop').map(row => [row.name, row]));

test('Hold Tag ships only the shown reconciler and optional action bar', t => {
  const temp = mkdtempSync(join(tmpdir(), 'check-holdtag-'));
  t.after(() => rmSync(temp, { recursive: true, force: true }));
  const root = join(temp, 'cases');
  build(root);
  assert.throws(() => build(root), { code: 'EEXIST' });
  const files = unzipSync(readFileSync(join(root, 'HoldTag.mcpack')));
  assert.deepEqual(Object.keys(files).sort(), [
    'manifest.json', 'scripts/holdtag-meter.js', 'scripts/holdtag.js', 'scripts/main.js',
  ]);
  for (const [name, data] of Object.entries(files)) {
    assert.deepEqual(Buffer.from(data), readFileSync(join(root, 'starter/behavior_packs/holdtag', name)));
  }
  assert.equal(Buffer.from(files['scripts/holdtag.js']).toString(), source);
  assert.equal(read('src/examples/HoldTag.mdx').trim().split('\n').slice(1, -1).join('\n').trim(), source.trim());
  for (const name of ['starter', ...cases]) {
    const file = path => JSON.parse(readFileSync(join(root, name, path), 'utf8'));
    const bp = file('behavior_packs/holdtag/manifest.json');
    assert.equal(bp.dependencies[0].version, result.serverModule);
    assert.equal(bp.header.uuid, result.active[name][0]);
    assert.deepEqual(file('world_behavior_packs.json'), [{ pack_id: bp.header.uuid, version: bp.header.version }]);
    const rp = file('world_resource_packs.json');
    assert.equal(rp[0]?.pack_id ?? null, result.active[name][1]);
    if (name === 'starter') continue;
    const ui = file('resource_packs/holdtag/ui/holdtag.json');
    const screen = file('resource_packs/holdtag/ui/hud_screen.json').hud_screen;
    assert.equal(Boolean(screen.is_showing_menu), name === 'menu');
    assert.equal(Boolean(screen.absorbs_input), name === 'menu');
    assert.equal(screen.should_steal_mouse === false, ['menu', 'pointer'].includes(name));
    for (const [i, mapping] of screen.button_mappings.entries()) {
      const id = ['aw_hold', 'jump', 'sneak', 'slot_8', 'slot_5', 'hotbar_inventory_button'][i];
      assert.deepEqual(mapping, { from_button_id: 'button.slot' + (i + 1), to_button_id: 'button.' + id, mapping_type: 'global' });
      const button = ui.pad.controls[i]['test_' + id];
      assert.deepEqual(button.button_mappings, [{ from_button_id: 'button.menu_select', to_button_id: 'button.' + id, mapping_type: 'pressed' }]);
      assert.equal(ui['seen' + i].play_event, mapping.to_button_id);
    }
  }
});

test('Two simulated players retain unrelated tags, recover on spawn and avoid repeated writes', () => {
  let sync, spawn;
  let players = [];
  const make = () => {
    const tags = new Set(['unrelated']);
    const held = new Set();
    const writes = [];
    return {
      tags, held, writes,
      inputInfo: { getButtonState: key => held.has(key) ? 'Pressed' : 'Released' },
      hasTag: tag => tags.has(tag),
      addTag(tag) { tags.add(tag); writes.push('+' + tag); },
      removeTag(tag) { tags.delete(tag); writes.push('-' + tag); },
    };
  };
  runInNewContext(source.replace(/^import [^\n]+\n/, ''), {
    world: { afterEvents: { playerSpawn: { subscribe(fn) { spawn = fn; } } }, getAllPlayers: () => players },
    system: { runInterval(fn, period) { sync = fn; assert.equal(period, 1); } },
    ButtonState: { Pressed: 'Pressed' }, InputButton: { Jump: 'Jump', Sneak: 'Sneak' },
  });
  const a = make(), b = make();
  players = [a, b];
  a.held.add('Jump');
  b.held.add('Sneak');
  sync();
  sync();
  assert.deepEqual(a.writes, ['+aw_jump']);
  assert.deepEqual(b.writes, ['+aw_sneak']);
  players = [b];
  a.held.clear();
  b.held.clear();
  sync();
  assert.deepEqual([...b.tags], ['unrelated']);
  spawn({ player: a });
  assert.deepEqual([...a.tags], ['unrelated']);
  players = [a, b];
  b.tags.add('aw_jump');
  sync();
  assert.deepEqual([...b.tags], ['unrelated']);
});

test('Every recorded tick in a measurement window agrees with both tag bits', () => {
  assert.equal(all.length, 163);
  assert.equal(stops.size, all.filter(row => row.kind === 'start').length);
  for (const name of cases) {
    let start, count;
    for (const row of result[name]) {
      if (row.kind === 'start') {
        assert.equal(start, undefined);
        start = row;
        count = 0;
      }
      if (row.kind === 'button' && start) count++;
      if (row.kind !== 'stop') continue;
      assert.equal(row.start, start.tick);
      assert.equal(row.name, start.name);
      assert.equal(row.events, count);
      let tick = start.tick + 1;
      for (const [first, state, n] of row.samples) {
        assert.equal(first, tick);
        assert.ok(n > 0);
        const [inputs, tags] = state.split('/');
        assert.match(inputs, /^[01]{2}$/);
        assert.equal(inputs, tags);
        tick += n;
      }
      assert.equal(tick, row.tick + 1);
      start = undefined;
    }
    assert.equal(start, undefined);
  }
});

test('HUD actions, gameplay controls, inventory transitions and a same-tick tap stay distinct', () => {
  const shape = name => stops.get(name).samples.map(([, value]) => value.slice(0, 2));
  for (const name of ['key-hud-jump', 'key-hud-sneak', 'key-hud-custom', 'jump-global',
    'click-jump', 'click-slot', 'in-menu', 'menu-native', 'menu-click-jump', 'menu-click-sneak', 'menu-click-custom']) {
    assert.equal(stops.get(name).events, 0);
    assert.deepEqual(shape(name), ['00']);
  }
  for (const name of ['hotbar', 'bar-global', 'menu-click-slot', 'pointer-slot']) assert.equal(stops.get(name).slot, 7);
  assert.equal(stops.get('menu-click-reset').slot, 4);
  assert.equal(stops.get('click-slot').slot, 0);
  for (const name of ['native-jump', 'pad-a', 'inv-jump', 'held-inv-jump', 'jump-control']) {
    assert.deepEqual(shape(name), ['00', '10', '00']);
    assert.equal(stops.get(name).events, 2);
  }
  for (const name of ['native-sneak', 'pad-b', 'inv-sneak', 'held-inv-sneak']) {
    assert.deepEqual(shape(name), ['00', '01', '00']);
    assert.equal(stops.get(name).events, 2);
  }
  assert.deepEqual(shape('native-both'), ['00', '10', '11', '01', '00']);
  assert.equal(stops.get('brief').events, 12);
  assert.equal(shape('brief').filter(value => value === '10').length, 5);
  assert.deepEqual(result.hud.filter(row => row.kind === 'button' && row.tick === 32229)
    .map(row => [row.state, row.inputs, row.tags]), [['Pressed', '00', '00'], ['Released', '00', '00']]);
});

test('The reader registered before reconciliation saw saved tags on both return visits', () => {
  const rows = result.early;
  const before = rows.filter(row => row.kind === 'before');
  assert.deepEqual(before.map(row => row.tags), ['00', '01', '11']);
  for (const row of before.slice(1)) {
    const tick = rows.filter(r => r.tick === row.tick);
    assert.deepEqual(tick.map(r => r.kind), ['before', 'first', 'spawn', 'settled']);
    assert.deepEqual(tick.slice(1).map(r => r.tags), ['00', '00', '00']);
    assert.equal(tick[1].inputs, '00');
  }
});
