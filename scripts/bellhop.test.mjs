import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { unzipSync } from 'fflate';
import { destination, floorPoint, pad, face } from '../trials/addon-runtime/bellhop/route.js';
import { captures, folder, measure } from '../trials/addon-runtime/bellhop/measure.mjs';

const root = fileURLToPath(new URL('../trials/addon-runtime/bellhop/', import.meta.url));
const read = path => readFileSync(join(root, path), 'utf8');
const report = JSON.parse(read('../results/bellhop.json'));
const base = { x: -2, y: 0, z: 3 };

test('move between adjacent landings only, even when a farther one has free headroom', () => {
  const lookup = (stops, occupied = [], missing = []) => p => {
    assert.equal(p.x, base.x);
    assert.equal(p.z, base.z);
    return missing.includes(p.y) ? undefined : stops.includes(p.y) ? pad :
      occupied.includes(p.y) ? 'minecraft:stone' : 'minecraft:air';
  };
  const input = (ys, ...rest) => lookup([0, ...ys], ...rest);
  assert.deepEqual(floorPoint({ x: -1.5, y: 1, z: 3.01 }), base);
  assert.equal(floorPoint({ x: -1.5, y: 1.42, z: 3.01 }), undefined);
  assert.equal(destination(lookup([6]), base, 1).status, 'gone');
  for (const sign of [-1, 1]) {
    const y = sign * 6, next = sign * 12;
    const seats = [y, next];
    assert.deepEqual(destination(input(seats), base, sign),
      { status: 'go', to: { x: -1.5, y: y + 1, z: 3.5 }, distance: y });
    for (const blocked of [y + 1, y + 2]) {
      assert.deepEqual(destination(input(seats, [blocked]), base, sign), { status: 'blocked' });
    }
    assert.equal(destination(input(seats, [], [sign * 4]), base, sign).status, 'end');
    assert.equal(destination(input([sign * 2]), base, sign).status, 'blocked');
    assert.equal(destination(input([sign * 32]), base, sign).distance, sign * 32);
    assert.equal(destination(input([sign * 33]), base, sign).status, 'end');
    assert.equal(destination(input(seats), base, -sign).status, 'end');
  }
});

test('the display copies only a valid block ID, reuses the actor, and is removed by shears or break', () => {
  const events = {}, tasks = [];
  const handler = key => ({ subscribe(fn) { events[key] = fn; } });
  const system = { beforeEvents: { startup: handler('startup') }, run: fn => tasks.push(fn), runInterval() {} };
  const world = {
    beforeEvents: { playerInteractWithBlock: handler('use') },
    afterEvents: Object.fromEntries(['playerLeave', 'playerSpawn', 'playerDimensionChange', 'playerButtonInput']
      .map(k => [k, handler(k)])),
  };
  const types = { get: id => !['minecraft:apple', 'minecraft:shears'].includes(id) };
  const commands = [], actors = [];
  const dimension = {
    id: 'minecraft:overworld', heightRange: { min: -64, max: 320 },
    getBlock: () => block,
    getEntities: ({ type }) => actors.filter(a => a.typeId === type && a.isValid),
    spawnEntity(typeId, location) {
      const actor = {
        isValid: true, typeId, location, setDynamicProperty() {},
        remove() { this.isValid = false; },
        runCommand(cmd) { commands.push(cmd); return { successCount: 1 }; },
      };
      actors.push(actor);
      return actor;
    },
  };
  const block = { dimension, location: base, typeId: pad };
  let held;
  const player = {
    isValid: true, isSneaking: false, dimension,
    onScreenDisplay: { setActionBar() {} },
    getComponent: () => ({ getEquipment: () => held }),
  };
  const script = read('main.js').replace(/^import .*$/gm, '');
  Function('BlockTypes', 'EquipmentSlot', 'system', 'world', 'face', 'pad', 'destination', 'floorPoint', script)(
    types, { Mainhand: 'Mainhand' }, system, world, face, pad, destination, floorPoint);
  let hooks;
  events.startup({ blockComponentRegistry: { registerCustomComponent(id, receiver) { hooks = receiver; } } });
  function click(typeId, isFirstEvent = true) {
    held = { typeId, amount: 5, nameTag: 'private' };
    const event = { player, itemStack: held, block, isFirstEvent };
    events.use(event);
    while (tasks.length) tasks.shift()();
    assert.equal(held.amount, 5);
    return event.cancel;
  }
  assert.equal(click('minecraft:apple'), undefined);
  assert.equal(click(pad), undefined);
  player.isSneaking = true;
  assert.equal(click('bellhop:tile'), undefined);
  player.isSneaking = false;
  click('bellhop:tile', false);
  click('bad:id with whitespace');
  assert.deepEqual(commands, []);
  assert.equal(click('minecraft:diamond_block'), true);
  click('bellhop:tile');
  assert.equal(actors.length, 1);
  assert.deepEqual(commands, ['minecraft:diamond_block', 'bellhop:tile']
    .map(id => 'replaceitem entity @s slot.weapon.mainhand 0 ' + id + ' 1'));
  click('minecraft:shears');
  assert.equal(actors[0].isValid, false);
  click('bellhop:tile');
  hooks.onBreak({ block, dimension });
  assert.equal(actors[1].isValid, false);
});

