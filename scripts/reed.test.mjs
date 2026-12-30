import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build, modes, packs, skin } from '../trials/addon-runtime/reed.mjs';

const bytes = key=>readFileSync(new URL('../'+key,import.meta.url));
const sha = b=>createHash('sha256').update(b).digest('hex');
const results = JSON.parse(bytes('trials/addon-runtime/results/reed.json'));
const rows = mode=>results.observations.filter(o=>o.mode===mode);
const row = (mode,label)=>rows(mode).find(o=>o.label===label);
const target = (mode,label)=>row(mode,label).actions.map(a=>a.actions[0][1].slice(0,2));
const ui = mode=>skin(mode)['ui/inventory_screen.json'];
const cover = mode=>ui(mode).player_inventory.modifications[0].value.reed_cover;
const summary = results.contentLog.map(s=>JSON.parse(s.split('AW-REED ')[1]));

test('Each omission changes one definition and the patch touches two mappings',()=>{
  assert.deepEqual(skin('plain'),{});
  const fixed=ui('fixed');
  const key=fixed.inventory_screen_base.modifications;
  const hover=fixed.inventory_container_slot_button.modifications;
  assert.deepEqual(ui('blind'),{namespace:'crafting',inventory_screen_base:{modifications:[key[0]]}});
  assert.deepEqual(ui('quiet'),{namespace:'crafting',inventory_container_slot_button:{modifications:[hover[0]]}});
  assert.deepEqual(key[0].where,{from_button_id:'button.slot4'});
  assert.deepEqual(key[1].value,{from_button_id:'button.slot4',to_button_id:'button.slot_4',mapping_type:'global'});
  assert.deepEqual(hover[0].where,{to_button_id:'button.container_slot_hovered'});
  assert.deepEqual(hover[1].value,{to_button_id:'button.container_slot_hovered',mapping_type:'pressed'});
  for (const pair of [key,hover]) {
    assert.deepEqual(pair.map(a=>a.operation),['remove','insert_back']);
    assert.ok(pair.every(a=>a.array_name==='button_mappings'));
  }
  const snippet=bytes('src/examples/Reed.mdx').toString().split('\n').slice(1).join('\n').split('```')[0];
  assert.deepEqual(JSON.parse(snippet),fixed);
});

test('A missing key and an absent hover record are distinguishable in actual requests',()=>{
  for (const mode of ['plain','fixed','blind','quiet']) {
    assert.deepEqual(target(mode,'box4'),[[28,3]]);
    assert.deepEqual(row(mode,'box4').actions[0].actions[0][0].slice(0,2),[7,13]);
  }
  for (const mode of ['plain','fixed']) assert.deepEqual(target(mode,'inv4'),[[28,3]]);
  for (const mode of ['blind','quiet']) {
    assert.deepEqual(target(mode,'inv4'),[]);
    assert.deepEqual(target(mode,'inv4r'),[]);
  }
  assert.deepEqual(target('blind','inv5'),[[28,4]]);
  assert.deepEqual(target('quiet','inv5'),[]);
  assert.deepEqual(target('quiet','lift'),[[59,0]]);
  assert.deepEqual(target('quiet','drop'),[[29,22]]);
  assert.equal(results.images['plain-before'],results.images['quiet-i-inv4']);
  assert.equal(results.images['plain-four'],results.images['fixed-i-inv4']);
});

test('On one screen array the same duplicate sends different requests at front and back',()=>{
  const front=ui('front').inventory_screen_base.modifications[0];
  const later=ui('later').inventory_screen_base.modifications[0];
  assert.equal(front.operation,'insert_front');
  assert.equal(later.operation,'insert_back');
  assert.deepEqual(front.value,later.value);
  assert.deepEqual(target('front','inv4'),[[28,4]]);
  assert.deepEqual(target('later','inv4'),[[28,3]]);
});

