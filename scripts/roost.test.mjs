import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { actor, model } from '../trials/addon-runtime/loft-box.mjs';
import { build } from '../trials/addon-runtime/roost/build.mjs';
import { measure } from '../trials/addon-runtime/roost/measure.mjs';

const root = 'trials/addon-runtime/';
const read = (path) => readFileSync(path, 'utf8').replaceAll('\r', '');
const data = JSON.parse(read(root + 'results/roost.json'));
const log = read(root + 'results/roost-content.txt')
  .trim()
  .split('\n');
const records = log.filter((s) => s.includes('AW roost ')).map((s) => JSON.parse(s.split('AW roost ')[1]));
const { lab, pilot, guide, repeat } = data.runs;
const packetByName = (run, name) => run.packets.filter((p) => p.name === name);
const requests = (run) => packetByName(run, 'ModalFormRequest');

test('Roost pairs the first outgoing close per window with script ticks and mode, including manual controls', () => {
  assert.equal(log.length, data.logLines[0] + data.logLines[1]);
  assert.equal(records.length, 58);
  assert.equal(
    log.filter((q) => q.includes('[error]') || (q.includes('[warning]') && !q.includes('AW roost '))).length,
    0,
  );
  assert.equal(
    log.filter((q) => q.includes('promoted [@minecraft/server-ui] from [2.0.0] to [2.4.0]')).length,
    4,
  );
  const ms = [],
    ticks = [],
    manual = [];
  for (const run of Object.values(data.runs)) {
    assert.equal(run.windows.length, packetByName(run, 'ContainerOpen').length);
    for (const w of run.windows) {
      const open = run.packets.find((p) => p.packet === w.open);
      assert.equal(open.name, 'ContainerOpen');
      assert.equal(open.container, 0);
      const close = run.packets.filter(
        (p) => p.name === 'ContainerClose' && p.window === open.window && p.packet > open.packet,
      );
      assert.equal(close.length, 2);
      assert.equal(close[0].packet, w.firstClose);
      assert.equal(close[0].serverSide, false);
      assert.equal(close[0].ms - open.ms, w.elapsedMs);
      const auto = w.end === 'automatic';
      assert.deepEqual(open.position, [0, auto ? 64 : 67, 0]);
      assert.equal(w.screen, auto ? 'hud_screen' : 'small_chest_screen');
      if (auto) ms.push(w.elapsedMs);
      else manual.push(w.eventTicks);
      const rows = records.filter((e) => e.trial === w.trial);
      if (run.kit === 'guide') {
        assert.equal(w.eventTicks, undefined);
        assert.equal(rows.length, 0);
        continue;
      }
      const [seat, a, b, end] = rows;
      assert.ok(seat.ok);
      assert.equal(seat.tower, auto ? 'roost:fixed' : 'roost:raised');
      assert.deepEqual(seat.feet, [0.5, 68.9, 2.8]);
      assert.deepEqual(seat.head, [0.5, 70.42, 2.8]);
      assert.deepEqual(seat.base, [0.5, auto ? 64 : 67, 0.5]);
      assert.deepEqual(
        [a.type, b.type, end.type],
        ['containerOpen', 'containerClose', auto ? 'automatic' : 'manual'],
      );
      assert.ok([a, b].every((q) => q.riding && q.mode === w.mode && q.source === 'minecraft:player'));
      assert.equal(b.tick - a.tick, w.eventTicks);
      if (auto) ticks.push(w.eventTicks);
    }
  }
  assert.deepEqual(
    ms.sort((a, b) => a - b),
    [477, 479, 483, 491, 502, 502, 506, 527],
  );
  assert.deepEqual(
    ticks.sort((a, b) => a - b),
    [9, 10, 10, 10, 10, 10],
  );
  assert.deepEqual(manual, [258, 95]);
  assert.equal(records.filter((e) => e.type === 'containerOpen').length, 8);
  assert.equal(records.filter((e) => e.type === 'containerClose').length, 8);
});
test('Roost forms offer the recorded stacks and suppress stale, dismounted, canceled and full transfers', () => {
  for (const run of Object.values(data.runs)) {
    const forms = requests(run),
      replies = packetByName(run, 'ModalFormResponse');
    assert.equal(forms.length, replies.length);
    for (const [i, form] of forms.entries()) {
      assert.equal(replies[i].window, form.window);
      assert.ok(replies[i].ms > form.ms);
      if (form.capture) assert.ok(data.images[form.capture]);
      assert.ok(
        !run.packets.some(
          (row) =>
            row.packet > form.packet && row.packet < replies[i].packet && row.name.startsWith('Container'),
        ),
      );
    }
  }
  assert.deepEqual(
    [lab, pilot, guide, repeat].map((r) => requests(r).length),
    [6, 2, 8, 2],
  );
  assert.equal(packetByName(lab, 'ModalFormResponse')[0].ms - requests(lab)[0].ms, 18476);
  const offers = records.filter((q) => q.type === 'offered');
  const results = records.filter((q) => ['moved', 'changed', 'cancel', 'full'].includes(q.type));
  assert.deepEqual(
    results.map((q) => q.type),
    ['moved', 'moved', 'changed', 'changed', 'cancel', 'full', 'moved', 'moved'],
  );
  assert.deepEqual(
    results.map((q) => q.apples),
    [
      [0, 7],
      [7, 0],
      [6, 0],
      [6, 0],
      [7, 0],
      [7, 0],
      [0, 7],
      [7, 0],
    ],
  );
  assert.deepEqual(
    results.map((q, i) => q.tick - offers[i].tick),
    [370, 166, 97, 104, 216, 98, 69, 69],
  );
  const forms = [...requests(lab), ...requests(repeat)];
  for (const [i, q] of offers.entries()) {
    const take = q.apples[0] > 0;
    assert.deepEqual(forms[i].buttons, [
      [take ? 'take' : 'store', 'apple', take ? q.apples[0] : q.apples[1], take ? 1 : 2],
    ]);
  }
  for (const [i, action] of [
    [2, 'stale'],
    [3, 'leave'],
    [5, 'fill'],
  ]) {
    const change = records.find((q) => q.type === action);
    assert.ok(offers[i].tick < change.tick && change.tick < results[i].tick);
    assert.deepEqual(results[i].apples, change.apples);
  }
  assert.equal(results[3].riding, false);
  assert.equal(results[4].reason, 'UserClosed');
  assert.equal(offers[5].via, 'command');
  const rows = requests(guide).map((q) => q.buttons);
  assert.deepEqual(rows[0], [
    ['take', 'apple', 7, 1],
    ['store', 'bread', 3, 2],
  ]);
  assert.deepEqual(rows[1], [
    ['store', 'bread', 3, 2],
    ['store', 'apple', 7, 3],
  ]);
  assert.deepEqual(rows[2], rows[0]);
  assert.deepEqual(rows[3], rows[1]);
  assert.deepEqual(rows[4], rows[5]);
  assert.deepEqual(rows[6], [
    ['take', 'bread', 3, 1],
    ['take', 'apple', 7, 2],
  ]);
  assert.deepEqual(rows[7], [
    ['take', 'apple', 7, 2],
    ['store', 'bread', 3, 2],
  ]);
});
test('Roost screenshots retain the corrected key and the relocated apples', () => {
  const images = measure();
  assert.deepEqual(images, data.images);
  assert.equal(Object.keys(images).length, 16);
  assert.deepEqual(images['lab-raised-survival'], images['lab-raised-creative']);
  assert.deepEqual(images['guide-key'].key, [19, 238, 255]);
  assert.notDeepEqual(images['pilot-missing'].key, images['guide-key'].key);
  assert.ok(images['guide-carrying'].hotbar3[0] > 200 && images['guide-key'].hotbar3[0] < 100);
  assert.ok(images['guide-take'].first[1] < 50 && images['guide-take'].second[1] > 100);
  assert.ok(images['guide-store'].first[1] > 100 && images['guide-store'].second[1] < 50);
});
test('Roost ZIP contains the measured BP/RP files and only lab has setup commands', (t) => {
  const tmp = mkdtempSync(join(tmpdir(), 'roost-'));
  t.after(() => rmSync(tmp, { recursive: true, force: true }));
  const bundles = [];
  for (const [name, run] of Object.entries(data.runs)) {
    const folder = join(tmp, name),
      kit = run.kit;
    build(kit, folder, run.initialIcon);
    const bytes = readFileSync(join(folder, 'roost-' + kit + '.mcaddon'));
    assert.equal(bytes.subarray(0, 4).toString('hex'), '504b0304');
    const zip = unzipSync(bytes);
    assert.equal(Object.keys(zip).length, run.entries);
    for (const [path, buf] of Object.entries(zip)) {
      const relative = path
        .replace(/^BP\//, 'behavior_packs/roost/')
        .replace(/^RP\//, 'resource_packs/roost/');
      assert.deepEqual(readFileSync(join(folder, relative)), Buffer.from(buf));
    }
    const get = (key) => Buffer.from(zip[key]).toString('utf8'),
      json = (key) => JSON.parse(get(key));
    const bp = json('BP/manifest.json');
    assert.equal(bp.dependencies[0].uuid, json('RP/manifest.json').header.uuid);
    assert.deepEqual(bp.dependencies.slice(1), [
      { module_name: '@minecraft/server', version: data.manifest.server },
      { module_name: '@minecraft/server-ui', version: data.manifest.serverUI },
    ]);
    assert.equal(log.filter((q) => q.includes(bp.header.uuid)).length, 2);
    const entity = json('BP/entities/fixed.json')['minecraft:entity'],
      base = actor('fixed')['minecraft:entity'];
    assert.equal(entity.description.identifier, 'roost:fixed');
    for (const key of [
      'minecraft:inventory',
      'minecraft:rideable',
      'minecraft:physics',
      'minecraft:collision_box',
    ])
      assert.deepEqual(entity.components[key], base.components[key]);
    assert.deepEqual(
      json('RP/models/entity/fixed.geo.json')['minecraft:geometry'][0].bones,
      model('fixed')['minecraft:geometry'][0].bones,
    );
    if (kit === 'guide') {
      assert.deepEqual(
        Object.keys(zip).filter((q) => q.startsWith('BP/entities/')),
        ['BP/entities/fixed.json'],
      );
      const js = Object.keys(zip)
        .filter((q) => q.endsWith('.js'))
        .map(get)
        .join('\n');
      assert.doesNotMatch(js, /runCommand|setItem\(|setGameMode|spawnEntity|teleport|roost:lab|AW roost/);
      assert.equal(js.match(/\.moveItem\(/g).length, 1);
    }
    const icon = json('BP/items/key.json')['minecraft:item'].components['minecraft:icon'];
    if (!run.initialIcon) {
      assert.equal(icon, 'roost_cargo_key');
      const path = json('RP/textures/item_texture.json').texture_data[icon].textures;
      assert.equal(Buffer.from(zip['RP/' + path + '.png']).toString('hex', 0, 8), '89504e470d0a1a0a');
    } else assert.equal(icon, 'tripwire_hook');
    bundles.push([get('BP/scripts/menu.js'), get('BP/scripts/cargo.js')]);
  }
  assert.ok(bundles.every((pair) => pair[0] === bundles[0][0] && pair[1] === bundles[0][1]));
  const example = read('src/examples/RoostCargo.mdx');
  assert.match(example, /slot\.inventory 0 apple 7/);
  assert.match(example, /bread 3/);
  for (const prefix of ['docs/', 'i18n/en/docusaurus-plugin-content-docs/current/']) {
    const doc = read(prefix + 'design/invui/entity-inventory-ui.mdx');
    assert.ok(doc.includes('<RoostCargo />') && doc.includes('roost-content.txt'));
  }
});
test('Roost skips restricted items and checks the selected stack again before using a free slot', () => {
  const script = read(root + 'roost/cargo.js').replaceAll('export ', '');
  const { choices, moveStack } = runInNewContext(script + '\n({choices,moveStack})');
  const apple = {
    typeId: 'minecraft:apple',
    amount: 7,
    lockMode: 'none',
    getLore: () => [],
    getDynamicPropertyIds: () => [],
    isStackableWith: () => true,
  };
  const slots = (items) => ({
    size: items.length,
    items,
    getItem: (i) => items[i],
    moveItem(i, j, target) {
      assert.equal(target.getItem(j), undefined);
      target.items[j] = items[i];
      items[i] = undefined;
    },
  });
  const cargo = slots([apple]),
    bag = slots([{ typeId: 'roost:key' }, undefined]);
  const [row] = choices(cargo, bag);
  for (const changed of [
    { typeId: 'minecraft:bread' },
    { amount: 6 },
    { isStackableWith: () => false },
    { nameTag: 'x' },
    { keepOnDeath: true },
    { getLore: () => ['x'] },
    { getDynamicPropertyIds: () => ['x'] },
    { lockMode: 'slot' },
    { lockMode: 'inventory' },
  ]) {
    cargo.items[0] = { ...apple, ...changed };
    assert.equal(moveStack(row, cargo, bag), 'changed');
    assert.equal(bag.getItem(1), undefined);
  }
  cargo.items[0] = apple;
  assert.equal(moveStack(row, cargo, slots([apple])), 'full');
  assert.equal(moveStack(row, cargo, bag), 'moved');
  assert.equal(bag.getItem(1), apple);
  assert.equal(moveStack(row, cargo, bag), 'changed');
  const [back] = choices(cargo, bag);
  assert.equal(moveStack(back, cargo, bag), 'moved');
  assert.equal(cargo.getItem(0), apple);
});
test('Roost drops overlapping requests, rejects switching to another tower and releases the lock', async () => {
  const code =
    read(root + 'roost/cargo.js') +
    '\n' +
    read(root + 'roost/menu.js')
      .split('\n')
      .filter((q) => !q.startsWith('import '))
      .join('\n');
  let onUse,
    respond,
    shown = 0,
    moves = 0;
  class ActionFormData {
    title() {
      return this;
    }
    body() {
      return this;
    }
    button() {
      return this;
    }
    show() {
      shown++;
      return new Promise((resolve) => {
        respond = resolve;
      });
    }
  }
  let job;
  const system = {
    run: (fn) => {
      job = fn();
    },
    beforeEvents: {
      startup: {
        subscribe: (fn) =>
          fn({
            itemComponentRegistry: {
              registerCustomComponent: (_key, c) => {
                onUse = c.onUse;
              },
            },
          }),
      },
    },
    afterEvents: { scriptEventReceive: { subscribe() {} } },
  };
  const stack = {
    typeId: 'minecraft:apple',
    amount: 7,
    lockMode: 'none',
    getLore: () => [],
    getDynamicPropertyIds: () => [],
    isStackableWith: () => true,
  };
  const cargo = {
    size: 1,
    isValid: true,
    getItem: () => stack,
    moveItem: () => {
      moves++;
    },
  };
  const bag = { size: 1, isValid: true, getItem: () => undefined };
  const mount = (id) => ({
    id,
    typeId: 'roost:fixed',
    isValid: true,
    getComponent: () => ({ container: cargo }),
  });
  let current = mount('one');
  const messages = [];
  const p = {
    id: 'player',
    isValid: true,
    sendMessage: (r) => messages.push(r.translate),
    getComponent: (k) => (k === 'minecraft:riding' ? { entityRidingOn: current } : { container: bag }),
  };
  runInNewContext(code.replaceAll('export ', '') + '\nregister();', { ActionFormData, system });
  function use() {
    onUse({ source: p });
    return job;
  }
  const first = use();
  await use();
  assert.equal(shown, 1);
  current = mount('two');
  respond({ selection: 0 });
  await first;
  assert.equal(moves, 0);
  assert.deepEqual(messages, ['roost.changed']);
  const second = use();
  respond({ selection: 0 });
  await second;
  assert.equal(shown, 2);
  assert.equal(moves, 1);
  assert.deepEqual(messages, ['roost.changed', 'roost.moved']);
});
