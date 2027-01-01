import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/plumb/build.mjs';
import { center, pin, rotate, fits } from '../trials/addon-runtime/plumb/placement.mjs';
import { measure } from '../trials/addon-runtime/plumb/measure.mjs';

const root = 'trials/addon-runtime/';
const result = JSON.parse(readFileSync(root + 'results/plumb.json'));
const lines = readFileSync(root + 'results/plumb-content.txt', 'utf8')
  .trim()
  .split(/\r?\n/);
const tag = 'AW plumb ';
const logs = lines.filter((l) => l.includes(tag)).map((l) => JSON.parse(l.split(tag)[1]));
const turns = [0, 90, 180, 270];
const point = (x, y, z) => ({ x, y, z });
const angleName = ['None', 'Rotate90', 'Rotate180', 'Rotate270'];
const size = point(4, 1, 3),
  local = point(1, 0, 2);
const alphabet = '0123456789ABCDEFGHIJKLMN';
const design = ['trtt', 'bbtb', 'tgbb'];

// Rotate a row grid by reading columns from the bottom. This reference does
// not use the production coordinate formula.
function spin(rows, angle) {
  for (let n = 0; n < angle; n += 90)
    rows = Array.from(rows[0], (_, x) =>
      rows
        .map((row) => row[x])
        .reverse()
        .join(''),
    );
  return rows;
}
function sheet(w, d, cells) {
  return Array.from({ length: d }, (_, i) => cells.slice(i * w, (i + 1) * w));
}
function grid(footprint, side, dx, dz) {
  const cells = Array(side * side).fill('.');
  footprint.forEach((row, z) =>
    [...row].forEach((c, x) => {
      cells[(z + dz) * side + x + dx] = c;
    }),
  );
  return cells.join('');
}
test('Plumb source captures cover the full Cartesian product with matching immediate and two-tick reads', () => {
  const summary = { cases: 0, sourceCells: 0, byId: 0, reverse: 0, fractional: 0, delayTicks: 2 };
  assert.equal(lines.length, 268);
  assert.equal(logs.length, 264);
  assert.ok(lines.every((l) => l.includes(tag) || l.includes('[verbose]-Plugin Discovered')));
  const sizes = [
    [1, 1],
    [1, 4],
    [4, 1],
    [2, 3],
    [3, 2],
    [3, 3],
    [4, 4],
    [3, 5],
    [6, 4],
    [4, 5],
  ];
  const anchors = [
    [13, 96, 9],
    [-21, -22, -9],
    [-2, 98, -2],
  ];
  const cases = [
    ...sizes.flatMap((s) => anchors.map((a) => [s, a])),
    [
      [3, 4],
      [9.75, 89.75, 8.75],
    ],
    [
      [3, 4],
      [-8.75, -23.75, -9.75],
    ],
  ];
  for (const stage of ['matrix', 'world']) {
    const rows = logs.filter((v) => v.stage === stage);
    assert.equal(rows.length, 130);
    assert.equal(rows[0].jobs, 128);
    assert.equal(rows[0].palette.length, 24);
    assert.deepEqual([rows.at(-1).count, rows.at(-1).left], [128, false]);
    for (const [index, r] of rows.slice(1, -1).entries()) {
      const [[w, d], at] = cases[Math.floor(index / 4)],
        angle = turns[index % 4];
      assert.deepEqual(
        [r.index, r.type, r.degrees, r.source, r.at, r.delay, r.now],
        [index, 'place', angle, [w, 2, d], at, 2, 'same'],
      );
      assert.equal(r.message, undefined);
      assert.equal(r.reverse, stage === 'world' && index % 2 === 1);
      assert.equal(r.byId, !!(Math.floor(index / 4) % 2));
      const base = alphabet.slice(0, w * d);
      const [bottom, top] = [base, [...base].reverse().join('')].map((v) => spin(sheet(w, d, v), angle));
      const tiles = bottom.join('') + top.join('');
      assert.deepEqual(r.after, {
        min: at.map(Math.floor),
        size: [bottom[0].length, 2, bottom.length],
        tiles,
        count: tiles.length,
      });
      summary.cases++;
      summary.sourceCells += tiles.length;
      summary.byId += Number(r.byId);
      summary.reverse += Number(r.reverse);
      summary.fractional += Number(!Number.isInteger(at[0]));
    }
  }
  assert.deepEqual(summary, result.placements);
});

