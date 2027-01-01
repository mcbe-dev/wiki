import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { actor, files, generate } from '../trials/addon-runtime/seat-choice.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8').replaceAll('\r', '');
const code = read('trials/addon-runtime/seat-choice.js');
const { events, reopened, screens } = JSON.parse(read('trials/addon-runtime/results/seat-choice.json'));
const at = tick => [...events, ...reopened].find(row => row[0] === tick);
const parts = id => actor(id)['minecraft:entity'].components;
const names = ['seat_aqua','seat_gold','seat_rose'];

test('body seats carry chairs, each chair seats one, article uses the runnable code', () => {
  assert.equal(read('src/examples/SeatChoice.mdx').split('\n').slice(1,-2).join('\n'), code.trimEnd());
  const body = parts('shuttle')['minecraft:rideable'];
  assert.deepEqual(body.family_types, ['aw_chair']);
  assert.equal(body.seat_count, 3);
  assert.deepEqual(body.seats.map(s => s.position), [[-1.6,0.375,0],[0,0.375,0],[1.6,0.375,0]]);
  for (const name of names) {
    const c = parts(name);
    assert.equal(actor(name)['minecraft:entity'].description.is_summonable, true);
    assert.deepEqual(c['minecraft:type_family'].family, body.family_types);
    assert.deepEqual(c['minecraft:rotation_locked_to_vehicle'], {});
    assert.equal(c['minecraft:rideable'].seat_count, 1);
    assert.deepEqual(c['minecraft:rideable'].seats, [{ position: [0,0.475,0] }]);
    assert.ok(c['minecraft:rideable'].family_types.includes('player'));
    assert.ok(c['minecraft:collision_box'].width < 1.6);
  }
  assert.doesNotMatch(code, /Interact|runInterval|teleport|runCommand/);
  assert.doesNotMatch(read('trials/addon-runtime/seat-choice-lab.js'), /\.cancel|addRider\((p|player)\)/);
});

function harness(reject = '') {
  const queue = [], actors = [], handlers = {};
  const event = key => ({ subscribe: f => { handlers[key] = f; } });
  const world = { afterEvents: { entitySpawn: event('spawn') }, beforeEvents: { entityRemove: event('remove') } };
  const system = { run: f => queue.push(f) };
  runInNewContext(code.slice(code.indexOf('\n')), { world, system, EntityInitializationCause: { Loaded: 1 }, console: { warn() {} } });
  const dimension = {
    spawnEntity(typeId, location) {
      const actor = {
        typeId, location, dimension, isValid: true, linked: [], ejected: 0,
        remove() { this.isValid = false; },
        getComponent(key) {
          assert.equal(key,'minecraft:rideable');
          return {
            getRiders: () => actor.linked.filter(e => e.isValid),
            addRider: r => {
              if (r.typeId === reject) return false;
              actor.linked.push(r);
              return true;
            },
            ejectRiders: () => actor.ejected++
          };
        }
      };
      actors.push(actor);
      return actor;
    }
  };
  function make(x, cause = 0) {
    const car = dimension.spawnEntity('aw:shuttle', { x });
    handlers.spawn({ entity: car, cause });
    return car;
  }
  function flush() { while (queue.length) queue.shift()(); }
  return { make, flush, actors, ...handlers };
}

test('deferred assembly and removal stay local to one vehicle even at identical coordinates', () => {
  const h = harness();
  const a = h.make(1), b = h.make(1), loaded = h.make(1,1);
  h.spawn({ entity: a, cause: 0 });
  h.flush();
  assert.deepEqual(a.linked.map(r => r.typeId), names.map(n => 'aw:' + n));
  assert.equal(b.linked.length, 3);
  assert.equal(loaded.linked.length, 0);
  h.remove({ removedEntity: a });
  a.remove();
  h.flush();
  assert.ok(a.linked.every(r => !r.isValid && r.ejected === 1));
  assert.ok(b.linked.every(r => r.isValid && r.ejected === 0));
});

test('assembly rolls back after a rejected second seat and skips a vanished vehicle', () => {
  const h = harness('aw:seat_gold');
  h.make(1);
  h.make(2).remove();
  h.flush();
  assert.deepEqual(h.actors.filter(a => a.typeId !== 'aw:shuttle').map(a => a.isValid), [false, false]);
});

