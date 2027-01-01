import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { lassoFiles, writeLasso } from '../trials/addon-runtime/lasso.mjs';
const raw = JSON.parse(readFileSync(new URL('../trials/addon-runtime/results/lasso.json', import.meta.url)));
const read = (mode, name) =>
  lassoFiles(mode)
    .get('behavior_packs/lasso/' + name)
    .toString();
const near = (n, v) => assert.ok(Math.abs(n - v) < 0.00002, `${n} != ${v}`);
const events = (key, n, op) => raw[key].filter((r) => r.round === n && (!op || r.op === op));
const position = (n, t = 1, i = 0) =>
  events('guard', n, 'sample')
    .find((s) => s.gap === t)
    .crew[i].slice(0, 3);
function setup(mode = 'demo') {
  let interact,
    onUse,
    cool = 0,
    held = 'aw:lasso';
  const queue = [],
    out = [],
    hits = [],
    forces = [];
  const world = {
    beforeEvents: {
      playerInteractWithEntity: {
        subscribe: (f) => {
          interact = f;
        },
      },
    },
  };
  const system = {
    run: (f) => queue.push(f),
    beforeEvents: {
      startup: {
        subscribe: (f) =>
          f({
            itemComponentRegistry: {
              registerCustomComponent: (key, events) => {
                assert.equal(key, 'aw:cast');
                onUse = events.onUse;
              },
            },
          }),
      },
    },
  };
  const code = read(mode, 'scripts/pull.js')
    .replace(/^import .*\n/, '')
    .replaceAll('export function', 'function');
  const { decide, cast, register } = runInNewContext(code + '\n;({decide,cast,register})', { system, world });
  const mob = {
    typeId: 'aw:bobbin',
    id: 'a',
    location: { x: 0, z: 5 },
    isValid: true,
    matches: (o) => o.families[0] === 'mob',
    applyKnockback: ({ x, z }, vertical) => forces.push([x, z, vertical]),
  };
  const p = {
    location: { x: 0, z: 0 },
    isValid: true,
    selectedSlotIndex: 2,
    getEntitiesFromViewDirection: (options) => {
      assert.equal(options.maxDistance, 6);
      assert.equal(options.ignoreBlockCollision, undefined);
      return [...hits];
    },
    getItemCooldown: (k) => (assert.equal(k, 'aw_lasso'), cool),
    startItemCooldown: (k, n) => {
      assert.equal(k, 'aw_lasso');
      cool = n;
    },
    getComponent: (k) => {
      assert.equal(k, 'minecraft:inventory');
      return { container: { getItem: (i) => (i === 2 ? { typeId: held } : undefined) } };
    },
    onScreenDisplay: { setActionBar: () => {} },
  };
  hits.push({ entity: mob, distance: 4.5 });
  register((player, result, path) => out.push([result, path, cool]));
  return {
    p,
    mob,
    hits,
    forces,
    out,
    cast,
    decide,
    queue,
    fire: () => onUse({ source: p }),
    press: (item = 'aw:lasso') => {
      const ev = { target: mob, player: p, itemStack: { typeId: item }, cancel: false };
      interact(ev);
      return ev.cancel;
    },
    setHeld: (k) => {
      held = k;
    },
    setCool: (n) => {
      cool = n;
    },
  };
}

