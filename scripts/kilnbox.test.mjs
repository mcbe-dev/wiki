import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { unzipSync } from 'fflate';
import { build, files } from '../trials/addon-runtime/kilnbox/build.mjs';

const root = 'trials/addon-runtime/';
const code = readFileSync(root + 'kilnbox/step.js');
const { step } = await import('data:text/javascript;base64,' + code.toString('base64'));
const create = (typeId, amount = 1, label = '') => ({
  typeId, amount, label, maxAmount: 64,
  isStackableWith(other) { return this.typeId === other.typeId && this.label === other.label; },
});
const clay = 'minecraft:clay_ball', stick = 'minecraft:stick', sand = 'minecraft:sand';
const brick = 'minecraft:brick', glass = 'minecraft:glass';
const setup = (a, b, c) => {
  const items = [a,b,c], state = { work: 0, heat: 0, input: '' };
  const box = {
    getItem(i) { assert.ok(i < 3); return items[i] && { ...items[i] }; },
    setItem(i, item) { assert.ok(i < 3); items[i] = item; },
  };
  function run(n) {
    let result;
    for (let i=0; i<n; i++) result = step(box, state, create);
    return result;
  }
  return { items, state, run };
};

test('Kilnbox checks output space, type and stack compatibility before spending fuel', () => {
  for (const output of [create(brick, 64), create(glass), create(brick, 2, 'keepsake')]) {
    const { items, state, run } = setup(create(clay), create(stick), output);
    assert.equal(run(31), 'blocked');
    assert.equal(items[1].amount, 1);
    assert.equal(state.heat, 0);
    assert.equal(items[2], output);
    items[2] = create(brick,63);
    assert.equal(run(20), 'done');
    assert.equal(items[2].amount, 64);
    assert.equal(items[0], undefined);
    assert.equal(state.heat, 10);
  }
});

test('Kilnbox gives products at the right boundaries without touching meter slots', () => {
  for (const [id, amount, fuel, out, cost] of [[clay,3,2,brick,20],[sand,4,1,glass,10]]) {
    const { items, state, run } = setup(create(id,amount),create(stick,fuel));
    assert.equal(run(cost-1), 'burn');
    assert.equal(items[2], undefined);
    assert.equal(run(1), 'done');
    assert.equal(run(cost*2), 'done');
    assert.equal(items[2].typeId, out);
    assert.equal(items[2].amount, 3);
    assert.equal(items[0]?.amount ?? 0, amount - 3);
    assert.equal(state.heat, 0);
    assert.equal(run(1), id === clay ? 'idle' : 'cold');
  }
});

test('Kilnbox holds heat across removal and never transfers work credit between recipes', () => {
  const { items, state, run } = setup(create(clay,3), create(stick,2));
  run(13);
  items[0] = undefined;
  assert.equal(run(40), 'idle');
  assert.deepEqual(state, { work:0, heat:17, input:'' });
  items[0] = create(clay,3);
  assert.equal(run(60), 'cold');
  assert.equal(state.work,7);
  assert.equal(items[2].amount,2);
  items[0] = create(sand);
  assert.equal(run(1),'blocked');
  assert.equal(state.work,0);
  items[2] = undefined;
  items[1] = create(stick, 1, 'saved');
  assert.equal(run(1),'cold');
});

test('Kilnbox checksums of archive entries match generated world files', t => {
  const temp = mkdtempSync(join(tmpdir(),'kilnbox-'));
  t.after(() => rmSync(temp,{recursive:true,force:true}));
  const out = join(temp,'kit');
  build(out);
  const addon = unzipSync(readFileSync(join(out,'Kilnbox.mcaddon')));
  for (const [kind, tree] of Object.entries(files())) {
    const contents = unzipSync(addon[kind + '.mcpack']);
    assert.deepEqual(Object.keys(contents).sort(),Object.keys(tree).sort());
    for (const [key, value] of Object.entries(contents)) {
      assert.deepEqual(Buffer.from(value),readFileSync(join(out,kind,'kilnbox',key)));
    }
  }
  assert.equal(files().behavior_packs['scripts/main.js'],files(false).behavior_packs['scripts/main.js']);
  const ui = filtered => JSON.stringify(files(filtered).resource_packs['ui/chest_screen.json']);
  assert.match(ui(true),/#item_durability_total_amount = 20/);
  assert.match(ui(true),/#item_durability_total_amount = 30/);
  assert.doesNotMatch(ui(false),/#item_durability_total_amount = 20/);
});

test('Kilnbox recorded server samples match both meters except when the player replaces them', () => {
  const report = JSON.parse(readFileSync(root+'results/kilnbox.json'));
  const seen = new Map();
  for (const group of [report.unfiltered, report.guide]) {
    let before = 0;
    for (const [id, tick, input, work, heat, slots] of group) {
      assert.ok(tick > before && !seen.has(id));
      before = tick;
      seen.set(id,[work,heat,slots]);
      if (slots[3]?.[0] === 'aw:kiln_work') assert.equal(20-slots[3][2], work*(input===sand ? 2:1));
      assert.equal(30-slots[4][2], heat);
    }
  }
  assert.equal(seen.size,29);
  assert.deepEqual(seen.get('beforeQuit'),seen.get('rejoin'));
  assert.equal(seen.get('finished')[1],17);
  assert.equal(seen.get('finished')[2][2][1],64);
  assert.deepEqual(seen.get('foreign')[2][3],seen.get('protect')[2][3]);
  assert.equal(seen.get('machine1')[2][2][1],3);
  assert.equal(seen.get('secondDone')[2][2][1],4);
  const dir = 'static/img/design/addon-runtime/kilnbox/';
  for (const file of readdirSync(dir)) {
    const png = readFileSync(dir+file);
    assert.equal(png.toString('ascii',1,4),'PNG');
    assert.ok(png.readUInt32BE(16)>=880);
  }
});
