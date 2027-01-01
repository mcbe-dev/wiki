import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { actor, files, generate, shots } from '../trials/addon-runtime/passlight.mjs';

const root = new URL('../', import.meta.url);
const trial = 'trials/addon-runtime/';
const read = name => readFileSync(new URL(name, root), 'utf8');
const report = JSON.parse(read(trial + 'results/passlight.json'));
const levels = ['Peaceful', 'Easy', 'Normal', 'Hard'];
const projectile = k => actor(k)['minecraft:entity'].components['minecraft:projectile'];
const rows = (n, op, level = 'Normal') => report[level].filter(r => r[1] === n && r[3] === op);
const life = (n, level) => rows(n, 'end', level)[0].slice(6, 8);
const contacts = (n, level) => rows(n, 'hit', level).map(r => r[4]);
const player = (n, level) => rows(n, 'before', level).filter(row => row[4] === 'player');
const source = read('src/examples/Passlight.mdx');

test('41 defined shots per difficulty, each repeated with identical outcomes and relative ticks', () => {
  const list = read(trial + 'passlight-lab.js').split('export const cases = ')[1].split('];')[0];
  const cases = JSON.parse(list.replaceAll("'", '"') + ']');
  assert.equal(cases.length, 41);
  assert.deepEqual(report.ready.slice(1), ['ready', 41]);
  for (const level of levels) {
    const sweep = report[level];
    assert.equal(sweep.length, level === 'Peaceful' ? 965 : 910);
    assert.deepEqual(sweep.at(-1).slice(1), ['done', 1, 41]);
    assert.deepEqual(report[level + 'Replay'].map(r => r.slice(1)), sweep.map(r => r.slice(1)));
    assert.ok(sweep.every((r, i) => (!i || r[0] >= sweep[i - 1][0]) && !r.includes('failed')));
    for (const [i, spec] of cases.entries()) {
      const n = i + 1;
      const [kind, tag, action = 'cancel', speed = 0.7, layout = 'line', owner = 'gun'] = spec;
      assert.ok(Object.hasOwn(shots, kind));
      const begin = rows(n, 'begin', level)[0];
      assert.deepEqual(begin.slice(4), [kind, tag, action, speed, layout, owner]);
      const mode = layout === 'creative' ? 'Creative' : 'Survival';
      assert.deepEqual(rows(n, 'start', level)[0].slice(4, 8), [mode, ['on', 'drop'].includes(tag), 20, 40]);
      assert.equal(rows(n, 'fire', level).length, 1);
      assert.equal(rows(n, 'end', level).length, 1);
      assert.equal(rows(n, 'end', level)[0][5], ['on', 'add'].includes(tag));
      for (const r of sweep.filter(r => r[1] === n)) assert.equal(r[0] - begin[0], r[2]);
    }
  }
});

test('difficulty changes player damage and Peaceful hides the negative control', () => {
  for (const level of levels) {
    const amount = { Peaceful: 0, Easy: 1, Normal: 1, Hard: 1.5 }[level];
    for (const n of [1, 3, 4, 18, 19, 21, 35]) {
      assert.deepEqual(life(n, level), [20 - amount, amount ? 40 : 39]);
      assert.deepEqual(player(n, level).map(r => r[6]), amount ? [amount] : []);
    }
    for (const n of [38, 39, 40, 41]) {
      assert.deepEqual(player(n, level), []);
      assert.deepEqual(life(n, level), [20, 39]);
    }
    const before = report[level].filter(r => r[3] === 'before' && r[4] === 'player');
    assert.equal(before.length, amount ? 53 : 0);
    assert.equal(before.filter(r => r[11]).length, amount ? 44 : 0);
  }
});

