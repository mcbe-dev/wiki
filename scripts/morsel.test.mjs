import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { files, generate, food } from '../trials/addon-runtime/morsel.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8').replaceAll('\r', '');
const trial = 'trials/addon-runtime/';
const data = JSON.parse(read(trial + 'results/morsel.json'));
const gallery = new URL('static/img/design/addon-runtime/morsel/', root);
const rp = 'resource_packs/probe/', bp = 'behavior_packs/probe/';

test('the standalone Morsel archive has just its own actors, art and script', () => {
  const dir = mkdtempSync(join(tmpdir(), 'morsel-'));
  try {
    const path = join(dir, 'Morsel.mcaddon');
    generate(path, true);
    assert.throws(() => generate(path, true), { code: 'EEXIST' });
    const outer = unzipSync(readFileSync(path));
    const value = (pack, key) => JSON.parse(Buffer.from(pack[key]).toString());
    const b = unzipSync(outer['Morsel-BP.mcpack']), r = unzipSync(outer['Morsel-RP.mcpack']);
    const manifest = value(b, 'manifest.json');
    assert.equal(manifest.dependencies[0].uuid, value(r, 'manifest.json').header.uuid);
    assert.deepEqual(manifest.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
    assert.equal(manifest.modules[1].entry, 'scripts/morsel.js');
    assert.equal(Buffer.from(b[manifest.modules[1].entry]).toString().replaceAll('\r', ''), read(trial + 'morsel.js'));
    assert.ok(![...Object.keys(b), ...Object.keys(r)].some(k => /lab|shutter|mcfunction/.test(k)));
    for (const k of Object.keys(b).filter(k => k.startsWith('entities/'))) {
      const id = value(b, k)['minecraft:entity'].description.identifier;
      assert.ok(id.startsWith('aw:morsel_'));
      const visual = value(r, k.replace('entities/', 'entity/').replace('.json', '.entity.json'));
      assert.equal(visual['minecraft:client_entity'].description.identifier, id);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('both localized pages link the original PNG captures and share one example', () => {
  const images = readdirSync(gallery);
  assert.ok(images.length >= 2);
  for (const prefix of ['docs/', 'i18n/en/docusaurus-plugin-content-docs/current/']) {
    const text = read(prefix + 'content/items.mdx');
    assert.ok(text.includes('<Morsel />'));
    for (const file of images) {
      assert.ok(text.includes('/img/design/addon-runtime/morsel/' + file), file);
      const bytes = readFileSync(new URL(file, gallery));
      assert.equal(bytes.readUInt32BE(16), 1120);
      assert.equal(bytes.toString('ascii', 1, 4), 'PNG');
    }
  }
});

test('the CLI accepts the world example and excludes diagnostics from the demo', () => {
  const dir = mkdtempSync(join(tmpdir(), 'morsel-cli-'));
  try {
    const run = (out, mode) => execFileSync(process.execPath,
      [fileURLToPath(new URL(trial + 'morsel.mjs', root)), join(dir, out), mode], { stdio: 'pipe' });
    run('Pad', 'example');
    assert.ok(readFileSync(join(dir, 'Pad', bp, 'scripts/morsel-pad.js'), 'utf8').includes('onConsume'));
    run('Example.mcaddon', 'demo');
    const packs = unzipSync(readFileSync(join(dir, 'Example.mcaddon')));
    const items = Object.keys(unzipSync(packs['Morsel-BP.mcpack'])).filter(k => k.startsWith('items/'));
    assert.deepEqual(items, ['items/apple.json']);
    assert.throws(() => run('Typo', 'typo'));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

const groups = [];
for (const row of data.primary) {
  if (row[1] === 'begin') groups.push({ id: row[2], name: row[3], begin: row, events: [], changes: [], later: [] });
  const g = groups.at(-1);
  if (row[1] === 'evt') g.events.push(row);
  if (row[1] === 'mark' || row[1] === 'skip') g.changes.push(row);
  if (row[1] === 'later') g.later.push(row);
  if (row[1] === 'done') g.done = row;
}
const valid = groups.filter(g => !data.excludedPrimary.includes(g.id));
const by = kind => valid.filter(g => g.name === kind);
const events = (g, name) => g.events.filter(e => e[3] === name);
const apple = 'aw:morsel_apple';

test('a short early observation is kept outside the outcome counts', () => {
  assert.equal(groups.length, 28);
  assert.deepEqual(data.excludedPrimary, [2]);
  const g = groups[1];
  assert.equal(g.name, 'release');
  assert.equal(events(g, 'start').length, 1);
  assert.equal(events(g, 'stop').length, 0);
  assert.ok(g.done[0] - events(g, 'start')[0][0] < 32);
  assert.equal(valid.length, 27);
  for (const g of groups) {
    assert.equal(g.id, g.done[2]);
    assert.equal(g.name, g.done[3]);
    const counts = {};
    for (const e of g.events) counts[e[3]] = (counts[e[3]] ?? 0) + 1;
    assert.deepEqual(counts, g.done[4]);
  }
});

test('all three completion paths fire on the same food without multiplying effects', () => {
  let count = 0, total = 0;
  for (const g of valid) {
    const consume = events(g, 'consume'), complete = events(g, 'complete');
    count += consume.length;
    total += complete.length;
    if (['vanilla', 'plain'].includes(g.name)) {
      assert.equal(consume.length, 0);
      assert.equal(complete.length, 1);
      assert.equal(events(g, 'customComplete').length, 0);
      continue;
    }
    assert.equal(complete.length, consume.length);
    assert.equal(events(g, 'customComplete').length, consume.length);
    for (const [i, c] of consume.entries()) {
      const cc = events(g, 'customComplete')[i], w = complete[i];
      assert.equal(c[0], cc[0]);
      assert.equal(c[0], w[0]);
      assert.deepEqual(c[4], w[4]);
      assert.deepEqual(c[4], cc[4]);
      assert.equal(w[5], 0);
      assert.equal(c[4][0], g.begin[5][0][1]);
      for (const kind of ['consume', 'complete']) {
        const later = g.later.find(l => l[3] === kind && l[0] === c[0] + 1);
        assert.deepEqual(later[4], c[4]);
      }
    }
  }
  assert.equal(count, 20);
  assert.equal(total, 23);
});

test('interrupting, canceling and switching slots during use have different stop and release counts', () => {
  for (const [name, n, start, release, stop] of [['release', 3, 1, 1, 1], ['swap', 2, 1, 0, 1], ['cancel', 3, 0, 0, 0]]) {
    assert.equal(by(name).length, n);
    for (const g of by(name)) {
      assert.equal(events(g, 'start').length, start);
      assert.equal(events(g, 'release').length, release);
      assert.equal(events(g, 'stop').length, stop);
      if (stop) assert.ok(events(g, 'stop')[0][5] > 0);
      if (name === 'cancel') assert.ok(events(g, 'canceled').length >= 1);
      if (name === 'swap') assert.equal(g.done[5], 1);
      assert.equal(events(g, 'consume').length, 0);
      assert.equal(events(g, 'complete').length, 0);
      assert.equal(g.changes.length, 0);
      assert.deepEqual(g.done[6], g.begin[5]);
      assert.equal(g.done[8], 'minecraft:smooth_stone');
    }
  }
});

test('saved stack counts survive decrement, last item, held use and replacement', () => {
  assert.equal(by('last').length, 3);
  for (const g of by('last')) {
    assert.deepEqual(events(g, 'consume')[0][4], [apple, 1]);
    assert.deepEqual(events(g, 'consume')[0][7], []);
  }
  assert.deepEqual(by('stack').map(g => events(g, 'consume').length), [2, 1]);
  for (const g of [...by('stack'), ...by('held')]) {
    for (const [i, e] of events(g, 'consume').entries()) {
      const start = g.begin[5][0][2] - i;
      assert.deepEqual(e[4], [apple, start]);
      assert.deepEqual(e[7], start === 1 ? [] : [[0, apple, start - 1]]);
    }
  }
  for (const g of by('held')) assert.equal(events(g, 'consume').length, 2);
  for (const g of by('bowl')) {
    assert.deepEqual(events(g, 'consume')[0][4], ['aw:morsel_bowl', 1]);
    assert.deepEqual(events(g, 'consume')[0][7], [[0, 'minecraft:bowl', 1]]);
  }
  assert.deepEqual(events(by('bowls')[0], 'consume')[0][7], [[0, 'aw:morsel_bowl', 1], [1, 'minecraft:bowl', 1]]);
  for (const g of by('creative')) {
    assert.deepEqual(g.done[6], [[0, apple, 1]]);
    assert.ok(events(g, 'consume').length > 0);
  }
});

test('full and hungry survival players both completed the limited food on this build', () => {
  assert.equal(food('limited')['minecraft:item'].components['minecraft:food'].can_always_eat, false);
  for (const [kind, initial, after] of [['full', 20, 20], ['hungry', 12, 14], ['vanilla', 12, 16]]) {
    for (const g of by(kind)) {
      assert.equal(g.begin[6], initial);
      assert.equal(g.done[7], after);
      assert.equal(events(g, 'complete').length, 1);
      assert.deepEqual(g.done[6], []);
    }
  }
});

test('only the prepared negative-coordinate block changes, once per eligible group', () => {
  const target = valid.filter(g => ['last', 'held', 'stack', 'plain', 'creative'].includes(g.name));
  assert.equal(target.length, 11);
  for (const g of target) {
    const [first, ...more] = g.changes;
    assert.equal(first[1], 'mark');
    assert.equal(first[3], g.name === 'plain' ? 'global' : 'component');
    assert.deepEqual(first[4].map(Math.floor), [-2, 64, -2]);
    assert.equal(first[5], 1);
    assert.equal(g.begin[7], 'minecraft:smooth_stone');
    assert.equal(g.done[8], 'minecraft:diamond_block');
    assert.equal(g.changes.length, events(g, 'complete').length);
    assert.ok(more.every(r => r[1] === 'skip'));
  }
  assert.ok(valid.filter(g => !target.includes(g)).every(g => g.changes.length === 0));
});

test('legacy definitions fail registration, and the two old members fail separately in a current item', () => {
  assert.deepEqual(data.diagnostics.A1, []);
  assert.equal(data.diagnostics.B1.length, 2);
  for (const id of ['baseline', 'legacy']) {
    assert.equal(food(id).format_version, '1.16.100');
    assert.ok(data.diagnostics.B1.some(d => d.Name.includes('aw:morsel_' + id) && d.Name.includes('1.20.0')));
  }
  assert.deepEqual(data.legacy.filter(l => l[1] === 'failed').map(l => l[2]), ['base', 'old']);
  const control = data.legacy.find(l => l[1] === 'done');
  assert.equal(control[4].consume, 1);
  assert.equal(control[8], 'minecraft:diamond_block');
  const warnings = data.diagnostics.C1;
  assert.ok(warnings.some(d => d.Count === 2 && d.Name.includes('food -> on_consume:')));
  assert.ok(warnings.some(d => d.Count === 1 && d.Name.includes(' -> events:')));
  const rows = data.migrate.filter(l => l[1] === 'done');
  assert.deepEqual(rows.map(r => r[3]), ['key', 'event', 'port', 'plain', 'plain']);
  for (const r of rows.slice(0, 3)) {
    assert.deepEqual(r[4], { beforeUse: 1, use: 1 });
    assert.equal(r[9], false);
    const item = food(r[3])['minecraft:item'];
    assert.equal('events' in item, r[3] !== 'key');
    assert.equal('on_consume' in item.components['minecraft:food'], r[3] !== 'event');
  }
  assert.equal(rows[3][4].complete, 1);
  assert.equal(rows[3][9], false);
  assert.deepEqual(rows[4][4], {});
  assert.equal(rows[4][9], true);
});

function register(src, Player) {
  const handlers = {};
  const itemComponentRegistry = { registerCustomComponent(key, f) { handlers[key] = f; } };
  const system = { beforeEvents: { startup: { subscribe(f) { f({ itemComponentRegistry }); } } } };
  runInNewContext(src.replace(/^import .*$/gm, ''), { Player, system });
  assert.deepEqual(Object.keys(handlers), ['aw:morsel_finish']);
  const obj = handlers['aw:morsel_finish'];
  assert.deepEqual(Object.keys(obj), ['onConsume']);
  return obj.onConsume;
}

test('the wiki uses the shipped apple JSON and a guarded command at the trial pad', () => {
  const mdx = read('src/examples/Morsel.mdx');
  const [json, js] = mdx.split('\x60\x60\x60').filter(s => /^(json|js)\n/.test(s)).map(s => s.slice(s.indexOf('\n') + 1));
  assert.deepEqual(JSON.parse(json), food('apple'));
  const example = files(false, 'example');
  assert.equal(example[bp + 'scripts/morsel-pad.js'].toString().trim(), js.trim());
  assert.deepEqual(JSON.parse(example[bp + 'items/apple.json']), JSON.parse(json));
  const changes = [];
  class Player {
    location = { x: -1.3, y: 64, z: -1.7 };
    dimension = { id: 'minecraft:overworld', getBlock: () => ({ typeId: 'minecraft:smooth_stone' }) };
    runCommand(cmd) { changes.push(cmd); }
  }
  const handle = register(js, Player);
  const invoke = (source, typeId = apple) => handle({ source, itemStack: { typeId } });
  invoke({});
  invoke(new Player(), 'minecraft:apple');
  const offset = new Player();
  offset.location.x = -0.99;
  invoke(offset);
  const nether = new Player();
  nether.dimension.id = 'minecraft:nether';
  invoke(nether);
  const changed = new Player();
  changed.dimension.getBlock = () => ({ typeId: 'minecraft:diamond_block' });
  invoke(changed);
  assert.deepEqual(changes, []);
  invoke(new Player());
  assert.deepEqual(changes, ['setblock ~ ~-1 ~ diamond_block']);
  assert.ok(read(trial + 'morsel-lab.js').includes(changes[0]));
});

test('demo excludes error controls, terrain changes and global events, with one shape per completion', () => {
  const demo = files(true), lab = files(false);
  assert.deepEqual(Object.keys(demo).filter(k => k.startsWith(bp + 'items/')), [bp + 'items/apple.json']);
  assert.deepEqual(demo[bp + 'items/apple.json'], lab[bp + 'items/apple.json']);
  assert.throws(() => files(true, 'legacy'));
  assert.throws(() => files(true, 'migrate'));
  const atlas = JSON.parse(demo[rp + 'textures/item_texture.json']);
  const tex = demo[rp + atlas.texture_data.aw_morsel.textures + '.png'];
  assert.equal(tex.readUInt32BE(16), 16);
  assert.equal(tex.readUInt32BE(20), 16);
  const art = JSON.parse(demo[rp + 'particles/morsel_sparkle.particle.json']);
  assert.equal(art.particle_effect.description.identifier, 'aw:morsel_sparkle');
  assert.ok(demo[rp + art.particle_effect.description.basic_render_parameters.texture + '.png']);
  const script = read(trial + 'morsel.js');
  assert.doesNotMatch(script, /runCommand|setType|afterEvents|world\.|getBlock|setPermutation|clearAll|teleport/);
  const points = [], messages = [];
  class Player {
    onScreenDisplay = { setActionBar: msg => messages.push(msg) };
    getHeadLocation() { return { x: 0, y: 0, z: 0 }; }
    getViewDirection() { return { x: 0, y: 0, z: 1 }; }
    spawnParticle(id, p) { assert.equal(id, 'aw:morsel_sparkle'); points.push(p); }
  }
  const call = register(script, Player);
  const source = new Player();
  call({ source, itemStack: { typeId: 'minecraft:apple' } });
  call({ source: {}, itemStack: { typeId: apple } });
  assert.equal(points.length, 0);
  for (const v of [{ x: 0, y: 0, z: 1 }, { x: 0, y: 1, z: 0 }, { x: 0, y: -1, z: 0 }]) {
    source.getViewDirection = () => v;
    call({ source, itemStack: { typeId: apple } });
    assert.equal(points.length, 24);
    assert.ok(points.every(p => Object.values(p).every(Number.isFinite)));
    assert.equal(new Set(points.map(p => JSON.stringify(p))).size, 24);
    points.length = 0;
  }
  assert.equal(messages.length, 3);
});