test('Lasso ships the tested item and interaction module without laboratory controls', () => {
  const temp = mkdtempSync(join(tmpdir(), 'aw-lasso-'));
  try {
    const file = join(temp, 'lasso.mcaddon');
    writeLasso(file);
    assert.throws(() => writeLasso(file), { code: 'EEXIST' });
    const a = unzipSync(readFileSync(file));
    assert.equal(Object.keys(a).length, 15);
    for (const [key, b] of lassoFiles('demo')) {
      if (!key.includes('/')) continue;
      const path = key
        .replace('behavior_packs/lasso/', 'LassoBP/')
        .replace('resource_packs/lasso/', 'LassoRP/');
      assert.deepEqual(Buffer.from(a[path]), b);
    }
    const item = JSON.parse(read('demo', 'items/lasso.json'))['minecraft:item'].components;
    assert.deepEqual(item['minecraft:cooldown'], { category: 'aw_lasso', duration: 1 });
    assert.equal(item['minecraft:interact_button'], true);
    assert.equal(JSON.parse(read('demo', 'manifest.json')).dependencies[0].version, '2.12.0');
    assert.equal(read('demo', 'scripts/pull.js'), read('lab', 'scripts/pull.js'));
    assert.doesNotMatch(
      read('demo', 'scripts/main.js') + read('demo', 'scripts/pull.js'),
      /scriptEventReceive|setItem\(|teleport\(|spawnEntity\(|\.remove\(/,
    );
    for (const [name, r] of [
      ['bobbin', 0],
      ['spool', 0.5],
      ['bollard', 1],
    ])
      assert.equal(
        JSON.parse(read('demo', 'entities/' + name + '.json'))['minecraft:entity'].components[
          'minecraft:knockback_resistance'
        ].value,
        r,
      );
    for (const mode of ['guard', 'item', 'lab'])
      assert.throws(() => writeLasso(join(temp, 'bad.mcaddon'), mode), /folder/);
    assert.throws(() => lassoFiles('unknown'), /Choose/);
  } finally {
    rmSync(temp, { force: true, recursive: true });
  }
});
test('Both article examples share the registered script used in the playable pack', () => {
  const example = readFileSync(new URL('../src/examples/Lasso.mdx', import.meta.url), 'utf8')
    .replaceAll('\r', '')
    .trim()
    .split('\n')
    .slice(1, -1)
    .join('\n');
  assert.equal(example, read('demo', 'scripts/pull.js').trim());
});
test('Horizontal pull points back to the player, stops at 1.6, saturates and rejects invalid distances', () => {
  const { decide, cast, p, mob, hits, forces } = setup();
  for (const n of [0, 1.3, 1.6, NaN, Infinity]) assert.equal(decide(p.location, { x: n, z: 0 }), undefined);
  near(decide(p.location, { x: 0, z: 2.2 }).z, -0.3);
  const diagonal = decide(p.location, { x: 3, z: -4 });
  near(diagonal.x, -0.9);
  near(diagonal.z, 1.2);
  assert.equal(cast(p, 'x'), 'Aim changed');
  hits.unshift({ entity: { ...mob, id: 'b', typeId: 'minecraft:player' }, distance: 3 });
  assert.equal(cast(p), 'Not a mob');
  hits.reverse();
  assert.equal(cast(p), 'Not a mob');
  assert.equal(forces.length, 0);
  hits.pop();
  assert.equal(cast(p), 'Cast');
  assert.deepEqual(forces, [[0, -1.5, 0.2]]);
  hits.length = 0;
  assert.equal(cast(p), 'Miss');
});
test('The item callback accepts the prearmed timer. Only the historical guard suppresses it', () => {
  for (const mode of ['guard', 'item', 'lab', 'demo']) {
    const c = setup(mode);
    c.setCool(19);
    c.fire();
    assert.equal(c.forces.length, mode === 'guard' ? 0 : 1);
  }
});
test('Interaction cancels promptly and rechecks identity, held slot and cooldown after scheduling', () => {
  const a = setup();
  assert.equal(a.press('minecraft:stick'), false);
  assert.equal(a.press(), true);
  assert.equal(a.press(), true);
  assert.equal(a.out.length, 0);
  a.queue.forEach((fn) => fn());
  assert.deepEqual(a.out, [['Cast', 'entity', 20]]);
  assert.equal(a.forces.length, 1);
  assert.equal(a.press(), true);
  assert.equal(a.queue.length, 2);
  for (const change of [
    (s) => s.setHeld('minecraft:stick'),
    (s) => {
      s.mob.isValid = false;
    },
    (s) => {
      s.p.isValid = false;
    },
    (s) => s.setCool(2),
    (s) => {
      s.hits[0] = { entity: { ...s.mob, id: 'b' }, distance: 3 };
    },
  ]) {
    const b = setup();
    b.press();
    change(b);
    b.queue[0]();
    assert.equal(b.forces.length, 0);
  }
  const player = setup();
  player.mob.typeId = 'minecraft:player';
  assert.equal(player.press(), false);
});
test('All 87 direct trials have six time samples, two ray passes and three livestock passes', () => {
  assert.equal(raw.guard.filter((x) => x.op === 'before').length, 87);
  for (let i = 1; i <= 87; i++) {
    assert.deepEqual(
      events('guard', i, 'sample').map((e) => e.gap),
      [1, 2, 4, 8, 12, 20],
    );
    assert.equal(events('guard', i, 'input').length, 1);
  }
  for (const n of [0, 19]) {
    for (const [i, res] of [
      [1, 'Miss'],
      [2, 'Too close'],
      [6, 'Cast'],
      [7, 'Cast'],
      [8, 'Miss'],
      [10, 'Miss'],
      [11, 'Miss'],
    ])
      assert.equal(events('guard', i + n, 'input')[0].result, res);
    near(events('guard', n + 7, 'before')[0].rays[0][0][2], 5.77195);
    assert.deepEqual(
      events('guard', n + 11, 'before')[0].rays.map((a) => a.length),
      [0, 1, 0],
    );
    near(position(12 + n, 20, 0)[2], 5.5);
    near(position(12 + n, 20, 1)[2], 2.85886);
  }
  for (const i of [79, 82, 85])
    assert.deepEqual(
      [0, 1, 2].map((n) => events('guard', i + n, 'place')[0].trial.type),
      ['minecraft:pig', 'minecraft:cow', 'minecraft:sheep'],
    );
});
test('First-step deltas distinguish retained motion, full impulse and resistance in both passes', () => {
  for (const offset of [0, 20]) {
    for (const [i, z] of [
      [43, -0.32],
      [45, -0.256],
      [50, -0.48],
      [51, 0.16],
      [52, -0.32],
      [53, -0.8],
      [54, -1.6],
      [55, -0.16],
      [56, -0.8],
      [57, 0],
      [58, -0.8],
    ])
      near(position(i + offset)[2] - 5.5, z);
    near(position(45 + offset)[0] - 0.5, 0.192);
    near(events('guard', 43 + offset, 'input')[0].crew[0][5], 0);
    near(events('guard', 52 + offset, 'repeat')[0].before[0][5], -0.32);
    assert.ok(position(41 + offset, 20)[2] > position(42 + offset, 20)[2]);
  }
});
test('Separate recorded normal uses, rapid presses, near interactions and category timers', () => {
  for (const [key, total, sets] of [
    ['item', 18, 21],
    ['lab', 17, 16],
  ]) {
    assert.equal(raw[key].filter((r) => r.op === 'ready').length, sets);
    assert.equal(raw[key].filter((r) => r.op === 'use').length, total);
    assert.equal(raw[key].filter((r) => r.op === 'sample').length, total * 6);
  }
  for (const [key, n] of [['item', 8], ...[14, 15, 16, 17].map((i) => ['item', i]), ['lab', 11]]) {
    assert.equal(events(key, n, 'beforeUse').length, 2);
    assert.equal(events(key, n, 'use').length, 1);
    const after = events(key, n, 'after');
    assert.equal(after.length, 2);
    assert.ok([13, 14, 15].includes(after[1].cool));
  }
  for (const n of [5, 7]) {
    assert.equal(events('lab', n, 'interactBefore').length, 2);
    assert.equal(events('lab', n, 'use').length, 1);
    assert.equal(events('lab', n, 'after').length, 0);
  }
  const [first, second] = events('lab', 3, 'use');
  assert.deepEqual([first.path, first.cool, second.path, second.cool], ['item', 19, 'entity', 20]);
  assert.equal(second.t, events('lab', 3, 'interactBefore')[0].t);
  assert.deepEqual(
    events('lab', 3, 'sample')
      .filter((r) => r.gap === 20)
      .map((r) => r.crew[0][2]),
    [3.08128, 2.29011],
  );
  assert.equal(events('lab', 4, 'use')[0].result, 'Miss');
  assert.equal(events('lab', 12, 'use')[0].result, 'Cast');
  near(events('lab', 12, 'sample').at(-1).crew[0][2], 5.5);
});
