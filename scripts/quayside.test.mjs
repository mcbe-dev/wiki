import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build, content, definitions, scroll } from '../trials/addon-runtime/quayside.mjs';

const file = key => readFileSync(new URL('../' + key, import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { runs, stock, contentLog, demoPack, sha256 } = JSON.parse(file('trials/addon-runtime/results/quayside.json'));
const byImage = new Map(runs.map(row => [row.image, row]));
const at = tag => byImage.get(tag);
const demo = definitions(false);

test('The documented stack matches the demo, including auto height on both levels', () => {
  const example = JSON.parse(file('src/examples/Quayside.mdx').toString().split('\n').slice(1,-2).join('\n'));
  assert.deepEqual(example.quay_content_stack, demo.quay_content_stack);
  const control = example['quay_scroll@common.scrolling_panel'];
  const actual = scroll('stack');
  for (const key in control) assert.deepEqual(control[key], actual[key]);
  assert.deepEqual(control.size, [170,80]);
  const list = content('stack').controls[0].quay_list;
  assert.deepEqual([list.size[1], content('stack').size[1]], ['100%c','100%c']);
  assert.equal(list.bindings[0].binding_name, '#form_button_contents');
  assert.equal(content('grid').controls[0].quay_list.bindings[0].binding_name, '#form_button_length');
  assert.equal(demo['quay_row@common.button'].bindings[0].binding_type, 'collection_details');
  assert.equal(demo['quay_row@common.button'].$pressed_button_name, 'button.form_button_click');
  assert.deepEqual(Object.keys(demo.quay_router.property_bag), ['#Quayside','#Quayside empty']);
  const empty = demo.quay_window_empty.controls.find(item => item.empty);
  assert.equal(empty.empty.text, 'No departures');
  assert.ok(!JSON.stringify(content('stack')).includes('No departures'));
  assert.ok(!demo.quay_content_grid);
});

test('Empty grid, stack, fixed wrappers and both viewport boundaries stay distinct', () => {
  for (const [id, viewport, extent, list, travel] of [
    ['bay',48,80,80,32], ['pier',48,0,0,0],
    ['grid',319,80,80,0], ['stack',319,0,0,0],
    ['blank',319,639,null,319], ['fixed',319,639,80,319], ['tower',319,639,0,319],
    ['exact',319,319,80,0], ['step',319,323,80,4],
  ]) {
    const x = at(id + '-0');
    assert.deepEqual([x.buttons,x.elements,x.view[3],x.content[3],x.list?.[3] ?? null,x.travel],
      [0,'null',viewport,extent,list,travel], id);
    assert.equal(scroll(id).size[1], viewport === 48 ? 12 : 80);
    assert.equal(content(id).size[1], ({blank:160,fixed:160,tower:160,exact:80,step:81})[id] ?? '100%c');
  }
  const single = at('step-0');
  assert.equal(single.thumb[3], single.view[3]);
  assert.equal(single.afterThumbY, single.thumb[1]);
  assert.equal(content('pad').controls[0].reserve.size[1], 8);
  assert.equal(at('pad-4').travel, 32);
  for (const k of ['fixed-4','tower-4']) assert.equal(at(k).travel, 319);
});

test('A shortened form resets its height and the last button keeps its response index', () => {
  for (const type of ['grid','stack']) {
    const rows = runs.filter(row => row.trial === 'trace' && row.cmd.startsWith(type+' ') && row.form >= 10);
    assert.deepEqual(rows.map(r => r.buttons), [12,4,3,0,5]);
    assert.deepEqual(rows.map(r => r.travel), [638,0,0,0,80]);
    assert.deepEqual(rows.map(r => r.result), [11,'UserClosed','UserClosed','UserClosed',4]);
  }
  assert.deepEqual(at('grid-12').rows, [6,5]);
  assert.deepEqual(at('stack-12').rows, [12,12]);
  for (const tag of ['empty','fit','all']) {
    const signature = x => [x.view,x.content,x.travel,x.result];
    assert.deepEqual(signature(at(tag)), signature(at(tag + '-pocket')));
  }
  assert.equal(stock.value, 1);
  assert.equal(at('more').result, 4);
  assert.equal(at('all').result, 11);
  assert.equal(at('few').travel, 0);
});

test('Coordinates, outgoing form bodies and the BP log agree', () => {
  const records = contentLog.map(line => JSON.parse(line.split('AW-QUAYS ')[1]));
  assert.equal(records.length, 44);
  assert.equal(runs.length, 30);
  for (const x of runs) {
    assert.equal(x.content[1] - x.afterY, x.travel);
    assert.equal(x.travel > 0, !!x.thumb);
    assert.equal(x.travel > 0, x.content[3] > x.view[3]);
    assert.equal(x.elements, x.buttons ? 'elements' : 'null');
    const data = Buffer.from(x.packet.replaceAll(' ',''), 'hex');
    assert.equal(data[0], x.form);
    if (x.result === 'UserClosed') {
      assert.deepEqual([...data.subarray(1)], [0,1,0]);
      assert.equal(x.back, x.content[1]);
    } else {
      assert.equal(data[1], 1);
      assert.equal(JSON.parse(data.subarray(3, 3 + data[2]).toString()), x.result);
      assert.equal(x.result, x.buttons - 1);
      assert.equal(x.back, null);
    }
    if (x.trial !== 'trace') continue;
    const [open,reply] = records.slice(2*x.form-2, 2*x.form);
    assert.equal(open.name+' '+open.n, x.cmd);
    assert.ok(open.tick < reply.tick);
    assert.deepEqual([open.op,reply.op,reply.name,reply.n,reply.result], ['open','reply',open.name,x.buttons,x.result]);
  }
});

test('Unmodified screenshots and demo pack match the in-game fixtures', () => {
  const names = runs.flatMap(row => [row.image+'-top',row.image+'-end']).concat(stock.image);
  assert.deepEqual(Object.keys(sha256).sort(), names.sort());
  for (const name of names) {
    const jpeg = file('static/img/design/addon-runtime/quayside-'+name+'.jpg');
    assert.equal(jpeg.readUInt16BE(0), 0xffd8);
    assert.equal(sha(jpeg), sha256[name]);
  }
  const dir = mkdtempSync(join(tmpdir(),'quayside-'));
  try {
    const out = join(dir,'kit');
    build(out);
    const archive = unzipSync(readFileSync(join(out,'Quayside.mcaddon')));
    assert.deepEqual(Object.keys(archive).sort(), Object.keys(demoPack).sort());
    for (const [name, data] of Object.entries(archive)) assert.equal(sha(data), demoPack[name], name);
    const script = Buffer.from(archive['QuaysideBP/scripts/main.js']).toString();
    assert.match(script, /const lab = false;/);
    assert.doesNotMatch(script, /runCommand|teleport|setItem|setBlock|setScore/);
    const trace = JSON.parse(readFileSync(join(out,'trace/resource_packs/trace/ui/server_form.json')));
    assert.deepEqual(trace, definitions(true));
  } finally {
    rmSync(dir, { recursive:true,force:true });
  }
});
