import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { files, generate } from '../trials/addon-runtime/quietmark.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8').replaceAll('\r', '');
const trial = 'trials/addon-runtime/';
const data = JSON.parse(read(trial + 'results/quietmark.json'));
const gallery = new URL('static/img/design/addon-runtime/quietmark/', root);
const rp = 'resource_packs/probe/', bp = 'behavior_packs/probe/';

test('the standalone Quietmark archive has just its own actors, art and script', () => {
  const dir = mkdtempSync(join(tmpdir(), 'quietmark-'));
  try {
    const path = join(dir, 'Quietmark.mcaddon');
    generate(path, true);
    assert.throws(() => generate(path, true), { code: 'EEXIST' });
    const outer = unzipSync(readFileSync(path));
    const value = (pack, key) => JSON.parse(Buffer.from(pack[key]).toString());
    const b = unzipSync(outer['Quietmark-BP.mcpack']), r = unzipSync(outer['Quietmark-RP.mcpack']);
    const manifest = value(b, 'manifest.json');
    assert.equal(manifest.dependencies[0].uuid, value(r, 'manifest.json').header.uuid);
    assert.deepEqual(manifest.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
    assert.equal(manifest.modules[1].entry, 'scripts/quietmark.js');
    assert.equal(Buffer.from(b[manifest.modules[1].entry]).toString().replaceAll('\r', ''), read(trial + 'quietmark.js'));
    assert.ok(![...Object.keys(b), ...Object.keys(r)].some(k => /lab|shutter|mcfunction/.test(k)));
    for (const k of Object.keys(b).filter(k => k.startsWith('entities/'))) {
      const id = value(b, k)['minecraft:entity'].description.identifier;
      assert.ok(id.startsWith('aw:quietmark_'));
      const visual = value(r, k.replace('entities/', 'entity/').replace('.json', '.entity.json'));
      assert.equal(visual['minecraft:client_entity'].description.identifier, id);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('both localized pages link the original PNG captures and share one example', () => {
  const images = readdirSync(gallery);
  assert.ok(images.length >= 2);
  for (const prefix of ['docs/', 'i18n/en/docusaurus-plugin-content-docs/current/']) {
    const text = read(prefix + 'content/entities.mdx');
    assert.ok(text.includes('<Quietmark />'));
    for (const file of images) {
      assert.ok(text.includes('/img/design/addon-runtime/quietmark/' + file), file);
      const bytes = readFileSync(new URL(file, gallery));
      assert.equal(bytes.readUInt32BE(16), 1120);
      assert.equal(bytes.toString('ascii', 1, 4), 'PNG');
    }
  }
});

const parse = (entries, key) => JSON.parse(entries[bp + 'entities/' + key + '.json']);
const component = (entries, key) => parse(entries, key)['minecraft:entity'].components;
const shot = (entries, key) => component(entries, key)['minecraft:projectile'];
const sample = read('src/examples/Quietmark.mdx').split('```');
const lab = files(), demo = files(true), v = files(false, 'boundary');

test('the demo omits native damage for both first-contact and pass-through projectiles', () => {
  for (const k of ['pass', 'ping']) {
    assert.deepEqual(component(demo, k), component(lab, k));
    assert.equal(component(demo, k)['minecraft:timer'].time.max, 3);
    assert.equal(parse(demo, k).format_version, '1.26.70');
    assert.ok(!shot(demo, k).on_hit.impact_damage);
  }
  assert.deepEqual(shot(demo, 'pass'), JSON.parse(sample[1].slice(4))['minecraft:projectile']);
  assert.equal(shot(demo, 'pass').multiple_targets, true);
  assert.equal(shot(demo, 'ping').multiple_targets, false);
  assert.deepEqual(shot(demo, 'ping').on_hit, { remove_on_hit: {} });
  const keys = Object.keys(demo).filter(k => k.startsWith(bp + 'entities/'));
  assert.equal(keys.length, 2);
  const js = read(trial + 'quietmark.js');
  assert.doesNotMatch(js, /applyDamage|createExplosion|runCommand|[.]setType|addTag|removeTag|teleport|setGameMode/);
  for (const name of ['pulse', 'skip']) {
    const asset = JSON.parse(demo[rp + 'particles/quietmark_' + name + '.particle.json']).particle_effect;
    assert.equal(asset.description.identifier, 'aw:quietmark_' + name);
    assert.ok(demo[rp + asset.description.basic_render_parameters.texture + '.png']);
  }
});

function fixture(js) {
  const hooks = {}, pending = [];
  const event = name => ({ subscribe(fn) { hooks[name] = fn; } });
  const system = { runTimeout(f, t) { pending.push([f, t]); }, afterEvents: { scriptEventReceive: event('cmd') } };
  const world = { afterEvents: { projectileHitBlock: event('block'), projectileHitEntity: event('entity') } };
  class Player {
    constructor(id = 'owner', shield = false) { this.id = id; this.shield = shield; }
    hasTag(tag) { return this.shield && tag === 'aw_quietmark'; }
  }
  const scope = { Player, system, world };
  runInNewContext(js.replace(/^import .*$/m, '').replace('export function', 'function'), scope);
  return { scope, hooks, Player, pending };
}

test('the shared example ignores foreign shots, bystanders and duplicates and expires misses', () => {
  const { scope, hooks, Player, pending } = fixture(sample[3].slice(2));
  const target = new Player('p', true);
  let bursts = 0, removes = 0;
  const shot = { id: 'a', isValid: true, remove() { removes++; } };
  const e = { projectile: shot, location: { x: 3 }, dimension: { id: 'lab' }, getEntityHit: () => ({ entity: target }) };
  hooks.block(e);
  scope.track(shot, (location, dimension) => {
    assert.equal(location.x, 3);
    assert.equal(dimension.id, 'lab');
    bursts++;
  });
  hooks.entity({ ...e, getEntityHit: () => ({ entity: {} }) });
  for (let i = 0; i < 21; i++) hooks.entity(e);
  assert.deepEqual([bursts, removes], [0, 0]);
  hooks.block(e);
  hooks.block(e);
  assert.deepEqual([bursts, removes], [1, 1]);
  shot.id = 'b';
  target.shield = false;
  scope.track(shot, () => bursts++);
  shot.isValid = false;
  hooks.entity(e);
  hooks.block(e);
  assert.deepEqual([bursts, removes], [2, 1]);
  shot.id = 'c';
  scope.track(shot, () => bursts++);
  assert.equal(pending.at(-1)[1], 62);
  pending.at(-1)[0]();
  hooks.entity(e);
  assert.equal(bursts, 2);
});

test('the packaged line emits one skip marker, then permits the floor and ignores an unrelated player', () => {
  const { hooks, Player, pending } = fixture(read(trial + 'quietmark.js'));
  const player = new Player('p', true), particles = [], titles = [], fired = [];
  const dimension = { id: 'lab', spawnEntity(name) {
    const shot = { name, id: String(fired.length), isValid: true, remove() { this.isValid = false; },
      getComponent() { return { shoot(v) { shot.v = v; } }; } };
    fired.push(shot);
    return shot;
  } };
  Object.assign(player, { dimension, getRotation: () => ({ y: 0 }), isValid: true, location: { x: 0, y: 64, z: 0 },
    spawnParticle: name => particles.push(name), onScreenDisplay: { setActionBar: s => titles.push(s) } });
  const launch = message => hooks.cmd({ id: 'aw:quietmark', sourceEntity: player, message });
  launch('line');
  launch('ground');
  assert.equal(fired.length, 1);
  assert.equal(fired[0].name, 'aw:quietmark_pass');
  assert.ok(fired[0].v.y < 0);
  const e = { dimension, location: player.location, projectile: fired[0], getEntityHit: () => ({ entity: player }) };
  hooks.entity({ ...e, getEntityHit: () => ({ entity: new Player('other') }) });
  assert.equal(titles.length, 0);
  for (let i = 0; i < 5; i++) hooks.entity(e);
  assert.equal(fired[0].isValid, true);
  hooks.block(e);
  hooks.block(e);
  assert.equal(fired[0].isValid, false);
  assert.equal(titles.length, 2);
  assert.match(titles[0], /Skip/);
  assert.match(titles[1], /Block/);
  assert.equal(particles.filter(s => s === 'aw:quietmark_skip').length, 32);
  assert.equal(particles.filter(s => s === 'aw:quietmark_pulse').length, 32);
  pending.find(a => a[1] === 20)[0]();
  player.shield = false;
  launch('test');
  assert.equal(fired[1].name, 'aw:quietmark_ping');
  hooks.entity({ ...e, projectile: fired[1] });
  assert.match(titles[2], /Player/);
  assert.equal(fired[1].isValid, false);
});

const primary = data.primary, boundary = data.boundary;
const rows = (world, kind) => world.filter(a => a[1] === kind);
const group = (world, id) => rows(world, 'group').find(l => l[2] === id);
const end = (world, id) => rows(world, 'end').find(l => l[2] === id);
const item = (world, id) => rows(world, 'shot').find(l => l[2] === id);

test('every measured shot has a matching recipe, one end row and at most one permitted pulse', () => {
  for (const [w, mode, count] of [[data.diagnostic, 'diagnostic', 22], [primary, 'lab', 120],
    [data.timer, 'timer', 38], [boundary, 'boundary', 77]]) {
    const entries = files(false, mode);
    assert.equal(rows(w, 'shot').length, count);
    assert.equal(rows(w, 'end').length, rows(w, 'group').length);
    assert.ok(!w.some(l => ['other', 'failed', 'guard'].includes(l[1])));
    for (const h of rows(w, 'health')) assert.equal(h[3], false);
    for (const g of rows(w, 'group')) {
      const list = rows(w, 'shot').filter(l => l[2] === g[2]);
      assert.equal(list.length, g[7]);
      assert.equal(g[12], 20);
      assert.equal(g[13], g[5] !== 'open');
      assert.ok(shot(entries, g[4]));
      const e = end(w, g[2]);
      for (const offset of [5, 6, 7])
        assert.equal(e[offset - 2], list.reduce((sum, l) => sum + l[offset].length, 0));
      assert.equal(e[6], list.filter(l => l[8] !== null).length);
      assert.ok(Math.abs(e[7] + e[9] - 20) < 0.00002);
      for (const l of list) {
        const permitted = l[5].filter(c => c[5]);
        assert.ok(permitted.length <= 1);
        assert.equal(permitted[0]?.[0] ?? null, l[8]);
        assert.ok(permitted.every(c => !c[4]));
        assert.ok(l[6].every(hit => hit[2] === 'projectile'));
        assert.ok(l[7].every(hit => hit[2] === 'projectile'));
      }
    }
  }
});

test('the diagnostic worlds preserve discarded fields, then isolate them from the clean controls', () => {
  assert.equal(data.diagnosticErrors.length, 3);
  assert.equal(data.timerErrors.length, 3);
  assert.ok(data.diagnosticErrors.every(e => e.includes('isolated_physics')));
  assert.ok(data.timerErrors.every(e => e.includes('minecraft:timer')));
  const noisy = files(false, 'diagnostic');
  for (const key of ['snow', 'arrow', 'burst']) {
    assert.equal(shot(noisy, key).isolated_physics, true);
    assert.equal(shot(lab, key).isolated_physics, false);
  }
  const t = files(false, 'timer');
  for (const suffix of ['on', 'off', 'auto']) {
    assert.deepEqual(component(t, 'v50' + suffix)['minecraft:timer'].time, { min: 3, max: 3 });
    assert.equal(component(v, 'v50' + suffix)['minecraft:timer'].time, 3);
  }
});

test('zero base damage, optional hit logic and a speed term produce different outcomes', () => {
  for (const id of [1, 3, 4, 12, 13]) assert.equal(end(primary, id)[3], 21);
  assert.deepEqual(end(primary, 1).slice(3, 8), [21, 4, 4, 0, 0.65708]);
  assert.deepEqual(item(primary, 3)[7].map(h => h.slice(0, 2)), [[10, 0.06], [20, 0.06], [30, 0.06]]);
  assert.deepEqual(end(primary, 3).slice(3, 8), [21, 3, 3, 0, 0.18]);
  assert.deepEqual(end(primary, 12).slice(3, 8), [21, 0, 0, 0, 0]);
  assert.deepEqual(end(primary, 35).slice(3, 8), [1, 0, 0, 0, 0]);
  assert.deepEqual(end(primary, 37).slice(3, 8), [34, 0, 0, 0, 0]);
  assert.ok(item(primary, 37)[5].every((c, i) => c[0] === i + 10 && c[2][0] === -0.1));
  assert.equal(item(primary, 39)[9], true);
  assert.equal(item(primary, 40)[9], false);
  assert.equal(end(primary, 59)[4], 21);
  assert.equal(end(primary, 59)[7], 0);
  assert.equal(end(primary, 60)[7], 0.18);
  assert.deepEqual(end(primary, 31).slice(3, 8), [5, 3, 3, 0, 1.0633]);
  assert.equal(item(primary, 77)[6].at(-1)[0], 17);
  assert.equal(item(primary, 77)[7].length, 1);
  assert.equal(end(primary, 77)[7], 0.2);
});

test('omitting multiple_targets changes behavior between formats 1.26.49 and 1.26.50', () => {
  for (const [i, k] of [120, 39, 40, 49, 50, 70].entries()) {
    const key = 'v' + k;
    const n = 3 * i + 1;
    assert.equal(group(boundary, n)[4], key + 'auto');
    assert.ok(!('multiple_targets' in shot(v, key + 'auto')));
    assert.equal(shot(v, key + 'off').multiple_targets, false);
    assert.equal(shot(v, key + 'on').multiple_targets, true);
    assert.deepEqual([n, n + 1, n + 2].map(j => end(boundary, j)[3]), [i < 4 ? 21 : 1, 1, 21]);
    for (const id of [n, n + 1, n + 2]) assert.equal(end(boundary, id)[7], 0);
  }
  assert.equal(shot(v, 'v39flag').on_hit.impact_damage.semi_random_diff_damage, false);
  assert.equal(shot(v, 'v39flag').on_hit.impact_damage.damage, 0);
  assert.ok(!('multiple_targets' in shot(v, 'v39flag')));
});

test('legacy false leaves damage even when the shot never pulses', () => {
  for (const id of [19, 21, 24, 26]) {
    const e = end(boundary, id);
    assert.equal(e[3], 21);
    assert.ok(e[5] > 1);
    assert.equal(e[6], 0);
    assert.ok(e[7] > 0);
  }
  for (const id of [20, 23, 25, 28, 29, 30, 31, 33]) {
    assert.deepEqual(end(boundary, id).slice(3, 8), [21, 0, 0, 0, 0]);
  }
  for (const id of [22, 27]) {
    assert.deepEqual(end(boundary, id).slice(3, 7), [1, 1, 1, 0]);
    assert.equal(item(boundary, id)[9], false);
  }
  const health = rows(boundary, 'health').find(r => r[2] === 24);
  assert.deepEqual(health[4][2], [16, 19.20999, 19.35813]);
  assert.deepEqual(health[5][2], [16, 19.35813]);
  assert.equal(end(boundary, 24)[7], 1.94847);
  assert.ok(item(boundary, 24)[7].reduce((sum, l) => sum + l[1], 0) > end(boundary, 24)[7]);
});

test('full observation shows both hurt callbacks at 0.1 and repeated contact before the floor pulse', () => {
  assert.deepEqual([54, 56, 58, 60].map(n => end(boundary, n)[3]), [29, 21, 12, 3]);
  assert.deepEqual(item(boundary, 58)[7].map(h => h.slice(0, 2)), [[7, 0.1], [17, 0.1]]);
  assert.equal(end(boundary, 58)[7], 0.2);
  assert.deepEqual(item(boundary, 44)[5].map(c => [c[0], c[1], c[4], c[5]]), [
    [3, 'player', true, false], [4, 'player', true, false], [5, 'player', true, false],
    [7, 'minecraft:cyan_concrete', false, true]
  ]);
  assert.deepEqual([44, 45, 46, 47, 48].map(id => item(boundary, id)[8]), [7, 3, null, 3, null]);
  for (let id = 34; id <= 53; id++) assert.equal(end(boundary, id)[7], 0);
  for (let id = 44; id <= 53; id++) assert.equal(item(boundary, id)[9], id === 48);
});

test('repeats preserve contacts and direct damage from the legacy key', () => {
  for (let first = 62; first <= 74; first += 4) {
    const four = [0, 1, 2, 3].map(i => end(boundary, first + i));
    assert.ok(four.every(l => l[3] === 21 && l[6] === 0));
    assert.ok(four.slice(0, 2).every(l => l[5] > 1 && l[7] > 0));
    assert.equal(four[2][7], 0.18);
    assert.equal(four[3][7], 0);
  }
});