test('recorded clicks distinguish a target on a bench, an occupied chair and all three free chairs', () => {
  assert.deepEqual(at(29177).slice(2), [0,2,[['bench',0.72]]]);
  assert.deepEqual(at(29231).slice(2,5), ['bench',0,[-1.1,64.45,0.5,-180]]);
  assert.equal(at(29333)[5][0][2][0][1][0], -1.1);
  assert.deepEqual(at(29397)[5][0][2].map(([n,[x]]) => [n,x]), [['player',-1.1],['seat_guest',0.5]]);
  assert.deepEqual(at(28292).slice(2), ['seat_aqua',0,['seat_guest']]);
  assert.equal(at(28321)[2], null);
  assert.equal(at(28427)[2], at(28506)[2]);
  for (const name of names) assert.ok(events.some(r => r[1] === 'after' && r[2] === name && r[3] === name));
});

test('recorded movement, removal and restart preserve unrelated riders', () => {
  const [,,chair,index,player,cars] = at(28873);
  assert.deepEqual([chair,index,player], ['seat_aqua',1,[2.9,64.45,3.886,-180]]);
  assert.deepEqual(cars[1][2][0], [chair,[2.9,64.375,3.886,-60],['player']]);
  assert.equal(at(28915)[5][0], null);
  assert.deepEqual(at(28915)[5][1], cars[1]);
  assert.equal(at(29786)[2], null);
  assert.deepEqual(at(30119).slice(2), reopened[0].slice(2));
  assert.equal(at(30511)[2].filter(n => names.includes(n)).length, 6);
  assert.equal(at(30694)[2].filter(n => names.includes(n)).length, 3);
  assert.equal(at(30666)[2], null);
});

test('shipped demo omits lab commands and control entities and links the resource pack', () => {
  const d = mkdtempSync(join(tmpdir(), 'seat-choice-'));
  try {
    const path = join(d, 'demo.mcaddon');
    generate(path, true);
    const packs = unzipSync(readFileSync(path));
    const [bp,rp] = ['BP','RP'].map(side => unzipSync(packs['SeatChoice-' + side + '.mcpack']));
    const manifest = o => JSON.parse(Buffer.from(o['manifest.json']));
    assert.equal(manifest(bp).dependencies[0].uuid, manifest(rp).header.uuid);
    assert.equal(manifest(bp).dependencies[1].version, '2.12.0');
    assert.equal(manifest(bp).modules[1].entry, 'scripts/seat-choice.js');
    assert.deepEqual(Object.keys(bp).filter(s => s.startsWith('entities/')).sort(),
      ['shuttle',...names].map(n => 'entities/' + n + '.json').sort());
    assert.equal(Object.keys(bp).filter(p => p.startsWith('scripts/')).length, 1);
    for (const name of ['shuttle',...names]) {
      assert.ok(rp['models/entity/' + name + '.geo.json']);
      assert.ok(rp['entity/' + name + '.entity.json']);
    }
    assert.ok(files(true)['behavior_packs/probe/entities/bench.json']);
  } finally { rmSync(d, { recursive: true, force: true }); }
});

test('both locales cite the same measured views', () => {
  const folder = new URL('static/img/design/addon-runtime/seat-choice/', root);
  assert.deepEqual(readdirSync(folder).sort(), screens.map(s => s + '.png').sort());
  for (const name of screens) {
    const png = readFileSync(new URL(name + '.png', folder));
    assert.equal(png.readUInt32BE(0), 0x89504e47);
    assert.ok(png.readUInt32BE(16) >= 600 && png.readUInt32BE(20) >= 220);
  }
  const links = ['docs', 'i18n/en/docusaurus-plugin-content-docs/current'].map(base => {
    const page = read(base + '/content/entities.mdx');
    assert.match(page, /<SeatChoice \/>/);
    return [...page.matchAll(/seat-choice\/([a-z-]+)\.png/g)].map(m => m[1]);
  });
  assert.deepEqual(links[0], links[1]);
  assert.ok(links[0].length >= 12 && links[0].every(n => screens.includes(n)));
});
