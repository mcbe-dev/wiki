import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build, fill, gauge, sidebar } from '../trials/addon-runtime/harbor-light.mjs';

const file = path => readFileSync(new URL('../' + path, import.meta.url));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const main = file('trials/addon-runtime/harbor-light.js').toString().replaceAll('\r\n', '\n');
const data = JSON.parse(file('trials/addon-runtime/results/harbor-light.json'));

function model() {
  const props = new Map(), objectives = new Map(), queue = [], messages = [];
  let active, handler;
  const writes = [], shown = [];
  const scoreboard = {
    getObjectiveAtDisplaySlot: () => active && { objective: active },
    getObjective: key => objectives.get(key),
    setObjectiveAtDisplaySlot: (slot, { objective }) => { assert.equal(slot, 'Sidebar'); active = objective; shown.push(objective.getScore('Charge')); },
    clearObjectiveAtDisplaySlot: slot => { assert.equal(slot, 'Sidebar'); active = undefined; },
    addObjective(id, displayName) {
      if (objectives.has(id)) throw Error('duplicate');
      const scores = new Map();
      const obj = {
        id, displayName,
        getParticipants: () => [...scores.keys()].map(name => ({ displayName: name, type: 'FakePlayer' })),
        getScore: name => scores.get(name),
        setScore(name, n) { scores.set(name, n); writes.push([id, name, n]); },
      };
      objectives.set(id, obj);
      return obj;
    },
  };
  const world = {
    scoreboard, getDynamicProperty: key => props.get(key),
    setDynamicProperty: (key, value) => props.set(key, value),
  };
  const system = {
    afterEvents: { scriptEventReceive: { subscribe(fn) { handler = fn; } } },
    runTimeout(fn, ticks) { queue.push([ticks, fn]); },
  };
  // Run the shipped callbacks against this small synchronous scoreboard model.
  const local = main.replace("} from '@minecraft/server';", '} = api;')
    .replace('import {', 'const {').replaceAll('export function ', 'function ');
  new Function('api', local)({
    world, system, DisplaySlotId: { Sidebar: 'Sidebar' },
    ScoreboardIdentityType: { FakePlayer: 'FakePlayer' }, PlayerPermissionLevel: { Operator: 2 },
  });
  const act = (message, playerPermissionLevel = 2) => handler({
    id: 'aw:lamp', message, sourceEntity: {
      typeId: 'minecraft:player', playerPermissionLevel, sendMessage: value => messages.push(value),
    },
  });
  return { props, objectives, queue, writes, messages, shown, scoreboard, act, active: () => active };
}

test('Storage, publication and permission checks are distinct', () => {
  const m = model();
  for (const role of [0, 1, 3]) {
    m.act('show', role);
    m.act('13', role);
  }
  assert.equal(m.objectives.size, 0);
  assert.equal(m.props.size, 0);
  for (const s of ['-1', '3.5', '101', '1e2', '1 1']) m.act(s);
  assert.equal(m.props.size, 0);
  m.act('store 37');
  assert.equal(m.props.get('aw_lamp_value'), 37);
  assert.equal(m.active(), undefined);
  m.act('show');
  m.act('50');
  m.act('store 87');
  assert.equal(m.active().getScore('Charge'), 50);
  m.act('sync');
  m.act('sync');
  m.act('87');
  assert.deepEqual(m.writes.map(a => a[2]), [37, 50, 87]);
  m.act('off');
  assert.equal(m.active(), undefined);
  assert.equal(m.objectives.get('aw_lamp').getScore('Charge'), 87);
  m.act('store 19');
  m.act('show');
  assert.deepEqual(m.shown, [37, 19]);
});

test('A foreign sidebar or occupied identifier survives show, sync, demo and off', () => {
  const m = model();
  const match = m.scoreboard.addObjective('aw_lamp', 'Harbor Light');
  match.setScore('Charge', 22);
  m.act('show');
  assert.equal(m.active(), undefined);
  assert.match(m.messages.at(-1), /reserved/);
  const other = m.scoreboard.addObjective('reserved', 'Other score');
  other.setScore('Cargo', 17);
  m.scoreboard.setObjectiveAtDisplaySlot('Sidebar', { objective: other });
  for (const cmd of ['show','sync','demo','73','off']) m.act(cmd);
  assert.equal(m.active(), other);
  assert.equal(match.getScore('Charge'), 22);
  assert.equal(other.getScore('Cargo'), 17);
  assert.equal(m.queue.length, 0);
});

test('A later command or a replacement sidebar stops scheduled writes', () => {
  const m = model();
  m.act('demo');
  assert.deepEqual(m.queue.map(x => x[0]), [1, 51, 101, 151, 201, 251, 301]);
  m.act('74');
  for (const [,fn] of m.queue.splice(0)) fn();
  assert.equal(m.active().getScore('Charge'), 74);
  m.act('demo');
  const other = m.scoreboard.addObjective('other', 'Other score');
  m.scoreboard.setObjectiveAtDisplaySlot('Sidebar', { objective: other });
  for (const [,fn] of m.queue.splice(0)) fn();
  assert.equal(m.active(), other);
  assert.equal(other.getScore('Charge'), undefined);
  assert.equal(m.objectives.get('aw_lamp').getScore('Charge'), 74);
  assert.equal(m.props.get('aw_lamp_value'), 74);
  m.act('off');
  assert.equal(m.active(), other);
});