test('canceling hurt leaves the rear hit, setting damage to zero consumes the shot', () => {
  for (const n of [2, 20]) {
    assert.deepEqual(life(n), [20, 39]);
    assert.deepEqual(contacts(n), ['player', 'player', 'mark']);
    assert.deepEqual(player(n).map(r => [r[2], ...r.slice(10)]), [[9, true, true, 1], [10, true, true, 1]]);
    assert.deepEqual(rows(n, 'hurt').map(r => r.slice(4, 7)), [['mark', 1, 'projectile']]);
  }
  for (const n of [5, 22]) {
    assert.deepEqual(life(n), [20, 40]);
    assert.deepEqual(contacts(n), ['player']);
    assert.deepEqual(player(n)[0].slice(10), [true, false, 0]);
    assert.deepEqual(rows(n, 'hurt').map(r => r.slice(4, 7)), [['player', 0, 'projectile']]);
  }
  for (const n of [9, 26]) assert.deepEqual(contacts(n), [...Array(5).fill('player'), 'mark']);
  for (const n of [10, 27]) assert.deepEqual(life(n), [20, 39]);
});

test('the tag is read after the in-flight switch, and selecting the projectile is distinct from selecting its owner', () => {
  for (const n of [17, 18, 34, 35]) {
    const switched = rows(n, 'switch')[0];
    assert.equal(switched[2] - rows(n, 'fire')[0][2], 2);
    assert.equal(player(n)[0][2] - switched[2], 4);
    assert.equal(player(n)[0][5], switched[5]);
    assert.deepEqual(life(n), switched[5] ? [20, 39] : [19, 40]);
  }
  assert.deepEqual(player(2)[0].slice(8, 10), ['shot', 'aw:passlight_bolt']);
  assert.deepEqual(player(20)[0].slice(8, 10), ['gun', 'aw:passlight_arrow']);
  assert.deepEqual(player(31)[0].slice(8, 10), ['shot', 'aw:passlight_arrow']);
  assert.deepEqual(player(3)[0].slice(9), ['aw:passlight_other', false, false, 1]);
  for (const n of [36, 37]) {
    const target = rows(n, 'before').find(r => r[4] === 'mark');
    assert.ok(target[5] && !target[10] && !target[11]);
    assert.deepEqual(life(n), [20, 39]);
  }
});

test('ignoring the player type, allowing multiple targets and retaining a wall are separate decisions', () => {
  for (const n of [15, 16, 32, 33]) {
    assert.deepEqual(contacts(n), ['mark']);
    assert.deepEqual(life(n), [20, 39]);
  }
  for (const n of [6, 7, 8, 23, 24, 25]) {
    assert.equal(player(n)[0][11], true);
    assert.deepEqual(life(n), [20, 40]);
  }
  for (const n of [11, 12, 13, 28, 29, 30]) {
    assert.equal(rows(n, 'block')[0][4], 'minecraft:stone');
    assert.deepEqual(life(n), [20, n === 12 || n === 29 ? 39 : 40]);
  }
  assert.equal(projectile('single').multiple_targets, undefined);
  assert.equal(projectile('strict').on_hit.impact_damage.destroy_on_hit_requires_damage, false);
  assert.deepEqual(projectile('remove').on_hit.remove_on_hit, {});
  assert.deepEqual(projectile('ignore').ignored_entities, ['minecraft:player']);
  assert.equal(projectile('raw').on_hit.stick_in_ground, undefined);
});

