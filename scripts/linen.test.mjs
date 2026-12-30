import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build, definitions } from '../trials/addon-runtime/linen.mjs';

const file = key => readFileSync(new URL('../' + key, import.meta.url));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const data = JSON.parse(file('trials/addon-runtime/results/linen.json'));
const panel = def => def.custom_form_scrolling_content.modifications[0].value[0].linen_entry;
const { runs } = data;
const demo = definitions();

test('Linen confines its background override to the second option', () => {
  const example = JSON.parse(file('src/examples/Linen.mdx').toString().trim().split('\n').slice(1,-1).join('\n'));
  const { bindings, ...row } = panel(demo);
  assert.deepEqual(row, example.linen_entry);
  assert.equal(row.collection_name, 'custom_form');
  assert.match(bindings.at(-1).source_property_name, /Linen\|Check card/);
  const original = demo.generated_contents.modifications[0].value.at(-1);
  assert.equal(original.source_property_name, '(not ' + bindings.at(-1).source_property_name + ')');
  assert.equal(demo.namespace, 'server_form');
  assert.deepEqual(row.controls[0]['thread_option@server_form.custom_input'], {collection_index:0});
  assert.deepEqual(row.controls[1]['dye_option@server_form.custom_input'],
    {collection_index:1,$control_name:'server_form.linen_edit'});
  const alias = 'linen_edit@settings_common.option_text_edit_control';
  assert.deepEqual(demo[alias], example[alias]);
  assert.equal(demo[alias].$text_background_default, 'server_form.linen_idle');
  assert.equal(demo[alias].$text_background_hover, 'server_form.linen_over');
  for (const state of ['idle','over']) {
    assert.deepEqual(demo['linen_'+state], example['linen_'+state]);
    assert.equal(demo['linen_'+state].texture, 'textures/aw_linen/'+state);
  }
  const outer = panel(definitions('trace')).controls[0]['thread_option@server_form.custom_input'];
  assert.deepEqual(outer,{collection_index:0,...demo[alias]});
  const split = panel(definitions('atlas')).controls;
  const thread = split[1]['thread@common.text_edit_box'];
  const dye = split[3]['dye@common.text_edit_box'];
  assert.equal(thread.$text_background_hover, undefined);
  assert.equal(dye.$text_background_default, undefined);
  assert.equal(thread.$text_background_default, demo[alias].$text_background_default);
  assert.equal(dye.$text_background_hover, demo[alias].$text_background_hover);
});

test('Default, hover and pressed states select the observed colors in each field', () => {
  const colors = {gray:[94,94,94],teal:[19,49,58],brown:[68,42,39]};
  for (const run of runs) {
    const custom = run.cmd === 'card';
    assert.equal(run.ui.host, custom ? 'linen_entry' : 'generated_form');
    assert.equal(run.ui.rect.length, 2);
    const split = run.pack === 'atlas';
    assert.equal(run.ui.fields[1], split ? 'dye' : custom ? 'server_form.linen_edit' : 'settings_common.option_text_edit_control');
    assert.equal(run.states.length, run.words ? 4 : 2);
    for (const {frame,state,rgb} of run.states) {
      const i = Number(frame.at(-1));
      assert.equal(state[i], frame.includes('typed') ? 'pressed' : 'hover',frame);
      assert.equal(state[1-i], 'default',frame);
      const a = split && state[0] === 'default' ? 'teal' : 'gray';
      const b = !custom ? 'gray' : state[1] === 'default' ? split ? 'gray' : 'teal' : 'brown';
      [a,b].forEach((name,k) => {
        colors[name].forEach((value,c) => assert.ok(Math.abs(value-rgb[k][c]) <= 3,frame+' '+name));
      });
    }
  }
});

test('Text stays in form order, with cancellation and both fallback titles checked', () => {
  const lab = runs.filter(x => x.pack !== 'linen');
  assert.equal(lab.length, data.contentLog.length);
  for (const [i,run] of lab.entries()) {
    const record = JSON.parse(data.contentLog[i].split('AW-LINEN ')[1]);
    assert.equal(run.cmd, record.cmd);
    assert.deepEqual(run.result, record.values);
  }
  const cases = new Map(runs.map(x => [x.tag,x]));
  assert.equal(cases.get('cancel').result, 'UserClosed');
  for (const tag of ['wrapper-inverse','split-inverse','inverse','pocket']) {
    const r = cases.get(tag);
    assert.deepEqual(r.order, [1,0]);
    assert.deepEqual(r.result, r.words);
  }
  for (const r of runs) {
    assert.equal(r.title, r.cmd === 'stock' ? 'Plain card' : 'Linen');
    assert.equal(r.submit, r.cmd === 'same' ? 'Done' : 'Check card');
    const body = Buffer.from(r.packet.replaceAll(' ',''),'hex');
    assert.equal(body[0], r.form);
    if (r.result === 'UserClosed') {
      assert.equal(r.words,null);
      assert.deepEqual([...body.subarray(1)], [0,1,0]);
      continue;
    }
    assert.equal(body[1],1);
    assert.deepEqual(JSON.parse(body.subarray(3,3+body[2]).toString()),r.words);
    assert.deepEqual(r.words,r.result);
  }
});

test('Each state has a capture and every demo file matches the tested pair', () => {
  const names = runs.flatMap(r => r.states.map(s => s.frame));
  assert.equal(names.length,50);
  assert.deepEqual(Object.keys(data.sha256).sort(),names.sort());
  for (const name of names) {
    const jpeg = file('static/img/design/addon-runtime/linen-'+name+'.jpg');
    assert.equal(jpeg.readUInt16BE(0),0xffd8);
    assert.equal(sha(jpeg), data.sha256[name]);
  }
  const out = mkdtempSync(join(tmpdir(),'linen-'));
  try {
    const dir = join(out,'kit');
    build(dir);
    const zip = unzipSync(readFileSync(join(dir,'Linen.mcaddon')));
    assert.deepEqual(Object.keys(zip).sort(),Object.keys(data.demoPack).sort());
    for (const [key,bytes] of Object.entries(zip)) assert.equal(sha(bytes),data.demoPack[key],key);
    const js = Buffer.from(zip['LinenBP/scripts/main.js']).toString();
    assert.match(js, /const lab = false;/);
    assert.doesNotMatch(js,/runCommand|setDynamicProperty|setScore|teleport|setItem/);
    assert.ok(!zip['LinenRP/ui/ui_common.json']);
    for (const name of ['trace','atlas']) {
      const json = readFileSync(join(dir,name,'resource_packs',name,'ui/server_form.json'));
      assert.deepEqual(JSON.parse(json),definitions(name));
    }
  } finally {
    rmSync(out,{recursive:true,force:true});
  }
});
