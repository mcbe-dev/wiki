import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';
import { colors, clearLanding, Guides, limits } from '../trials/addon-runtime/trailbell/guide.js';

const dir = fileURLToPath(new URL('../trials/addon-runtime/trailbell/', import.meta.url));
const read = path => readFileSync(join(dir, path), 'utf8');
const report = JSON.parse(read('../results/trailbell.json'));
const point = (x, z = 8.5) => ({ x, y: -60, z });
function fixture() {
  const notices = [];
  const dimension = {
    id: 'overworld',
    getBlock: p => ({ isAir: p.y >= -60, isLiquid: false }),
    spawnEntity(typeId, location) {
      return {
        typeId, location, isValid: true, dimension,
        remove() { this.isValid = false; },
        triggerEvent(name) { this.last = name; },
      };
    },
  };
  const owner = { dimension, isValid: true, id: 'one' };
  const guides = new Guides();
  const update = tick => guides.update(tick, (player, state) => notices.push([player.id, state]));
  const send = (x, tick = 0, color = 'amber') => guides.point(owner, color, point(x), tick);
  return { dimension, owner, guides, send, update, notices };
}

test('check the floor, feet and head before replacing a valid flag', () => {
  const { guides, send, owner, dimension } = fixture();
  assert.equal(send(3.5), 'placed');
  assert.equal(send(14.5), 'go');
  const job = guides.find(dimension, 'amber');
  const previous = job.pin;
  assert.equal(send(23.51), 'far');
  for (const p of [{ x: NaN, y: -60, z: 2 }, { ...point(4), z: Infinity }, { ...point(4), y: -59.9 }]) {
    assert.equal(clearLanding(dimension, p), false);
  }
  const good = dimension.getBlock;
  for (const [y, state] of [[-61, { isAir: true }], [-61, { isLiquid: true }], [-60, {}], [-59, {}], [-59, undefined]]) {
    dimension.getBlock = p => p.y === y ? state : good(p);
    assert.equal(send(4), 'blocked');
  }
  dimension.getBlock = () => { throw Error('unloaded'); };
  assert.equal(send(7), 'blocked');
  assert.equal(job.pin, previous);
  assert.equal(previous.isValid, true);
  dimension.getBlock = good;
  assert.equal(guides.point(owner, 'amber', point(23.5), 72), 'changed');
  assert.equal(previous.isValid, false);
  assert.deepEqual(job.guide.location, point(3.5));
  assert.deepEqual(job.goal, point(23.5));
});

test('reservations are keyed by dimension and color, with an owner guard', () => {
  const { guides, owner, dimension, send } = fixture();
  const peer = { ...owner, id: 'two' };
  const away = { ...peer, dimension: { ...dimension, id: 'nether' } };
  assert.equal(send(3.5), 'placed');
  assert.equal(guides.point(peer, 'amber', point(12), 1), 'busy');
  assert.equal(guides.cancel(peer, 'amber', 2), 'busy');
  assert.equal(guides.point(peer, 'tide', point(12), 3), 'placed');
  assert.equal(guides.point(away, 'amber', point(12), 4), 'placed');
  assert.equal(guides.point(away, 'other', point(12), 5), 'none');
  assert.equal(send(12), 'go');
  assert.equal(guides.point(peer, 'tide', point(3.5), 6), 'go');
  const first = guides.find(dimension, 'amber');
  assert.equal(first.pin.typeId, 'trailbell:amber_pin');
  assert.equal(guides.find(dimension, 'tide').pin.typeId, 'trailbell:tide_pin');
  guides.leave(peer.id);
  assert.equal(guides.entries.size, 1);
  assert.ok(first.pin.isValid && first.guide.isValid);
});

test('cancel once to hold, point again to walk, then dismiss or expire', () => {
  const { guides, owner, dimension, send, update, notices } = fixture();
  send(3.5);
  const { guide } = guides.find(dimension, 'amber');
  send(12);
  const { pin } = guides.find(dimension, 'amber');
  assert.equal(guides.cancel(owner, 'amber', 42), 'cancelled');
  assert.equal(pin.isValid, false);
  assert.equal(guide.last, 'trailbell:hold');
  assert.equal(send(9, 102), 'go');
  assert.equal(guide.last, 'trailbell:walk');
  guide.location = point(8.25);
  update(153);
  assert.deepEqual(notices, [['one', 'arrived']]);
  assert.equal(send(8.5, 164), 'arrived');
  assert.equal(guides.cancel(owner, 'amber', 165), 'packed');
  assert.equal(guide.isValid, false);
  assert.equal(guides.cancel(owner, 'amber', 166), 'none');
  send(8, 200);
  update(200 + limits.idle - 1);
  assert.equal(guides.entries.size, 1);
  update(200 + limits.idle);
  assert.equal(guides.entries.size, 0);
});

