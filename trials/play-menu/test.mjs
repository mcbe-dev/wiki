import { test } from 'node:test';
import assert from 'node:assert/strict';
import { strFromU8, unzipSync } from 'fflate';
import { pack } from './build.mjs';
import { diagnostic } from './probes.mjs';
import { menuRecords } from './inspect.mjs';

const read = (files, path) => JSON.parse(strFromU8(files[path]));
const files = unzipSync(pack());
const start = read(files, 'ui/start_screen.json');

test('reproducible global resource pack, no game assets or diagnostics', () => {
  assert.deepEqual(pack(), pack());
  assert.deepEqual(Object.keys(files).sort(), [
    'manifest.json', 'texts/en_US.lang', 'texts/ko_KR.lang', 'texts/languages.json', 'ui/start_screen.json',
  ]);
  const { header, modules } = read(files, 'manifest.json');
  assert.deepEqual(modules.map(m => m.type), ['resources']);
  assert.deepEqual(header.min_engine_version, [1, 26, 70]);
  assert.deepEqual(header.version, modules[0].version);
  assert.notEqual(header.uuid, modules[0].uuid);
  assert.doesNotMatch(JSON.stringify(start), /probe_|lab_sheet|menu_open_uri|https?:|127\.0\.0\.1/);
});

test('replace only Play and keep the original play stack and focus path', () => {
  assert.equal(start.namespace, 'start');
  const [row] = start['main_buttons_panel/stacked_rows'].modifications;
  assert.deepEqual([row.array_name, row.control_name, row.operation], ['controls', 'play', 'replace']);
  const play = row.value[0]['play@start.stacked_row'];
  assert.equal(play.ignored, '(not $play_button_visible)');
  const [left, right] = play.controls;
  assert.equal(left['play_left@start.play_button_stack'].size[0], '50%');
  const button = right['bw_servers@start.servers_button'];
  assert.equal(button.$button_text, 'playmenu.servers');
  assert.equal(button.$focus_override_left, 'play_button');
  assert.equal(start['play_button_stack/play_button'].$focus_override_right, 'bw_servers');
});

test('the two mapped keyboard actions are scoped to visible Play on the start screen', () => {
  const [edit] = start.start_screen.modifications;
  assert.equal(edit.array_name, 'button_mappings');
  assert.equal(edit.operation, 'insert_back');
  assert.deepEqual(edit.value.map(v => [v.from_button_id, v.to_button_id]), [
    ['button.menu_tab_left', '$play_button_target'],
    ['button.menu_tab_right', 'button.menu_servers'],
  ]);
  for (const v of edit.value) {
    assert.equal(v.ignored, '(not $play_button_visible)');
    assert.equal(v.input_mode_condition, 'not_gamepad');
    assert.equal(v.mapping_type, 'global');
  }
});

test('both languages keep the world count and cover both saved and empty states', () => {
  const langs = read(files, 'texts/languages.json');
  assert.deepEqual(langs, ['en_US', 'ko_KR']);
  for (const lang of langs) {
    const lines = strFromU8(files['texts/' + lang + '.lang']).trim().split(/\r?\n/);
    const labels = Object.fromEntries(lines.map(l => l.split('=')));
    assert.equal(lines.length, Object.keys(labels).length);
    for (const key of ['pack.name', 'pack.description', 'playmenu.servers', 'hbui.PlayScreen.servers',
      'hbui.MainMenu.PlayButton.label', 'hbui.ServersTabV2.myServers', 'hbui.ServersTabV2.addServer',
      'hbui.MyServersRoute.title', 'hbui.MyServersRoute.details.play']) assert.ok(labels[key], key);
    assert.match(labels['hbui.PlayScreen.allWorlds'], /\(%1\$s\)$/);
  }
});

test('standalone probes have distinct IDs and only the selected experiment', () => {
  const grids = unzipSync(diagnostic('StartGrids'));
  const overlay = unzipSync(diagnostic('OverlayButtons'));
  const uuids = [files, grids, overlay].flatMap(f => {
    const m = read(f, 'manifest.json');
    return [m.header.uuid, m.modules[0].uuid];
  });
  assert.equal(new Set(uuids).size, 6);
  assert.deepEqual(Object.keys(grids).sort(), Object.keys(files).sort());
  const grid = read(grids, 'ui/start_screen.json').start_screen_content;
  const cells = grid.modifications[0].value[0].lab_sheet.controls;
  assert.equal(cells.length, 10);
  assert.deepEqual(cells[1].probe_0.grid_dimensions, [2, 1]);
  for (const i of [1, 2, 3, 4]) {
    const el = cells[2 * i + 1]['probe_' + i];
    assert.equal(el.grid_dimension_binding, el.bindings[0].binding_name);
  }
  assert.deepEqual(read(overlay, 'ui/start_screen.json'), start);
  for (const ns of ['toast_screen', 'debug_screen']) {
    const ui = read(overlay, 'ui/' + ns + '.json');
    assert.equal(ui.namespace, ns);
    assert.match(JSON.stringify(ui), /button\.menu_servers/);
  }
  assert.throws(() => diagnostic('other'), /Unknown probe/);
});

function archive(names) {
  const buf = Buffer.alloc(16 + names.length * 258);
  buf.write('7d2725b1a0527026', 'hex');
  buf.writeUInt32LE(names.length, 8);
  buf.writeUInt32LE(1, 12);
  names.forEach((name, i) => {
    const p = 16 + i * 256;
    buf[p] = Buffer.byteLength(name);
    buf.write(name, p + 1);
    buf.writeUInt32LE(2 * i, p + 248);
    buf.writeUInt32LE(2, p + 252);
    buf.write('{}', 16 + names.length * 256 + 2 * i);
  });
  return buf;
}

test('UI archive reads only selected records by relative offset', () => {
  const { count, files: records } = menuRecords(archive(['unused', 'play_screen.json']));
  assert.equal(count, 2);
  assert.deepEqual([...records], [['play_screen.json', {}]]);
});

test('UI archive fails visibly on wrong formats, incomplete or ambiguous records', () => {
  const buf = archive(['start_screen.json']);
  assert.throws(() => menuRecords(Buffer.alloc(16)), /header/);
  assert.throws(() => menuRecords(buf.subarray(0, 16)), /directory/);
  assert.throws(() => menuRecords(buf.subarray(0, -1)), /record/);
  assert.throws(() => menuRecords(archive(['play_screen.json', 'play_screen.json'])), /Duplicate/);
  buf[16] = 248;
  assert.throws(() => menuRecords(buf), /record name/);
});
