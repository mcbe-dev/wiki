import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import * as plan from '../trials/addon-runtime/foothold-plan.mjs';
import { files } from '../trials/addon-runtime/foothold.mjs';
import { encode, rowsFrom } from '../trials/addon-runtime/foothold-read.mjs';

const trial = new URL('../trials/addon-runtime/', import.meta.url);
const read = path => readFileSync(new URL(path, trial), 'utf8').replaceAll('\r', '');
const data = read('results/foothold.json');
const rows = JSON.parse(data);
const at = (scene, event) => rows.filter(r => r[1] === scene && r[2] === event);
const start = { x: 0.5, y: 64, z: 0.5 };
const dir = { x: 0, z: 1 };
const stone = 'minecraft:stone', air = 'minecraft:air';
const flat = (_x, y) => y === 63 ? stone : air;
const wall = (x, y, z) => z === 1 && x === 0 && [64, 65].includes(y) ? stone : flat(x, y);

test('the playable pair has the measured logic and no world-building commands', () => {
  const demo = files(false), lab = files(true);
  const bp = 'behavior_packs/probe/', rp = 'resource_packs/probe/';
  for (const [path, bytes] of Object.entries(demo)) {
    if (path.endsWith('/manifest.json') || path.startsWith('world_')) continue;
    assert.deepEqual(bytes, lab[path]);
  }
  assert.deepEqual(Object.keys(lab).filter(k => !demo[k]), [bp + 'scripts/foothold-lab.js']);
  assert.equal(Object.values(demo).some(b => b.includes('runCommand') || b.includes('aw:route')), false);
  const b = JSON.parse(demo[bp + 'manifest.json']), r = JSON.parse(demo[rp + 'manifest.json']);
  assert.equal(b.dependencies[0].uuid, r.header.uuid);
  assert.equal(b.dependencies[1].version, '2.12.0');
  assert.equal(b.modules[1].entry, 'scripts/foothold.js');
  assert.equal(JSON.parse(demo[bp + 'items/grip.json'])['minecraft:item'].description.identifier, 'aw:grip');
  const clips = JSON.parse(demo[rp + 'animations/foothold.animation.json']).animations;
  for (const move in plan.costs) {
    const points = plan.route(move, start, dir, 64);
    assert.equal(clips['animation.aw_grip.' + move].animation_length, points.length / 20);
  }
  const source = read('foothold-plan.mjs');
  const exposed = read('../../src/examples/Foothold.mdx').split('\n').slice(1, -2).join('\n');
  assert.equal(exposed, source.slice(0, source.indexOf('export const costs')) + '\n' +
    source.slice(source.indexOf('export function axis'), source.indexOf('export function route')).trimEnd());
});

test('both sides, support, headroom and travel axis affect the decision', () => {
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const d = plan.axis({ x, z });
    for (const height of [0, 1, 2, 3]) {
      const readCell = (u, y, v) => u === x && v === z && y >= 64 && y < 64 + height ? stone : flat(u, y);
      const move = plan.inspect(readCell, start, d, height > 0);
      assert.equal(move, ['roll', 'vault', 'climb', 'blocked'][height]);
      if (height === 3) continue;
      const distance = height === 2 ? 1 : 2;
      assert.deepEqual(plan.route(move, start, d, 64).at(-1),
        { x: 0.5 + distance * x, y: height === 2 ? 66 : 64, z: 0.5 + distance * z });
    }
  }
  assert.equal(plan.inspect(wall, { ...start, x: 0.76 }, dir, true), 'edge');
  assert.equal(plan.inspect(wall, { ...start, x: 0.61 }, dir, true), 'climb');
  assert.equal(plan.inspect(wall, { ...start, z: 0.7 }, dir, true), 'center');
  assert.equal(plan.inspect(wall, start, plan.axis({ x: 0.7, z: 0.7 }), true), 'direction');
  assert.equal(plan.inspect((x, y, z) => y === 67 && z === 0 ? stone : wall(x, y, z), start, dir, true), 'blocked');
  for (const obstacle of [undefined, 'minecraft:water', 'minecraft:oak_slab', stone]) {
    assert.equal(plan.inspect((x, y, z) => y === 65 && z === 1 ? obstacle : flat(x, y), start, dir, false), 'blocked');
  }
  for (const gap of [0, 1, 2]) {
    assert.equal(plan.inspect((x, y, z) => z === gap ? air : flat(x, y), start, dir, false), 'floor');
  }
});

test('the real input handler charges the first accepted step and never forces a rejected teleport', () => {
  let input, tick, observe, accepts = true, blocked = false, count = 0;
  const system = { currentTick: 0, runInterval: f => { tick = f; } };
  const trace = [];
  const player = {
    id: 'p', isValid: true, isOnGround: true, location: start, getGameMode: () => 'survival',
    getComponent: () => ({ container: { getItem: () => ({ typeId: 'aw:grip' }) } }),
    hasComponent: () => false, getViewDirection: () => dir, playAnimation() {},
    onScreenDisplay: { setActionBar() {} },
    dimension: { id: 'world', getBlock: ({ x, y, z }) => ({ typeId: blocked ? wall(x, y, z) : flat(x, y) }) },
    tryTeleport(pos, opts) {
      count++;
      assert.equal(opts.checkForBlocks, true);
      if (accepts) this.location = pos;
      return accepts;
    }
  };
  const world = { getAllPlayers: () => [player], afterEvents: {
    playerButtonInput: { subscribe: f => { input = f; } }, playerLeave: { subscribe() {} }
  } };
  const code = read('foothold.js').replace(/^import .*$/gm, '').replace('export function observe', 'function observe');
  observe = runInNewContext(code + '\nobserve', { ...plan, system, world, GameMode: { Survival: 'survival' },
    InputButton: { Jump: 'Jump', Sneak: 'Sneak' }, ButtonState: { Pressed: 'Pressed' } });
  observe((p, ...args) => trace.push(args));
  const press = button => input({ player, button, newButtonState: 'Pressed' });
  const run = n => { for (let i = 0; i < n; i++) { system.currentTick++; tick(); } };
  run(1);
  accepts = false;
  press('Sneak');
  run(2);
  assert.deepEqual(trace.at(-1), ['stop', 'teleport', 0, 6]);
  accepts = true;
  run(1); // Refresh the ground sample invalidated by stop().
  press('Sneak');
  run(2);
  blocked = true;
  run(1);
  assert.deepEqual(trace.at(-1), ['stop', 'changed', 1, 4]);
  assert.equal(count, 2);
  press('Jump');
  assert.deepEqual(trace.at(-1), ['ignore', 'cooldown', 14]);
  player.location = start;
  run(14);
  press('Sneak');
  press('Jump');
  run(15);
  assert.deepEqual(trace.at(-1), ['stop', 'climb', 14, 0]);
  run(80);
  assert.deepEqual(trace.at(-1), ['refill', 1]);
});