test('losing a flag, obstructing the goal or running out of time releases the job', () => {
  for (const reason of ['lost', 'blocked', 'quiet', 'timeout', 'invalid', 'away']) {
    const { dimension, owner, guides, send, update, notices } = fixture();
    send(3.5);
    send(14.5, 10);
    const job = guides.find(dimension, 'amber');
    const { pin, guide } = job;
    if (reason === 'lost') pin.remove();
    if (reason === 'blocked') dimension.getBlock = () => undefined;
    if (reason === 'invalid') guide.remove();
    if (reason === 'away') owner.dimension = { id: 'nether' };
    if (reason === 'timeout') {
      for (let t = 100; t <= 400; t += 100) {
        guide.location = point(3.5 + t / 100);
        update(10 + t);
      }
    }
    if (reason === 'quiet') {
      guide.location = point(3.65);
      update(10 + limits.quiet - 1);
    }
    assert.equal(notices.length, 0);
    update(10 + (limits[reason] ?? 2));
    if (['invalid', 'away'].includes(reason)) assert.equal(guides.entries.size, 0);
    else assert.deepEqual(notices, [['one', ['quiet', 'timeout'].includes(reason) ? 'stalled' : reason]]);
    assert.equal(pin.isValid, false);
  }
});

test('only a fresh top-face interaction points the selected bell, with deferred cancellation on sneak', () => {
  const { guides, owner, dimension } = fixture();
  const tasks = [];
  let use, leave;
  const system = { run: fn => tasks.push(fn), runInterval() {}, currentTick: 42 };
  const world = {
    beforeEvents: { playerInteractWithBlock: { subscribe: fn => { use = fn; } } },
    afterEvents: { playerLeave: { subscribe: fn => { leave = fn; } } },
  };
  const notices = [];
  owner.onScreenDisplay = { setActionBar: msg => notices.push(msg.translate) };
  Function('Direction', 'system', 'world', 'guides', 'colors', read('main.js').replace(/^import .*$/gm, ''))(
    { Up: 'Up' }, system, world, guides, colors);
  const click = (x, face = 'Up', first = true, item = 'trailbell:tide') => {
    const event = { itemStack: { typeId: item }, player: owner, block: { x, y: -61, z: 8, dimension },
      blockFace: face, isFirstEvent: first };
    use(event);
    if (tasks.length) tasks.shift()();
    return event.cancel;
  };
  assert.equal(click(3, 'Up', true, 'minecraft:stick'), undefined);
  assert.equal(click(3, 'Up', false), true);
  assert.equal(notices.length, 0);
  click(3, 'West');
  click(3);
  const job = guides.find(dimension, 'tide');
  assert.deepEqual(job.guide.location, point(3.5));
  click(14);
  assert.deepEqual(job.goal, point(14.5));
  owner.isSneaking = true;
  click(4, 'West');
  assert.equal(job.pin, undefined);
  assert.deepEqual(notices, ['trailbell.top', 'trailbell.placed', 'trailbell.go', 'trailbell.cancelled']);
  leave({ playerId: owner.id });
  assert.equal(job.guide.isValid, false);
});