test('sample the floor briefly, reject stale input and lock out a second hop during cooldown', () => {
  const events = {}, queue = [], intervals = [];
  const handler = key => ({ subscribe(fn) { events[key] = fn; } });
  const system = {
    beforeEvents: { startup: handler('startup') }, currentTick: 0,
    run: fn => queue.push(fn), runInterval: (fn, ticks) => intervals.push([fn, ticks]),
  };
  const floor = { x: 8.5, y: -59, z: 8.5 }, calls = [];
  const dimension = {
    id: 'minecraft:overworld', heightRange: { min: -64, max: 320 },
    getBlock: p => ({ typeId: [-60, -54, -48].includes(p.y) ? pad : 'minecraft:air' }),
  };
  const player = {
    id: 'local', dimension, isValid: true, location: floor, isOnGround: true,
    hasComponent: () => false, onScreenDisplay: { setActionBar() {} },
    tryTeleport(to, options) { calls.push([to, options]); this.location = to; return true; },
  };
  const world = {
    beforeEvents: { playerInteractWithBlock: handler('use') }, getAllPlayers: () => [player],
    afterEvents: Object.fromEntries(['playerLeave', 'playerSpawn', 'playerDimensionChange', 'playerButtonInput']
      .map(k => [k, handler(k)])),
  };
  const script = read('main.js').replace(/^import .*$/gm, '');
  const buttons = { Jump: 'Jump', Sneak: 'Sneak' };
  Function('ButtonState', 'InputButton', 'system', 'world', 'pad', 'destination', 'floorPoint', script)(
    { Pressed: 'Pressed' }, buttons, system, world, pad, destination, floorPoint);
  const sample = intervals.find(([, period]) => period === 1)[0];
  const fire = (tick, button = 'Jump', state = 'Pressed') => {
    system.currentTick = tick;
    events.playerButtonInput({ player, button, newButtonState: state });
    while (queue.length) queue.shift()();
  };
  sample();
  player.location = { ...floor, y: -58.247 };
  player.isOnGround = false;
  sample();
  fire(1, 'Jump', 'Released');
  fire(2, 'Use');
  fire(4);
  assert.deepEqual(calls, []);
  player.isOnGround = true;
  player.location = floor;
  sample();
  player.isOnGround = false;
  player.location = { ...floor, y: -58.247 };
  fire(6);
  assert.deepEqual(calls, [[{ ...floor, y: -53 }, { checkForBlocks: true, keepVelocity: false }]]);
  player.isOnGround = true;
  sample();
  fire(7);
  assert.equal(calls.length, 1);
  system.currentTick = 20;
  sample();
  events.playerDimensionChange({ player });
  fire(21);
  assert.equal(calls.length, 1);
  sample();
  fire(22, 'Sneak');
  assert.equal(calls.length, 2);
  assert.deepEqual(player.location, floor);
});

