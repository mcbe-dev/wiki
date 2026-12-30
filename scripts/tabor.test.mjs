import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/tabor/build.mjs';
import { castRows } from '../trials/addon-runtime/tabor/actors.mjs';
import { measure } from '../trials/addon-runtime/tabor/measure.mjs';

const result = JSON.parse(readFileSync('trials/addon-runtime/results/tabor.json'));
const images = result.images;
const lines = readFileSync('trials/addon-runtime/results/tabor-content.txt', 'utf8').trim().split(/\r?\n/);
const tag = 'AW tabor ';
const data = lines.filter((l) => l.includes(tag)).map((l) => JSON.parse(l.split(tag)[1]));
const wave = (stage, n) => data.filter((r) => r.stage === stage && r.wave === n);
const event = (list, key) => list.find((r) => r.event === key)?.tick;
const samples = (list) => list.filter((r) => r.type === 'sample');
const moved = (list) => samples(list).find((r) => r.point[0] !== -4.5);
const code = (name) => images[name].observed.map((x) => x ?? '-').join('');
const clip = (id) =>
  JSON.parse(
    readFileSync('src/examples/Tabor' + id + '.mdx', 'utf8')
      .trim()
      .split('\n')
      .slice(1, -1)
      .join('\n'),
  );
function pair(t, id) {
  const root = mkdtempSync(join(tmpdir(), 'tabor-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const folder = join(root, id);
  build(id, folder);
  assert.throws(() => build(id, folder), /EEXIST/);
  const zip = unzipSync(readFileSync(join(folder, 'tabor-' + id + '.mcaddon')));
  const json = (k) => JSON.parse(Buffer.from(zip[k]));
  const bp = json('BP/manifest.json'),
    rp = json('RP/manifest.json');
  assert.equal(bp.dependencies[0].uuid, rp.header.uuid);
  for (const p of [bp, rp]) assert.deepEqual(p.header.min_engine_version, [1, 26, 70]);
  const entity = (name) => json('BP/entities/' + name + '.json')['minecraft:entity'];
  const view = (name) => json('RP/entity/' + name + '.entity.json')['minecraft:client_entity'].description;
  return { zip, bp, rp, entity, view, json };
}

test('Tabor keeps scriptless twins byte-equivalent and build variants isolated', (t) => {
  const ids = new Set(),
    packs = {};
  for (const { id, script, files, records } of result.variants) {
    const { zip, bp, rp, entity } = pair(t, id);
    assert.equal(Object.keys(zip).length, files);
    assert.equal(data.filter((r) => r.stage === id).length, records);
    for (const p of [bp, rp])
      for (const item of [p.header, ...p.modules]) {
        assert(!ids.has(item.uuid));
        ids.add(item.uuid);
      }
    if (script) assert.deepEqual(bp.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
    else {
      assert.deepEqual(
        bp.modules.map((m) => m.type),
        ['data'],
      );
      assert(!Object.keys(zip).some((k) => /\.(js|mcfunction)$/.test(k)));
      for (const name of ['dummy', 'relay', 'relay_sky', 'relay_sun']) {
        assert.deepEqual(entity(name).component_groups['tabor:gone'], { 'minecraft:instant_despawn': {} });
      }
      assert.equal(entity('dummy').components['minecraft:timer'].time.max, 90);
      assert.equal(entity('relay').component_groups['tabor:standby']['minecraft:timer'].time.max, 45);
      assert.equal(entity('relay').component_groups['tabor:chant']['minecraft:timer'].time.max, 60);
      assert.deepEqual(
        entity('relay').components['minecraft:behavior.nearest_attackable_target'].entity_types.map(
          (r) => r.filters.value,
        ),
        ['tabor_dummy'],
      );
    }
    packs[id] = pairWithoutManifests(zip);
  }
  assert.deepEqual(packs.guard, packs.lantern);
  assert.deepEqual(packs.trace, packs.relay);
  assert.deepEqual(packs.jump, pairWithoutManifests(pair(t, 'jump').zip));
  assert.throws(() => build('unknown', 'unused'), /Unknown/);
});
function pairWithoutManifests(zip) {
  return Object.fromEntries(
    Object.entries(zip).filter(([k]) => !k.endsWith('/manifest.json') && !k.startsWith('BP/scripts/')),
  );
}

test('Tabor separates a registered alias from a wired cast and an arbitrary clip', (t) => {
  const { entity, view, json } = pair(t, 'cast');
  const a = view('name'),
    b = view('hook');
  assert.deepEqual(a.animations, b.animations);
  assert.equal(a.animations.casting, 'animation.tabor.casting');
  assert.deepEqual(a.scripts.animate, ['lights']);
  assert.deepEqual(b.scripts.animate, [{ casting: 'q.is_casting' }, 'lights']);
  const clips = json('RP/animations/tabor.animation.json').animations;
  assert.deepEqual(clips['animation.tabor.casting'], clips['animation.tabor.flare']);
  for (const s of castRows) {
    const goal = entity(s.id).components['minecraft:behavior.summon_entity'];
    assert.deepEqual(
      goal.summon_choices.map((c) => c.do_casting),
      [s.cast ?? undefined, s.cast ?? undefined],
    );
    assert.deepEqual(
      goal.summon_choices.map((c) => c.particle_color),
      [
        [255, 72, 35, 255],
        [25, 145, 255, 255],
      ],
    );
  }
  assert.equal(code('cast-day-cast'), '01120111');
  assert.equal(code('cast-day-queue'), '01120112');
  assert.equal(code('cast-day-held'), '00000100');
  assert.equal(code('cast-day-next'), '01210122');
  assert.equal(code('cast-day-gone'), '00000000');
  assert.deepEqual(images['cast-day-cast'].state, [
    '1ef4ff',
    '1ef4ff',
    '1ef4ff',
    '1ef4ff',
    '333fff',
    '333fff',
    '1ef4ff',
    '1ef4ff',
  ]);
  assert.deepEqual(images['cast-day-queue'].top, images['cast-day-cast'].top);
  const all = data.filter((r) => r.stage === 'cast' && r.type === 'summon');
  assert.equal(all.length, 64);
  const day = all.filter((q) => q.tick > 29109);
  for (const [name, start] of [
    ['cast', 0],
    ['next', 8],
  ]) {
    const children = day.slice(start, start + 8);
    for (const [i, s] of castRows.entries()) {
      const color = images['cast-day-' + name].top[i];
      assert(['ff4823', '1991ff'].includes(color));
      assert(children.some((r) => r.child === s.id + (color === 'ff4823' ? '_sun' : '_sky')));
    }
  }
});

test('Tabor isolates the distance threshold and 61-tick wind-up in two full passes', () => {
  for (const start of [2, 14]) {
    for (const [offset, distance] of [9, 9, 9, 4.875, 5, 5.125, 4.875, 5, 5.125].entries()) {
      const list = wave('edge', start + offset);
      const front = list[0];
      assert.equal(front.distance, distance);
      const acquired = event(list, 'acquired');
      assert(acquired > front.tick);
      const jump = moved(list),
        direct = front.id === 'direct';
      if (distance > 5 && front.id !== 'dry') {
        assert.equal(jump.tick - acquired, direct ? 0 : 62);
        assert.deepEqual(jump.point, [distance === 9 ? 1.498 : 1.494, 90, 0.5]);
        assert.equal(
          samples(list)
            .filter((r) => r.point[0] !== -4.5)
            .every((r) => r.point[0] === jump.point[0]),
          true,
        );
      } else assert.equal(jump, undefined);
      if (direct) continue;
      const ready = samples(list).find((q) => q.flags[0]);
      const active = samples(list).find((q) => q.flags[1]);
      assert.equal(ready.tick - acquired, 1);
      assert.equal(active.tick - ready.tick, 61);
      assert.equal(event(list, 'try') - acquired, 61);
      assert.equal(event(list, 'done') - event(list, 'try'), 41);
    }
  }
  assert.equal(code('edge-photo-wait'), '1-');
  assert.equal(code('edge-photo-open'), '-2');
  assert.equal(code('edge-idle-open'), '2-');
});

test('Tabor distinguishes the two light chances from random_teleports', (t) => {
  const { entity } = pair(t, 'edge');
  const move = [false, true, false, true, false, false, true, true];
  for (const [i, expected] of move.entries()) {
    const list = wave('edge', 26 + i);
    const { id, group } = list[0];
    const warp = entity(id).components['minecraft:teleport'];
    assert.equal(warp.random_teleports, false);
    assert.equal(warp[group === 'sun' ? 'light_teleport_chance' : 'dark_teleport_chance'], Number(expected));
    assert.equal(
      list.some((r) => r.type === 'target'),
      false,
    );
    assert.equal(Boolean(moved(list)), expected);
    assert.equal(list.find((r) => r.type === 'end').elapsed, expected ? 1 : 46);
  }
  const raw = wave('jump', 1);
  assert(moved(raw).tick < raw.find((q) => q.type === 'target').tick);
});

test('Tabor checks a lost target at expiration, including both callbacks on one tick', () => {
  for (const start of [11, 23]) {
    for (const [offset, cut] of [30, 55, 60].entries()) {
      const list = wave('edge', start + offset),
        acquired = event(list, 'acquired');
      assert.equal(list.find((r) => r.type === 'escape').tick - acquired, cut);
      assert.equal(event(list, 'escape') - acquired, cut + 1);
      assert.equal(moved(list), undefined);
      assert.equal(
        samples(list).some((q) => q.flags[1]),
        cut === 60,
      );
      if (cut === 60) assert.equal(event(list, 'try'), event(list, 'escape'));
    }
  }
  for (const id of [1, 2, 3, 8]) {
    const list = wave('guard', id);
    assert.equal(moved(list), undefined);
    assert.equal(
      samples(list).some((q) => q.flags[1]),
      false,
    );
    assert.equal(
      list.some((r) => r.type === 'summon'),
      false,
    );
    if (list[0].cut === 60) assert.equal(event(list, 'try'), event(list, 'escape'));
  }
  assert.equal(code('guard-wait'), '1-');
  assert.equal(code('guard-cut'), '0-');
});

test('Tabor guarded lantern casts directly at close range and after a jump at longer range', () => {
  for (const id of [4, 5, 6, 7, 9]) {
    const list = wave('guard', id);
    const far = list[0].distance > 5;
    const cast = list.find((q) => q.type === 'summon');
    assert.equal(cast.child, 'relay_sun');
    assert.equal(cast.tick - event(list, 'acquired'), far ? 163 : 61);
    assert.equal(Boolean(moved(list)), far);
    assert.equal(
      samples(list).some((q) => q.flags[0]),
      far,
    );
  }
  const first = wave('trace', 1);
  assert.equal(event(first, 'sky'), 27315);
  assert.deepEqual(
    first.filter((q) => q.type === 'spawn').map((q) => [q.tick, q.id]),
    [
      [27132, 'relay'],
      [27172, 'dummy'],
      [27339, 'relay_sun'],
      [27499, 'relay_sky'],
    ],
  );
  const again = wave('trace', 2);
  assert.equal(moved(again).tick, 28224);
  assert.equal(event(again, 'escape'), 28048);
  assert.equal(again.find((t) => t.id === 'relay_sun').tick, 28325);
  for (const name of ['trace', 'lantern', 'relay']) {
    for (const [key, value] of Object.entries({
      idle: '0-',
      wait: '1-',
      land: '-2',
      first: '-1',
      choose: '-1',
      second: '-2',
      alone: '-0',
      clear: '--',
    }))
      assert.equal(code(name + '-' + key), value);
  }
  for (const name of ['trace', 'lantern']) {
    for (const [key, value] of Object.entries({
      cancel: '0-',
      here: '0-',
      new: '1-',
      land: '-2',
      cast: '-1',
    }))
      assert.equal(code(name + '-retry-' + key), value);
  }
});

test('Tabor wiki snippets match the guarded scriptless pack', (t) => {
  const { entity, view } = pair(t, 'lantern');
  const a = entity('relay'),
    rp = view('relay');
  assert.deepEqual(clip('Motion'), { animations: rp.animations, scripts: rp.scripts });
  for (const [name, entry] of Object.entries(clip('Warp'))) assert.deepEqual(a.component_groups[name], entry);
  assert.deepEqual(clip('Check'), { 'tabor:try': a.events['tabor:try'] });
  for (const key of ['ready', 'window', 'blue'])
    assert.deepEqual(a.description.properties['tabor:' + key], {
      type: 'bool',
      default: false,
      client_sync: true,
    });
  const filters = a.events['tabor:acquired'].sequence.slice(1).map((step) => step.filters);
  assert.deepEqual(
    filters.map((x) => [x.operator, x.value]),
    [
      ['>', 5],
      ['<=', 5],
    ],
  );
});

test('Tabor recomputes all 116 images and accounts for the complete log', () => {
  assert.equal(lines.length, 649);
  assert.equal(
    lines.length,
    result.content.sessions.reduce((n, g) => n + g.stored, 0),
  );
  assert.equal(data.length, 643);
  assert.equal(
    data.some((q) => q.type === 'error'),
    false,
  );
  assert.equal(
    lines.some((l) => l.includes('[error]') || (l.includes('[warning]') && !l.includes(tag))),
    false,
  );
  const keys = [];
  for (const [id, list] of Object.entries(result.sequences)) {
    let cursor = 0;
    for (const [tag, from, at, end] of list) {
      assert(from >= cursor && from <= at && at <= end);
      cursor = end;
      keys.push(result.capture.prefix[id] + '-' + tag);
    }
  }
  assert.equal(keys.length, 116);
  assert.deepEqual(keys.sort(), Object.keys(images).sort());
  assert.deepEqual(measure(), images);
});