test('measured movement rows preserve timings, action selection, partial stops and recovery', () => {
  assert.equal(rows.length, 261);
  assert.equal(encode(rowsFrom(rows.map(row => 'private prefix [grip] ' + JSON.stringify(row)).join('\n'))), data);
  assert.throws(() => rowsFrom('[grip] [1,"other-user","setup",0,64,0]'));
  assert.deepEqual(at('vault', 'key').map(r => [r[0], r[3]]), [[27639, 'Jump'], [27639, 'Sneak']]);
  assert.deepEqual(at('flat', 'ignore').map(r => r.slice(3, 5)), [['busy', 0], ['cooldown', 8]]);
  assert.deepEqual(at('wall', 'refill').map(r => [r[0] - 27656, r[3]]),
    [[80, 2], [100, 3], [120, 4], [140, 5], [160, 6]]);
  for (const [scene, action] of [['flat', 'roll'], ['vault', 'vault'], ['wall', 'climb'], ['broad', 'climb']]) {
    const origin = scene === 'broad' ? { ...start, x: 0.76 } : start;
    const first = at(scene, 'begin')[0];
    const points = plan.route(action, origin, dir, first.at(-2));
    const actual = at(scene, 'step').slice(0, points.length);
    assert.equal(actual.length, points.length);
    points.forEach(({ x, y, z }, i) => {
      assert.deepEqual([actual[i][0] - first[0], actual[i][3]], [i, i + 1]);
      // The source feet position and the measured step are both rounded to three decimals.
      actual[i].slice(-3).forEach((value, j) => assert.ok(Math.abs(value - [x, y, z][j]) < 0.00101));
    });
  }
  for (const [scene, reason, steps] of [['close', 'changed', 3], ['corner', 'edge', 0], ['low', 'blocked', 0],
    ['gap', 'floor', 0], ['pit', 'floor', 0], ['partial', 'no-face', 0], ['tall', 'blocked', 0],
    ['roof', 'blocked', 0], ['wall', 'stamina', 0], ['flat', 'exit', 2]]) {
    assert.ok(at(scene, 'stop').some(r => r[3] === reason && r[4] === steps));
  }
});

test('the 180 immediate checks and eight delayed controls distinguish players, stands and pigs', () => {
  let key = 2166136261;
  for (const c of 'PlayerComponent') key = Math.imul(key ^ c.charCodeAt(0), 16777619);
  assert.equal(key >>> 0, 0xf95d258f);
  for (const mode of ['free', 'clear', 'stand', 'pig']) {
    const panel = at('panel-' + mode, 'panel');
    assert.equal(panel.length, 9);
    for (const [, , , , blocks, attempts] of panel) {
      const overlap = mode === 'stand' ? blocks[0] || blocks[1] : mode === 'pig' && blocks[0];
      const expected = overlap ? [false, 0.5] : [true, 2.5];
      assert.deepEqual(attempts, [expected, expected, expected, [true, 2.5], [true, 2.5]]);
    }
  }
  for (const scene of ['through', 'float', 'head', 'inside']) {
    const direct = at(scene, 'direct'), later = at(scene, 'settled');
    assert.equal(direct.length, 2);
    direct.forEach((r, i) => {
      assert.equal(r[3], true);
      assert.equal(later[i][0] - r[0], 12);
      assert.equal(later[i].at(-2), scene === 'float' ? 63 : 64);
      if (scene === 'inside') assert.ok(later[i].at(-1) > r.at(-1));
      else assert.equal(later[i].at(-1), r.at(-1));
    });
  }
});

test('both languages include the same planner and the published in-game crops', () => {
  const root = new URL('../../static/img/design/addon-runtime/foothold/', trial);
  const images = readdirSync(root);
  assert.equal(images.length, 17);
  for (const name of images) {
    const bytes = readFileSync(new URL(name, root));
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [480, 360]);
  }
  for (const docs of ['docs', 'i18n/en/docusaurus-plugin-content-docs/current']) {
    const page = name => read('../../' + docs + '/scripting/' + name + '.mdx');
    assert.ok(page('entities-and-components').includes('<Foothold />'));
    assert.ok(page('events').includes('entities-and-components.mdx#check-the-path-before-teleporting'));
    const text = page('entities-and-components') + page('events');
    const cited = [...text.matchAll(/foothold\/([a-z-]+\.png)/g)].map(m => m[1]);
    assert.equal(cited.length, 13);
    for (const name of cited) assert.ok(images.includes(name));
  }
});