test('the two-pack Survival build uses stable APIs, matches the shared goal and excludes diagnostics', () => {
  const tmp = mkdtempSync(join(tmpdir(), 'trailbell-'));
  const demo = join(tmp, 'demo');
  const lab = join(tmp, 'lab');
  try {
    for (const mode of ['demo', 'lab', 'survey']) {
      const out = join(tmp, mode);
      execFileSync(process.execPath, [join(dir, 'build.mjs'), out, mode]);
      if (mode !== 'demo') assert.equal(existsSync(join(out, 'Trailbell.mcaddon')), false);
    }
    const bytes = readFileSync(join(demo, 'Trailbell.mcaddon'));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), report.sha256);
    const packs = unzipSync(bytes);
    assert.deepEqual(Object.keys(packs).sort(), ['TrailbellBP.mcpack', 'TrailbellRP.mcpack']);
    const bp = unzipSync(packs['TrailbellBP.mcpack']);
    const rp = unzipSync(packs['TrailbellRP.mcpack']);
    const json = (p, file) => JSON.parse(Buffer.from(p[file]));
    const manifest = json(bp, 'manifest.json');
    assert.deepEqual(manifest.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
    assert.equal(manifest.dependencies[0].uuid, json(rp, 'manifest.json').header.uuid);
    for (const [side, label, pack] of [['behavior_packs', 'BP', bp], ['resource_packs', 'RP', rp]]) {
      for (const [file, contents] of Object.entries(pack)) {
        assert.doesNotMatch(file, /lab|survey|probe|brake/i);
        const data = Buffer.from(contents);
        assert.deepEqual(data, readFileSync(join(demo, side, 'Trailbell' + label, file)));
        if (file.endsWith('.js') || file.endsWith('.json')) {
          assert.doesNotMatch(data.toString(), /teleport|impulse|knockback|runCommand|abort_navigation_on_stop|melee_attack|scriptEventReceive/i);
        }
        if (!['manifest.json', 'scripts/main.js'].includes(file)) {
          assert.deepEqual(data, readFileSync(join(lab, side, 'TrailbellLab' + label, file)));
        }
      }
    }
    const example = read('../../../src/examples/Trailbell.mdx');
    const snippet = JSON.parse(example.match(/```json\s+([\s\S]*?)```/)[1]);
    for (const color of colors) {
      const guide = json(bp, 'entities/' + color + '_guide.json')['minecraft:entity'];
      const pin = json(bp, 'entities/' + color + '_pin.json')['minecraft:entity'];
      const travel = guide.component_groups['trailbell:travel'];
      if (color === 'amber') assert.deepEqual(travel, snippet);
      const filter = travel['minecraft:behavior.follow_mob'].filters;
      assert.equal(filter.subject, 'other');
      assert.equal(filter.value, 'trailbell_' + color + '_pin');
      assert.deepEqual(pin.components['minecraft:type_family'].family, [filter.value]);
      assert.equal(pin.components['minecraft:physics'].has_collision, false);
      assert.equal(guide.components['minecraft:physics'].has_collision, true);
      assert.equal(guide.component_groups['trailbell:rest']['minecraft:movement'].value, 0);
      const recipe = json(bp, 'recipes/' + color + '.json')['minecraft:recipe_shapeless'];
      assert.equal(recipe.result.item, 'trailbell:' + color);
      assert.deepEqual(recipe.ingredients.map(i => i.item), ['minecraft:stick',
        color === 'amber' ? 'minecraft:copper_ingot' : 'minecraft:prismarine_shard']);
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('six-lane trials keep the self controls still and reach the wall goal with other', () => {
  const distances = [];
  for (const [key, rows] of Object.entries(report.survey)) {
    assert.equal(rows.at(-1)[1], 'done');
    const samples = rows.slice(0, -1);
    assert.equal(samples.length, 33);
    for (const [i, sample] of samples.entries()) {
      assert.equal(sample[2], i * 5);
      for (const lane of [1, 3, 4]) assert.deepEqual(sample[3 + lane], [4.5, 0, 0]);
    }
    const distance = ([x, y, z]) => Math.hypot(x - 14.5, y, z);
    const end = samples.at(-1);
    assert.ok(distance(end[5]) < limits.arrival);
    assert.ok(distance(end[8]) < limits.arrival);
    if (key.startsWith('flat')) assert.ok(distance(end[3]) < 0.3);
    else {
      distances.push(+distance(end[5]).toFixed(3));
      assert.ok(samples.every(s => distance(s[3]) > 2));
      assert.ok(samples.some(s => s[5][0] >= 9 && s[5][0] < 10 && Math.abs(s[5][2]) > 1.9));
    }
  }
  assert.deepEqual(distances, [0.547, 0.528, 0.528, 0.63]);
});

const event = (rows, name) => rows.filter(row => row[2] === name);
const positions = rows => event(rows, 'path').flatMap(r => r.slice(3));

test('both live runs preserve the actor, clear flags and route around the five-wide wall', () => {
  for (const run of [report.lab, report.repeat]) {
    assert.deepEqual(Object.keys(run), ['line', 'wall', 'turn', 'cancel', 'cross', 'ring', 'deny']);
    for (const [key, rows] of Object.entries(run)) {
      assert.deepEqual(rows.at(-1).slice(1), ['done', key]);
      const results = event(rows, 'result');
      assert.equal(results.length, key === 'cross' ? 2 : 1);
      for (const result of results) {
        assert.deepEqual(result.slice(7), [0.104, false, false, 0]);
        assert.equal(result[5], key === 'ring' ? 'stalled' : 'arrived');
        const goal = event(rows, 'input').filter(r => r[3] === result[3] && r[5] !== 'blocked').at(-1)[4];
        const distance = Math.hypot(...goal.map((v, i) => v - result[6][i]));
        if (key === 'ring') assert.ok(distance > 2);
        else assert.ok(distance < limits.arrival);
      }
    }
    for (const wall of [run.wall, run.deny]) {
      const passage = positions(wall).filter(([, [x]]) => x >= 8 && x < 9);
      assert.ok(passage.length >= 1 && passage.every(([, [, y, z]]) => y === -60 && z >= 11.4));
    }
    assert.deepEqual(event(run.deny, 'kept')[0][3], [14.5, -60, 8.5]);
    assert.equal(event(run.deny, 'input').at(-1)[5], 'blocked');
    assert.equal(event(run.turn, 'input').at(-1)[5], 'changed');
    const [hold] = event(run.cancel, 'held');
    assert.equal(hold[3] - event(run.cancel, 'stop')[0][3], 60);
    assert.equal(hold[5], 0.23);
    const [a, b, c, d] = event(run.cross, 'input');
    assert.deepEqual(a[4], d[4]);
    assert.deepEqual(b[4], c[4]);
  }
  assert.deepEqual([report.lab, report.repeat].map(r => event(r.wall, 'result')[0][4]), [134, 137]);
});

test('the plotted route reproduces all five-tick samples and keeps the goal separate', () => {
  const svg = read('../../../static/img/design/addon-runtime/trailbell/route.svg');
  const pixels = positions(report.lab.wall).map(([, [x, , z]]) =>
    [40 + 48 * (x - 2), 18 + 48 * (z - 5)].map(v => +v.toFixed(2)).join(','));
  assert.equal(svg.match(/<polyline points="([^"]+)"/)[1], pixels.join(' '));
  assert.match(svg, /x="328" y="66" width="48" height="240"/);
  assert.match(svg, /cx="640" cy="186" r="38\.4"/);
});

test('keep the failed control and separate it from the working flag-only stop', () => {
  assert.match(report.brake.first[0][3], /brake1.*not a valid entity type/);
  for (const rows of [report.brake.registration, report.brake.repeat]) {
    assert.deepEqual(event(rows, 'registered').map(r => r.slice(3)), [[0, true], [1, false], [2, false]]);
    assert.deepEqual(event(rows, 'coast').map(r => [r[3], r[4], r[6]]), [
      [0, 10, 0.229], [0, 40, 0.23], [0, 80, 0.23],
    ]);
  }
});

test('Survival packet slice pairs the original actor with the moving intervals', () => {
  const { demo, movement } = report;
  assert.deepEqual(demo.slice(0, 3).map(r => r.slice(2)), [
    ['add', 'amber_guide', [3.5, -60, 8.5], 2],
    ['add', 'amber_pin', [14.5, -60, 8.5], 3],
    ['remove', 'amber_pin'],
  ]);
  assert.equal(movement.length, 127);
  let previous = demo[1][0];
  for (const [seq, kind, ground, noForce] of movement) {
    assert.ok(previous < seq && seq < demo[2][0]);
    assert.deepEqual([kind, ground, noForce], ['MoveActorDelta', true, true]);
    previous = seq;
  }
  assert.deepEqual(demo.slice(3, 8).map(r => r.slice(2, 4)), [
    ['add', 'amber_pin'], ['remove', 'amber_pin'], ['add', 'amber_pin'],
    ['remove', 'amber_pin'], ['remove', 'amber_guide'],
  ]);
  assert.deepEqual(demo.slice(8).map(r => r[3]), [
    'amber_guide', 'tide_guide', 'tide_pin', 'amber_pin', 'tide_pin', 'amber_pin',
  ]);
});
