import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/routebox/build.mjs';

const source = new URL('../trials/addon-runtime/routebox/route.js', import.meta.url);
const { pulse } = await import('data:text/javascript;base64,' + readFileSync(source).toString('base64'));
const log = JSON.parse(readFileSync(new URL('../trials/addon-runtime/results/routebox.json', import.meta.url)));
const counts = row => row[4].map(([,items]) => items.reduce((n,item) => n + item[2],0));

test('Routebox guide and lab share routing, without the lab in the guide', t => {
  const root = mkdtempSync(join(tmpdir(), 'routebox-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const mode of ['guide','lab']) build(mode,join(root,mode));
  const files = unzipSync(readFileSync(join(root,'guide','Routebox.mcpack')));
  assert.deepEqual(Object.keys(files).sort(), ['manifest.json','scripts/main.js','scripts/route.js']);
  assert.equal(JSON.parse(Buffer.from(files['manifest.json'])).dependencies[0].version,'2.12.0');
  assert.deepEqual(Buffer.from(files['scripts/route.js']),readFileSync(join(root,'lab','behavior_packs/routebox/scripts/route.js')));
  assert.doesNotMatch(Buffer.from(files['scripts/main.js']).toString(),/routebox:lab|clearAll|setType/);
});

test('Each routed pulse conserves the multiset of named batches', () => {
  assert.equal(log.lab.length,53);
  assert.equal(log.repeat.length,21);
  const expected = { even:[0,19,31], leftFull:[0,0,50], full:[50,0,0], loop:[0,19,31], cut:[0,21,29], partial:[50,10,0] };
  const batches = inventories => inventories.flatMap(([,items]) => items.map(a => a.slice(1).join(':'))).sort();
  for (const [name,totals] of Object.entries(expected)) {
    const [initial,...rows] = log.lab.filter(r => r[0] === name);
    assert.equal(initial[1],'before');
    assert.equal(rows.length,7);
    for (const row of rows) assert.deepEqual(batches(row[4]),batches(initial[2]));
    assert.deepEqual(counts(rows.at(-1)),totals);
    const repeat = log.repeat.filter(r => r[0] === name && Number.isInteger(r[1]));
    if (name === 'cut' || name === 'loop') {
      assert.equal(repeat.length,7);
      assert.deepEqual(repeat.map(x=>x.slice(3)), rows.map(x=>x.slice(3)));
    }
  }
  assert.deepEqual(log.lab.find(r => r[0] === 'cut' && r[1] === 3)[3].status,'cut');
  assert.deepEqual(log.guide.applesAfter,[[],[1,5,13],[2,8,21]]);
  assert.deepEqual(log.guide.breadInputAtCut,[null,7]);
  assert.deepEqual(log.guide.breadLeftAfterRetry,[4,7]);
});

test('Bypassing the empty-slot check loses the old contents from the two inventories', () => {
  for (const name of ['same','occupied']) {
    const [before,after] = log.lab.filter(r=>r[0] === name);
    assert.equal(before[2][1][1][0][1],name === 'same' ? 'apple' : 'bread');
    assert.deepEqual(counts(after),[49,1,0]);
    assert.deepEqual(after[4][1][1],[[0,'apple',1,'Batch 1']]);
    if (name === 'occupied') assert.deepEqual(log.repeat.at(-2).slice(3),after.slice(3));
  }
});

function fixture(n) {
  const cells = new Map();
  const dimension = { getBlock: p => cells.get(p.x + ',' + p.z) ?? { typeId:'minecraft:air' } };
  const put = (x,z,id) => {
    const block = { dimension, location:{x,y:0,z}, typeId:'minecraft:' + id };
    cells.set(x + ',' + z,block);
    return block;
  };
  function chest(x,base) {
    const block = put(x,0,'chest');
    const c = {
      size:27, isValid:true, items:[],
      getItem(i) { return this.items[i]; },
      moveItem(i,j,to) {
        assert.equal(to.getItem(j),undefined);
        to.items[j] = this.items[i];
        delete this.items[i];
      },
    };
    block.below = () => ({ typeId:'minecraft:' + base });
    block.getComponent = () => ({ container:c });
    return { block,c };
  }
  for (let x=1;x<=n;x++) put(x,0,'gold_block');
  const input = chest(0,'iron_block');
  input.c.items[1] = 'item';
  const out = chest(n+1,'emerald_block');
  return { input,out,put };
}

test('Route cap applies to distinct gold blocks, excluding the input', () => {
  const { input,out } = fixture(64);
  out.c.items[0] = 'reserved';
  assert.equal(pulse(input.block).status,'sent');
  assert.deepEqual(out.c.items,['reserved','item']);
  const long = fixture(65);
  assert.equal(pulse(long.input.block).status,'limit');
  assert.equal(long.input.c.items[1],'item');
});

test('Disconnection, double chests and missing cells stop before a move', () => {
  const { input,out,put } = fixture(2);
  out.c.size = 54;
  assert.equal(pulse(input.block).status,'cut');
  out.c.size = 27;
  put(1,0,'air');
  assert.equal(pulse(input.block).status,'cut');
  input.block.dimension.getBlock = () => undefined;
  assert.equal(pulse(input.block).status,'unloaded');
  assert.equal(input.c.items[1],'item');
  assert.equal(out.c.items.length,0);
});

test('Routebox screenshots are original PNG frames', () => {
  for (const name of ['path','loop','loop-left','loop-right','occupied','guide-in','guide-send','guide-done','guide-empty','guide-cut','guide-hold','guide-retry','guide-end','guide-left','guide-right']) {
    const data = readFileSync(new URL('../static/img/rendering/routebox/' + name + '.png',import.meta.url));
    assert.equal(data.toString('ascii',1,4),'PNG');
    assert.ok(data.readUInt32BE(16)>=880);
  }
});