test('The distributed BP and RP match the measured release and exclude the diagnostic entity', t => {
  const root = mkdtempSync(join(tmpdir(), 'harbor-light-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const out = join(root, 'out');
  build(out);
  assert.throws(() => build(out), { code: 'EEXIST' });
  const bytes = (...parts) => readFileSync(join(out, ...parts));
  const kit = unzipSync(bytes('HarborLight.mcaddon'));
  for (const [path, fileBytes] of Object.entries(kit)) {
    const [prefix, ...parts] = path.split('/');
    const folder = prefix === 'LightBP' ? 'behavior_packs' : 'resource_packs';
    assert.deepEqual(Buffer.from(fileBytes), bytes('light', folder, 'light', ...parts));
  }
  assert.equal(Object.keys(kit).length, 8);
  for (const path of Object.keys(kit)) assert.doesNotMatch(path, /buoy|hud_screen/);
  const shipped = Buffer.from(kit['LightBP/scripts/main.js']).toString();
  assert.equal(shipped, main);
  assert.doesNotMatch(shipped, /onScreenDisplay|setActionBar|setTitle|runCommand/);
  const one = id => data.runs.find(x => x.run === id);
  for (const [folder, tag] of [['light', 'light'], ['watch','watch'], ['raw','occupied']]) {
    const bp = (...parts) => bytes(folder, 'behavior_packs', folder, ...parts);
    const manifest = JSON.parse(bp('manifest.json'));
    const run = one(tag);
    assert.equal(hash(bp('scripts/main.js')), run.bp);
    assert.equal(manifest.header.uuid, run.ids[0]);
    assert.deepEqual(manifest.dependencies[0], { module_name: '@minecraft/server', version: '2.12.0' });
    if (folder !== 'raw') {
      const rp = (...parts) => bytes(folder, 'resource_packs', folder, ...parts);
      assert.equal(JSON.parse(rp('manifest.json')).header.uuid, run.ids[1]);
      assert.equal(manifest.dependencies[1].uuid, run.ids[1]);
      assert.equal(hash(rp('ui/scoreboards.json')), run.ui);
      assert.equal(run.ui, one('light').ui);
      if (folder === 'watch') {
        assert.equal(hash(rp('ui/hud_screen.json')), run.hud);
        assert.equal(hash(bp('scripts/buoy.js')), run.buoy);
        assert.equal(hash(bp('entities/buoy.json')), run.entity);
        const actor = JSON.parse(bp('entities/buoy.json'))['minecraft:entity'];
        assert.equal(actor.components['minecraft:damage_sensor'].triggers.deals_damage, 'no');
      }
    } else assert.deepEqual(JSON.parse(bytes(folder, 'world_resource_packs.json')), []);
  }
});

test('A zero-size parent keeps the stock width. Two row collections share index zero', () => {
  const entry = sidebar['scoreboard_sidebar/main'].modifications[0];
  const page = file('src/examples/HarborLight.mdx').toString().replaceAll('\r\n', '\n');
  assert.ok(main.includes(page.split('```js\n')[1].split('\n```')[0]));
  assert.deepEqual(JSON.parse(page.split('```json\n')[1].split('\n```')[0]), fill);
  assert.equal(entry.operation, 'insert_back');
  const outer = entry.value[0].aw_light;
  assert.equal(outer.collection_name, 'scoreboard_players');
  assert.deepEqual(outer.size, [0, 0]);
  assert.equal(outer.controls[0].aw_light_gauge, gauge);
  assert.equal(gauge.controls[1].lamp.collection_name, 'scoreboard_scores');
  assert.equal(gauge.collection_index, 0);
  assert.equal(fill.collection_index, 0);
  assert.match(gauge.bindings.at(-1).source_property_name, /#player_name_sidebar = 'Charge'/);
  assert.equal(fill.bindings[1].source_property_name, '(1 - ((#player_score_sidebar - 0) * .01))');
  for (const [img, w] of [['raw-small',104],['watch-small',288],['light-small',104]]) {
    assert.equal(data.screens.find(r => r.img === img).panelWidth, w);
  }
});

test('Storage can diverge from the sidebar and survive a rejoin', () => {
  const rows = data.rows.filter(r => r.run === 'revised');
  const by = (phase, result) => rows.find(r => r.phase === phase && r.result === result);
  const stored = by('store-87', 'stored');
  assert.deepEqual([stored.stored, stored.score], [87, 50]);
  assert.ok(rows.some(r => r.phase === 'sync' && r.score === 87));
  assert.ok(rows.some(r => r.phase === 'read' && r.stored === 93 && r.score === 41));
  assert.ok(rows.some(r => r.phase === 'sync' && r.score === 93));
  assert.ok(rows.some(r => r.phase === '37' && r.result === 'unchanged'));
  assert.ok(data.rows.some(r => r.run === 'occupied' && r.result === 'reserved'));
  const first = data.rows.find(r => r.run === 'pilot' && r.phase === 'step-2' && r.result === 'paused');
  const fixed = by('step-2', 'paused');
  assert.deepEqual([first.stored, first.score, fixed.stored, fixed.score], [50,25,25,25]);
  const revival = data.packets.filter(p => p.run === 'revised' && p.packet >= 3313 && p.packet < 3388);
  assert.deepEqual(revival.map(p => [p.name,p.score]), [['SetDisplayObjective',undefined],['SetScore',84]]);
});

test('The title, action bar, row value and boss path remain independently observable', () => {
  const emitted = data.packets.filter(p => p.run === 'light');
  const title = emitted.findIndex(p => p.name === 'SetTitle' && p.action === 2 && p.text === 'Blue Hour');
  const middle = emitted.findIndex(p => p.name === 'SetScore' && p.score === 82);
  const bar = emitted.findIndex(p => p.name === 'SetTitle' && p.action === 4 && p.text === 'Cargo ready');
  assert.ok(title >= 0 && title < middle && middle < bar);
  assert.deepEqual(emitted.slice(bar).filter(p => p.name === 'SetScore').map(p => p.score), [0,25,50,75,100,37,0]);
  assert.deepEqual(data.buoy.filter(r => r.run === 'watch' && r.hp).slice(0,2).map(r => r.hp), [75,25]);
  const boss = data.packets.filter(p => p.run === 'watch' && p.name === 'BossEvent');
  assert.ok(boss.some(b => b.action === 0 && b.value === 0.75));
  assert.ok(boss.some(b => b.action === 4 && b.value === 0.25));
  const away = boss.findIndex(b => b.action === 2);
  assert.ok(away > 0 && boss.slice(away).some(b => b.action === 0 && b.value === 0.25));
  const spans = data.screens.filter(r => r.span !== undefined);
  assert.deepEqual(spans.map(s => s.score), [0,50,87,100,37]);
  for (const {span,score} of spans) assert.ok(Math.abs(span - 256 * score / 100) <= 4);
});

test('Each captured score, title pair and buoy state links to packets from its own run', () => {
  assert.equal(new Set(data.screens.map(s => s.img)).size, 20);
  for (const shot of data.screens) {
    const at = (num, expected) => {
      const match = data.packets.find(p => p.run === shot.run && p.packet === num);
      assert.equal(match?.name, expected, shot.img);
      return match;
    };
    assert.equal(at(shot.packet, 'SetScore').score, shot.score);
    if (shot.secondPacket) assert.equal(at(shot.secondPacket, 'SetScore').score, shot.secondScore);
    if (shot.stored !== undefined) {
      assert.ok(data.rows.some(r => r.run === shot.run && r.stored === shot.stored), shot.img);
    }
    if (shot.bossPacket) {
      const boss = at(shot.bossPacket, 'BossEvent');
      assert.equal(boss.value * 100, shot.hp);
      assert.equal(boss.action === 2, shot.distance > 12);
    }
    if (shot.titlePacket) {
      const title = at(shot.titlePacket, 'SetTitle');
      const bar = at(shot.actionbarPacket, 'SetTitle');
      const expected = shot.run === 'light' ? ['Blue Hour','Cargo ready'] : ['Lantern','Route clear'];
      assert.deepEqual([title.action,bar.action,title.text,bar.text], [2,4,...expected]);
      assert.ok(title.packet < shot.packet && shot.packet < bar.packet);
    }
  }
  const visible = data.packets.filter(p => p.run === 'watch' && p.id === 'aw_sim');
  assert.deepEqual(visible.map(p => [p.heading, p.row, p.score]), [
    ['Harbor Light', undefined, undefined], [undefined, 'Charge', 19],
  ]);
  const paused = data.rows.filter(r => r.run === 'watch' && r.slot === 'other');
  assert.deepEqual(paused.map(r => [r.phase,r.result,r.score]), [
    ['show','busy',82], ['off','paused',82], ['55','paused',82],
  ]);
});

test('Both languages use the measured examples and verified original captures', () => {
  for (const dir of ['docs','i18n/en/docusaurus-plugin-content-docs/current']) {
    const page = file(dir + '/server-ui/hud-and-titles.mdx').toString();
    assert.ok(page.includes('<HarborLight />'));
    assert.ok(file(dir + '/guides/hud-server-data.mdx').toString().includes('hud-and-titles.mdx#harbor-light'));
    for (const { img, size, sha256 } of data.screens) {
      const path = '/img/design/addon-runtime/harbor-light-' + img + '.jpg';
      const bytes = file('static' + path);
      assert.equal(hash(bytes), sha256);
      assert.equal(bytes.length, size);
      if (!['test-zero','test-half','test-full','test-reverse'].includes(img)) assert.ok(page.includes(path), img);
    }
  }
});