test('Plumb pin maps every source cell to its actual measured position, including the upper layer', () => {
  for (const r of logs.filter((r) => r.type === 'place')) {
    const [w, h, d] = r.source,
      [X, Y, Z] = r.after.min,
      [W, , D] = r.after.size;
    for (let i = 0; i < r.after.tiles.length; i++) {
      const y = Math.floor(i / (W * D)),
        symbol = alphabet.indexOf(r.after.tiles[i]);
      const sourceIndex = y ? w * d - 1 - symbol : symbol;
      const origin = point(sourceIndex % w, y, Math.floor(sourceIndex / w));
      const target = point(X + (i % W), Y + y, Z + (Math.floor(i / W) % D));
      assert.deepEqual(pin(point(w, h, d), origin, target, r.degrees), {
        min: point(X, Y, Z),
        max: point(X + W - 1, Y + h - 1, Z + D - 1),
        size: point(W, h, D),
      });
    }
  }
});

test('Plumb plot guards reject invalid size, input, angle and vertical overflow', () => {
  const p = { min: point(-8, -2, -7), max: point(-2, -2, -1) };
  assert.deepEqual(center(size, p, 0).min, point(-7, -2, -5));
  assert.deepEqual(center(size, p, 90).min, point(-6, -2, -6));
  assert.throws(() => center(point(4, 2, 3), p, 0), RangeError);
  assert.throws(() => pin(size, local, point(0.5, 0, 0), 90), RangeError);
  assert.throws(() => rotate(point(0, 1, 1), local, 0), RangeError);
  assert.throws(() => rotate(size, point(4, 0, 2), 0), RangeError);
  assert.throws(() => rotate(size, local, 45), RangeError);
  assert.throws(() => rotate(size, local, '90'), RangeError);
  assert.ok(!fits(pin(size, local, point(-6, -1, -4), 90), p));
  assert.ok(!fits({ min: p.max, max: p.min }, p));
  assert.ok(fits(p, p));
});

test('Plumb three board placements and all refused writes agree with world logs and screen grids', () => {
  const board = logs.filter((r) => r.stage === 'board');
  assert.deepEqual(
    board.map((r) => r.mode),
    ['min', 'center', 'pin', 'blocked'],
  );
  for (const [n, r] of board.entries()) {
    const source = n === 3 ? board[2] : r;
    const cells = n === 3 ? r.after : r.cells;
    assert.equal(cells.length, 48);
    if (n === 3) {
      assert.deepEqual(r.before, r.after);
      assert.deepEqual(r.before, board[2].cells);
    } else assert.equal(r.left, false);
    r.plans.forEach(({ angle, target, box, plot, ok }, i) => {
      assert.equal(angle, turns[i]);
      assert.deepEqual(target, point(-10 + 7 * i, 90, 0));
      assert.equal(ok, n !== 3);
      assert.equal(fits(box, plot), ok);
      if (n === 1) assert.deepEqual(box, center(size, plot, angle));
      if (n >= 2) assert.deepEqual(box, pin(size, local, n === 3 ? plot.max : target, angle));
      const { min } = source.plans[i].box;
      const expected = grid(spin(design, angle), 7, min.x - plot.min.x, min.z - plot.min.z);
      const read = Array(49).fill('.');
      for (const [x, z, type] of cells)
        if (x >= plot.min.x && x <= plot.max.x) {
          read[(z - plot.min.z) * 7 + x - plot.min.x] = { cyan: 't', blue: 'b', red: 'r', yellow: 'g' }[
            type.slice(10).split('_')[0]
          ];
        }
      assert.equal(read.join(''), expected);
      if (n >= 2) assert.equal(expected[24], 'g');
      for (const suffix of ['', '-later'])
        assert.equal(result.images['board-' + r.mode + suffix].grid[i].tiles, expected);
    });
  }
});

test('Plumb all 22 unscaled PNGs reproduce, with blank controls and two particle views per turn', () => {
  const images = measure();
  assert.equal(Object.keys(images).length, 22);
  assert.deepEqual(images, result.images);
  for (const key of ['turn-0', 'clear-0', ...turns.map((i) => 'after-' + i)])
    assert.equal(images['preview-' + key].grid[0].tiles, '.'.repeat(25));
  for (const angle of turns) {
    const shape = spin(design, angle);
    const z = shape.findIndex((r) => r.includes('g')),
      x = shape[z].indexOf('g');
    const expected = grid(shape, 5, 2 - x, 2 - z);
    for (const name of ['level', 'bounds'])
      assert.equal(images['preview-' + name + '-' + angle].grid[0].tiles, expected);
  }
});