test('the packaged pair excludes the probe actor and lab commands', () => {
  const temp = mkdtempSync(join(tmpdir(), 'bellhop-check-'));
  try {
    const demo = join(temp, 'demo'), lab = join(temp, 'lab');
    execFileSync(process.execPath, [join(root, 'build.mjs'), demo]);
    execFileSync(process.execPath, [join(root, 'build.mjs'), lab, 'lab']);
    const probe = (side, file, type) => JSON.parse(readFileSync(join(lab, side, file)))[type].description;
    const bp = probe('behavior_packs', 'BellhopLabBP/entities/probe.json', 'minecraft:entity');
    const rp = probe('resource_packs', 'BellhopLabRP/entity/probe.entity.json', 'minecraft:client_entity');
    const code = read('../../../src/examples/BellhopZoom.mdx');
    const fragments = [...code.matchAll(/```json\s+([\s\S]*?)```/g)].map(match => JSON.parse(match[1]));
    assert.deepEqual(fragments, [
      { properties: bp.properties },
      { enable_attachables: true, held_item_scale: rp.held_item_scale },
    ]);
    assert.equal(bp.properties['bellhop:zoom'].client_sync, true);
    assert.equal(bp.properties['bellhop:zoom'].default, 0.5);
    assert.match(code, /actor\.setProperty\('bellhop:zoom', 1\.375\)/);
    const bytes = readFileSync(join(demo, 'Bellhop.mcaddon'));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), report.sha256);
    const files = unzipSync(bytes);
    assert.deepEqual(Object.keys(files).sort(), ['BellhopBP.mcpack', 'BellhopRP.mcpack']);
    for (const [side, label] of [['behavior_packs', 'BP'], ['resource_packs', 'RP']]) {
      const pack = unzipSync(files['Bellhop' + label + '.mcpack']);
      const get = name => JSON.parse(Buffer.from(pack[name]));
      for (const [name, buf] of Object.entries(pack)) {
        assert.doesNotMatch(name, /probe|lab/i);
        assert.deepEqual(Buffer.from(buf), readFileSync(join(demo, side, 'Bellhop' + label, name)));
        if (name === 'manifest.json') continue;
        if (name === 'scripts/main.js') {
          assert.doesNotMatch(Buffer.from(buf).toString(), /scriptevent|clearAll|setGameMode|\.setType|\.setItem/);
          continue;
        }
        assert.deepEqual(Buffer.from(buf), readFileSync(join(lab, side, 'BellhopLab' + label, name)));
      }
      if (label === 'BP') {
        const man = get('manifest.json');
        assert.equal(man.dependencies[1].version, '2.12.0');
        const { components: c, description } = get('entities/face.json')['minecraft:entity'];
        assert.equal(description.is_summonable, true);
        assert.equal(c['minecraft:equipment'].slot_drop_chance[0].drop_chance, 0);
        assert.equal(c['minecraft:physics'].has_gravity, false);
        assert.equal(get('blocks/pad.json')['minecraft:block'].components['minecraft:collision_box'], true);
      } else {
        assert.equal(get('entity/face.entity.json')['minecraft:client_entity'].description.held_item_scale, 2.678);
        const model = get('models/entity/face.geo.json')['minecraft:geometry'][0];
        assert.deepEqual(model.bones.find(b => b.name === 'rightItem').pivot, [4, 9, -4]);
        assert.deepEqual(model.bones.find(b => b.name === 'rightArm').rotation, [0, 90, 0]);
      }
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

test('recalculate both diamond silhouettes and the corrected height from the captured PNGs', () => {
  for (const [name, left] of Object.entries(report.ruler)) {
    const bytes = readFileSync(new URL(name + '.png', folder));
    assert.equal(bytes.readUInt32BE(16), 1700);
    assert.equal(bytes.readUInt32BE(20), 380);
    assert.deepEqual(measure(name), { left, right: report.reference }, name);
  }
  assert.deepEqual(captures.map(name => report.ruler[name][2]), [46, 92, 186, 256, 69, 69, 69, 186]);
  assert.deepEqual(report.zoomCrop.map(r => r[2]), [0.25, 0.5, 1, 1.375, 0, -0.5, Math.fround(1 / 2.678), 1]);
  for (const row of report.zoomCrop) assert.deepEqual(row[3], report.camera.left);
  const { oldHeight, newHeight, sameHeight } = report.ruler;
  assert.equal(sameHeight[1] - oldHeight[1], 10);
  assert.equal(sameHeight[1] - newHeight[1], 1);
  const digest = id => createHash('sha256').update(readFileSync(new URL(id + '.png', folder))).digest('hex');
  for (const [a, b] of [['whole', 'again'], ['zero', 'negative'], ['zero', 'unit'], ['libraryBase', 'shorn']]) {
    assert.equal(digest(a), digest(b), a + ' and ' + b);
  }
  assert.notEqual(digest('disguise'), digest('libraryBase'));
  assert.notEqual(digest('disguise'), digest('crossGrain'));
});

test('the game log preserves the held stack and removes the disguise on reset and break', () => {
  const reads = report.paintD.filter(r => r[1] === 'read');
  assert.deepEqual(reads.map(r => r[6].map(a => a[1])),
    [['minecraft:diamond_block'], ['bellhop:tile'], [], ['minecraft:bookshelf'], ['bellhop:tile']]);
  for (const row of [...reads, report.resumeD.at(-1)]) {
    assert.equal(row[2], 'Survival');
    assert.equal(row[5], pad);
    assert.deepEqual(row[7], report.fitD[0][7]);
  }
  assert.deepEqual(report.resumeD.at(-1)[6], reads.at(-1)[6]);
  assert.deepEqual(report.breakD[0].slice(1), ['break', [8, -60, 8]]);
  assert.deepEqual(report.breakD.at(-1).slice(5, 7), ['minecraft:air', []]);
});

test('sample real input, arrival and the obstructed headroom control separately', () => {
  const presses = report.flightD.filter(r => r[1] === 'input' && r[3] === 'Pressed');
  const arrival = report.flightD.filter(r => r[1] === 't21');
  assert.deepEqual(presses.map(r => r[2]), ['Jump', 'Jump', 'Sneak', 'Sneak']);
  assert.deepEqual(presses.map(r => r[5]), [false, false, true, true]);
  assert.deepEqual(arrival.map(r => r[2][1]), [-53, -47, -53, -59]);
  arrival.forEach((row, i) => {
    assert.equal(row[0] - presses[i][0], 21);
    assert.equal(row[3], true);
    assert.deepEqual(row[4], [0, 0, 0]);
  });
  assert.deepEqual(report.allC.filter(r => r[1] === 't21').map(r => r[2][1]),
    [-59, -52.58, -47, -47, -53, -59, -59]);
});

test('the ordinary pack used two crafted landings and two opposing position checks per input', () => {
  assert.deepEqual(report.demo.commands, [-60, -54].map(y => '[command ok] commands.testforblock.success (8, ' + y + ', 8)'));
  const checks = [];
  for (const [button, arrival] of [['start', -59], ['jump', -53], ['sneak', -59]]) {
    for (const y of [-59, -53]) {
      checks.push([button, 'testfor @s[x=8.5,y=' + y + ',z=8.5,r=0.3]',
        y === arrival ? '[command ok] commands.testfor.success' : '[command error] commands.generic.noTargetMatch']);
    }
  }
  assert.deepEqual(report.ride, checks);
});