test('The high cover experiments distinguish known invalid JSON UI, occlusion and decoration',()=>{
  const panel=cover('shine');
  const button=cover('glass');
  assert.deepEqual(button.controls,panel.controls);
  assert.deepEqual(button.size,panel.size);
  assert.equal(button.layer,panel.layer);
  assert.equal(button.focus_enabled,false);
  assert.equal(cover('layer').type,'panel');
  assert.equal(cover('speak').type,'input_panel');
  assert.deepEqual(cover('speak').button_mappings,cover('layer').button_mappings);
  assert.match(results.panelError.join(' '),/Unknown property \[button_mappings\]/);
  for (const mode of ['glass','speak']) {
    assert.ok(rows(mode).every(x=>!x.actions.length));
    assert.equal(results.images[mode+'-i-before'],results.images[mode+'-i-lift']);
  }
  for (const mode of ['shine','layer']) {
    assert.deepEqual(target(mode,'inv4'),[[28,3]]);
    assert.deepEqual(target(mode,'lift'),[[59,0]]);
  }
  for (const mode of ['shine','glass','layer','speak']) {
    const screen=results.screens.find(s=>s.mode===mode);
    assert.match(screen.cover,/908,186 704x663 layer=106$/);
  }
});

test('The same demo works alone and changes outcome when the RP list is reversed',()=>{
  assert.deepEqual(target('ahead','inv4'),[[28,3]]);
  assert.deepEqual(target('below','inv4'),[]);
  assert.deepEqual(target('below','inv4r'),[]);
  for (const mode of ['ahead','below']) assert.deepEqual(target(mode,'inv5'),[[28,4]]);
  for (const mode of ['stand','ahead','below']) {
    assert.ok(results.images[mode+'-returned']);
    assert.ok(summary.every(s=>s.mode!==mode));
  }
  assert.equal(results.screens.filter(s=>s.host==='inventory').length,modes.length+3);
});

test('All comparison pictures are original JPEGs and both articles point to their samples',()=>{
  const names=[
    ...results.screens.map(s=>s.name),...results.observations.map(o=>o.photo).filter(Boolean),
    'stand-returned','ahead-returned','below-returned',
  ];
  assert.deepEqual(names.sort(),Object.keys(results.images).sort());
  for (const [name,hash] of Object.entries(results.images)) {
    const shot=bytes('static/img/design/addon-runtime/reed-'+name+'.jpg');
    assert.equal(sha(shot),hash);
    assert.equal(shot.readUInt16BE(0),0xffd8);
    assert.equal(shot.readUInt16BE(shot.length-2),0xffd9);
  }
  for (const root of ['docs','i18n/en/docusaurus-plugin-content-docs/current']) {
    const page=bytes(root+'/json-ui/input-buttons-toggles.mdx').toString();
    assert.match(page,/<Reed \/>/);
    for (const [,key] of page.matchAll(/\/reed-([\w-]+)\.jpg/g)) assert.ok(results.images[key]);
  }
});

test('Panel area and key redirection can be separated',()=>{
  const area=mode=>results.screens.find(t=>t.mode===mode).cover;
  assert.match(area('empty'),/908,186 704x663 layer=106$/);
  assert.match(area('small'),/908,186 16x16 layer=106$/);
  assert.match(area('under'),/908,186 704x663 layer=6$/);
  assert.equal(cover('empty').button_mappings,undefined);
  assert.ok(rows('empty').every(r=>r.actions.length===0));
  for (const mode of ['small','under']) {
    assert.deepEqual(cover(mode).button_mappings,cover('speak').button_mappings);
    assert.deepEqual(target(mode,'inv4'),[[28,4]]);
    assert.deepEqual(target(mode,'inv5'),[[28,4]]);
    assert.deepEqual(target(mode,'lift'),[[59,0]]);
    assert.deepEqual(target(mode,'drop'),[[29,22]]);
  }
  assert.ok(summary.every(p=>p.selected===0));
});