test('published JSON and tag predicate agree with the measured pack', () => {
  const json = source.split('```json')[1].split('```')[0];
  assert.deepEqual(JSON.parse(json), { 'minecraft:projectile': projectile('bolt') });
  const js = source.split(/```js\r?\n/)[1].split('```')[0];
  const predicate = read(trial + 'passlight-filter.js').trim().split(/\r?\n/).slice(1).join('\n');
  assert.ok(js.replaceAll('\r', '').includes(predicate));
  let callback;
  const subscribe = fn => { callback = fn; };
  runInNewContext(js.replace(/import .*?;/, '').replace('export function', 'function'),
    { world: { beforeEvents: { entityHurt: { subscribe } } } });
  for (const [cause, typeId, actor, tagged, result] of [
    ['projectile', 'aw:passlight_bolt', 'minecraft:player', true, true],
    ['projectile', 'aw:passlight_bolt', 'minecraft:player', false, false],
    ['projectile', 'aw:passlight_bolt', 'aw:passlight_mark', true, false],
    ['projectile', 'aw:passlight_other', 'minecraft:player', true, false],
    ['projectile', undefined, 'minecraft:player', true, false],
    ['entityAttack', 'aw:passlight_bolt', 'minecraft:player', true, false]
  ]) {
    const event = { cancel: false, hurtEntity: { typeId: actor, hasTag: t => tagged && t === 'aw_passlight' },
      damageSource: { cause, damagingProjectile: typeId ? { typeId } : undefined } };
    callback(event);
    assert.equal(event.cancel, result);
  }
});

test('the sample includes only its three temporary entities and requires an explicit command', () => {
  const pack = files(false);
  const bp = 'behavior_packs/probe/';
  assert.deepEqual(Object.keys(pack).filter(p => p.startsWith(bp + 'entities/')).sort(),
    ['bolt', 'gun', 'mark'].map(k => bp + 'entities/passlight_' + k + '.json'));
  for (const k of ['bolt', 'gun', 'mark']) {
    const e = JSON.parse(pack[bp + 'entities/passlight_' + k + '.json'])['minecraft:entity'];
    assert.deepEqual(e.components['minecraft:transient'], {});
    assert.equal(e.description.identifier, 'aw:passlight_' + k);
    assert.equal(e.description.runtime_identifier, undefined);
  }
  assert.deepEqual(projectile('bolt').on_hit.impact_damage.damage, { min: 1, max: 1 });
  const script = pack[bp + 'scripts/passlight.js'].toString();
  assert.match(script, /aw:passlight/);
  assert.match(script, /Difficulty.Normal/);
  assert.match(script, /GameMode.Survival/);
  assert.match(script, /world.getAllPlayers\(\).length !== 1/);
  assert.match(script, /player.hasTag\('aw_passlight'\)/);
  assert.match(script, /row.mode === 'cancel'/);
  assert.doesNotMatch(script, /runCommand|addTag|removeTag|setType|applyDamage|setGameMode|gameRules/);
  assert.equal(Object.keys(pack).length, 18);
});

test('the generated nested archives link BP and RP, keep the script dependency stable and refuse to overwrite', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'passlight-'));
  try {
    const out = join(tmp, 'Passlight.mcaddon');
    generate(out, true);
    assert.throws(() => generate(out, true), { code: 'EEXIST' });
    const packs = unzipSync(readFileSync(out));
    const [bp, rp] = ['BP', 'RP'].map(side => unzipSync(packs['Passlight-' + side + '.mcpack']));
    const header = a => JSON.parse(Buffer.from(a['manifest.json']).toString());
    assert.equal(header(bp).dependencies[0].uuid, header(rp).header.uuid);
    assert.deepEqual(header(bp).dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
    assert.equal(Object.keys(bp).length + Object.keys(rp).length, 16);
  } finally { rmSync(tmp, { recursive: true, force: true }); }
});

test('the named pictures are raw PNGs of the matching lab row or one of the two sample modes', () => {
  const path = new URL('static/img/design/addon-runtime/passlight/', root);
  assert.deepEqual(readdirSync(path).sort(), Object.keys(report.captures).sort());
  for (const [file, cap] of Object.entries(report.captures)) {
    const bytes = readFileSync(new URL(file, path));
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(bytes.readUInt32BE(16), 1140);
    if (typeof cap === 'string') assert.ok(['cancel', 'zero'].includes(cap));
    else assert.deepEqual(cap.end.slice(1), rows(cap.case, 'end')[0].slice(1));
  }
});