test('Plumb displayed helper selects the right enum and writes only once to a valid empty box', () => {
  const fence = readFileSync('src/examples/PlumbPlace.mdx', 'utf8').trim().split('\n');
  const calls = [];
  const placePlot = runInNewContext(
    fence.slice(3, -1).join('\n').replace('export function', 'function') + '\nplacePlot',
    {
      world: { structureManager: { place: (...args) => calls.push(args) } },
      StructureRotation: Object.fromEntries(angleName.map((name) => [name, name])),
      center,
      pin,
      fits,
    },
  );
  const structure = { size },
    plot = { min: point(-6, 92, -8), max: point(0, 92, -2) };
  const anchor = { local, target: point(-3, 92, -5) };
  for (const [i, angle] of turns.entries()) {
    const seen = [];
    const dim = {
      getBlock: (p) => {
        seen.push(p);
        return { isAir: true };
      },
    };
    const box = placePlot(dim, structure, plot, angle, anchor);
    assert.equal(calls.length, i + 1);
    const [s, d, m, opts] = calls[i];
    assert.equal(d, dim);
    assert.equal(s, structure);
    assert.equal(m, box.min);
    assert.deepEqual({ ...opts }, { rotation: angleName[i], includeEntities: false, includeBlocks: true });
    assert.equal(seen.length, 12);
    assert.deepEqual({ ...seen.at(-1) }, box.max);
    if (angle === 90) {
      assert.deepEqual(box.min, point(-3, 92, -6));
      assert.deepEqual(box.max, point(-1, 92, -3));
    }
  }
  const clear = { getBlock: () => ({ isAir: true }) };
  assert.deepEqual(placePlot(clear, structure, plot, 0), center(size, plot, 0));
  assert.throws(() => placePlot(clear, structure, plot, 90, { local, target: plot.max }), /Outside plot/);
  for (const value of [undefined, { isAir: false }])
    assert.throws(() => placePlot({ getBlock: () => value }, structure, plot, 90, anchor), /unavailable/);
  assert.equal(calls.length, 5);
});

test('Plumb builds isolated scripts for each pack and limits the preview to per-player feedback', (t) => {
  const out = mkdtempSync(join(tmpdir(), 'plumb-'));
  t.after(() => rmSync(out, { recursive: true, force: true }));
  const ids = new Set();
  for (const stage of ['matrix', 'world', 'board', 'preview']) {
    const dir = join(out, stage);
    build(stage, dir);
    const zip = unzipSync(readFileSync(join(dir, 'plumb-' + stage + '.mcaddon')));
    const get = (name) => Buffer.from(zip[name]).toString('utf8');
    const [bp, rp] = ['BP', 'RP'].map((v) => JSON.parse(get(v + '/manifest.json')));
    for (const pack of [bp, rp]) {
      assert.deepEqual(pack.header.min_engine_version, [1, 26, 70]);
      for (const item of [pack.header, ...pack.modules]) {
        assert.ok(!ids.has(item.uuid));
        ids.add(item.uuid);
      }
    }
    assert.equal(bp.dependencies[0].uuid, rp.header.uuid);
    assert.deepEqual(bp.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
    assert.ok(lines.some((l) => l.includes(bp.header.uuid) && l.includes(bp.modules[1].uuid)));
    const main = get('BP/scripts/main.js');
    if (stage === 'world' || stage === 'matrix') {
      assert.match(get('BP/scripts/cases.js'), new RegExp("'" + stage + '\'|"' + stage + '"'));
      assert.match(main, /manager\.place/);
      continue;
    }
    assert.equal(get('BP/scripts/placement.js'), readFileSync(root + 'plumb/placement.mjs', 'utf8'));
    assert.match(main, /instanceof Player/);
    if (stage === 'board') {
      assert.match(main, /m\.place/);
      continue;
    }
    assert.match(main, /p\.spawnParticle/);
    assert.match(main, /p\.sendMessage/);
    assert.doesNotMatch(
      main,
      /structureManager|setBlock|runCommand|world\.|\.dimension|teleport|spawnEntity|setDynamicProperty/,
    );
    for (const name of ['teal', 'red', 'blue', 'gold']) {
      const { description, components } = JSON.parse(get('RP/particles/' + name + '.json')).particle_effect;
      assert.equal(description.identifier, 'plumb:' + name);
      assert.equal(components['minecraft:particle_lifetime_expression'].max_lifetime, 8);
      assert.ok(zip['RP/' + description.basic_render_parameters.texture + '.png']);
    }
  }
  assert.equal(ids.size, 20);
});