test('Accepted requests and log snapshots agree on every marked transfer',()=>{
  const slot=([box,n])=>new Map([['28/3',0],['28/4',1],['29/22',2],['7/13',3],['59/0',4]]).get(box+'/'+n);
  for (const mode of modes) {
    const log=summary.filter(t=>t.mode===mode);
    const expected=['diamond','emerald','apple','gold_ingot','-'];
    const pressed=rows(mode);
    assert.equal(log.length,pressed.length+2,mode);
    assert.equal(log[0].command,'place');
    assert.deepEqual(log[0].items,expected.slice(0,4));
    for (const [i,p] of pressed.entries()) {
      assert.equal(p.mode,mode);
      const read=log[i+1];
      assert.equal(read.label,p.label);
      for (const packet of p.actions) {
        assert.equal(packet.status,0);
        for (const [from,to] of packet.actions) {
          const left=slot(from),right=slot(to);
          assert.ok(left!==undefined && right!==undefined);
          [expected[left],expected[right]]=[expected[right],expected[left]];
        }
      }
      assert.deepEqual(read.items,expected.slice(0,4),mode+' '+p.label);
    }
    assert.equal(log.at(-1).command,'remove');
    assert.equal(log.at(-1).removed,true);
  }
});

test('Packet directions and returned stack IDs confirm the swaps',()=>{
  for (const press of results.observations) {
    assert.ok(press.from<=press.to);
    assert.ok(press.actions.length<=1);
    for (const tx of press.actions) {
      assert.equal(tx.status,0);
      assert.ok(press.from<=tx.out && tx.out<tx.in && tx.in<=press.to);
      if (press.key==='left') continue;
      const [[s,d]]=tx.actions;
      assert.deepEqual(s.slice(0,2),press.host==='inventory'?[29,22]:[7,13]);
      assert.equal(d[0],28);
      assert.equal(tx.reply.find(c=>c[0]===s[0] && c[1]===s[1])?.[2],d[2]);
      assert.equal(tx.reply.find(c=>c[0]===d[0] && c[1]===d[1])?.[2],s[2]);
    }
  }
  assert.equal(rows('stand').length,18);
  for (let i=1;i<=9;i++) {
    assert.deepEqual(target('stand','inv'+i),[[28,i-1]]);
    assert.deepEqual(target('stand','back'+i),[[28,i-1]]);
  }
});

test('Generator writes the measured standalone RP, the diagnostic controls and two stack orders',()=>{
  const root=mkdtempSync(join(tmpdir(),'aw-reed-'));
  try {
    const out=join(root,'new');
    build(out);
    assert.throws(()=>build(out),/EEXIST/);
    const archive=unzipSync(readFileSync(join(out,'Reed.mcpack')));
    const expected=['manifest.json','pack_icon.png','ui/inventory_screen.json'];
    assert.deepEqual(Object.keys(archive).sort(),expected);
    for (const file of expected) {
      assert.equal(sha(archive[file]),results.released[file]);
      for (const [mode,folder] of [['stand','stand'],['fixed','fixed'],['ahead','fixed'],['below','fixed']]) {
        assert.equal(sha(readFileSync(join(out,mode,'resource_packs',folder,file))),sha(archive[file]));
      }
    }
    for (const [mode,order] of Object.entries({ahead:['fixed','blind'],below:['blind','fixed']})) {
      const list=JSON.parse(readFileSync(join(out,mode,'world_resource_packs.json')));
      assert.deepEqual(list.map(v=>v.pack_id),order.map(n=>packs(n).resource_packs['manifest.json'].header.uuid));
    }
    for (const mode of modes) {
      const script=readFileSync(join(out,mode,'behavior_packs',mode,'scripts/main.js'),'utf8');
      assert.ok(script.includes("String('"+mode+"')"));
      assert.match(script,/bag.emptySlotsCount!==36/);
      assert.match(script,/items\.join\(\)===types\.join\(\)/);
    }
  } finally {
    rmSync(root,{recursive:true,force:true});
  }
});
