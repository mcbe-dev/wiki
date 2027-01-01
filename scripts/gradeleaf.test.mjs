import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { unzipSync } from 'fflate';
import { generate } from '../trials/addon-runtime/gradeleaf/build.mjs';
import { tokens } from '../trials/addon-runtime/gradeleaf/tokens.js';
import { ui } from '../trials/addon-runtime/gradeleaf/ui.mjs';

const read = f => readFileSync(new URL('../'+f,import.meta.url),'utf8');
const {runtime,lab,enPrototype,finalLab,colors,marked} =
  JSON.parse(read('trials/addon-runtime/results/gradeleaf.json'));
const visible = rows => rows.map(x=>x.texture ?? null);
const asJSON = bytes => JSON.parse(Buffer.from(bytes).toString());
const fromPack = (root,mode,name) => {
  const out=join(root,mode);
  generate(out,mode);
  return unzipSync(readFileSync(join(out,name)));
};

test('the RP runs alone and the marked pair omits the destructive lab script',t=>{
  const root=mkdtempSync(join(tmpdir(),'gradeleaf-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const rp=fromPack(root,'colors',colors.file);
  const duo=fromPack(root,'marked',marked.file);
  assert.deepEqual(Object.keys(duo).sort(),['Gradeleaf-behavior.mcpack','Gradeleaf-resource.mcpack']);
  const data=unzipSync(duo['Gradeleaf-behavior.mcpack']);
  const resource=unzipSync(duo['Gradeleaf-resource.mcpack']);
  assert.equal(Object.keys(rp).length,colors.files.resource);
  assert.equal(Object.keys(data).length,marked.files.behavior);
  assert.equal(Object.keys(resource).length,marked.files.resource);
  assert.deepEqual(JSON.parse(readFileSync(join(root,'colors','world_behavior_packs.json'))),[]);
  assert.deepEqual(asJSON(rp['manifest.json']).modules.map(x=>x.type),['resources']);
  assert.ok(!Object.keys(rp).some(k=>/^(items|scripts|texts)\//.test(k)));
  assert.deepEqual(asJSON(rp['ui/ui_common.json']),ui('colors'));
  assert.deepEqual(asJSON(resource['ui/ui_common.json']),ui('marked'));
  assert.deepEqual(asJSON(data['manifest.json']).dependencies,[
    {uuid:asJSON(resource['manifest.json']).header.uuid,version:[1,0,0]},
    {module_name:'@minecraft/server',version:'2.12.0'}
  ]);
  assert.equal(asJSON(data['manifest.json']).modules[1].entry,'scripts/main.js');
  assert.ok(!data['scripts/lab.js']);
  assert.ok(!Buffer.from(data['scripts/main.js']).toString().includes('leaf:test'));
  assert.ok(data['scripts/tokens.js']);
  for(const [i,rank] of ['uncommon','rare','epic'].entries()){
    const item=asJSON(data['items/gradeleaf_'+i+'.json'])['minecraft:item'];
    assert.equal(item.components['minecraft:rarity'],rank);
    assert.equal(item.components['minecraft:display_name'].value,'leaf.stone');
    for(const f of ['textures/items/gradeleaf_'+i+'.png','textures/ui/gradeleaf_'+i+'.png','textures/ui/gradeleaf_'+i+'.json'])
      assert.deepEqual(rp[f],resource[f]);
    const png=Buffer.from(rp['textures/ui/gradeleaf_'+i+'.png']);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[32,16]);
    assert.deepEqual(asJSON(rp['textures/ui/gradeleaf_'+i+'.json']).base_size,[32,16]);
  }
  assert.throws(()=>generate(join(root,'colors'),'colors'),/EEXIST/);
  assert.throws(()=>generate(join(root,'invalid'),'invalid'));
});

test('both editions split the three flags, reuse the vanilla slot and invert just the tooltip',()=>{
  for(const mode of ['marked','colors']){
    const x=ui(mode);
    const {gradeleaf_card:card}=x['highlight_slot_panel/highlight'].modifications[0].value[0];
    const fallback=x['highlight_slot_panel/highlight/hover_text'].modifications[0];
    assert.equal(card.renderer,'bundle_tooltip_renderer');
    assert.equal(card.bindings[0].binding_collection_name,'$item_collection_name');
    assert.equal(card.bindings[0].binding_name,'#hover_text');
    const flags=card.bindings.slice(1,4);
    assert.deepEqual(flags.map(b=>b.target_property_name),['#gradeleaf_0','#gradeleaf_1','#gradeleaf_2']);
    assert.deepEqual(fallback.value.slice(0,3),flags);
    assert.equal(fallback.array_name,'bindings');
    assert.equal(fallback.operation,'insert_back');
    assert.equal(fallback.value.at(-1).source_property_name,'(not '+card.bindings.at(-1).source_property_name+')');
    const label=card.controls[0].tooltip;
    assert.equal(label.offset,'$gradeleaf_offset');
    assert.deepEqual(label['$gradeleaf_offset|default'],['32% + 11px',0]);
    assert.deepEqual(label.variables[0],{requires:"($item_collection_name = 'container_items')",
      '$gradeleaf_offset':['32% + 11px','100% + 22px']});
    for(const [i,g] of label.controls.entries()){
      const bg=g['gradeleaf_bg_'+i];
      assert.equal(bg.texture,'textures/ui/gradeleaf_'+i);
      assert.equal(bg.bindings[1].source_property_name,flags[i].source_property_name);
      if(mode==='marked')for(const mark of tokens)assert.ok(flags[i].source_property_name.includes(mark));
    }
    if(mode==='colors'){
      const snippet=JSON.parse(read('src/examples/Gradeleaf.mdx').trim().split('\n').slice(1,-1).join('\n'));
      assert.deepEqual(snippet,flags[1]);
      for(const [i,c] of ['e','b','d'].entries()){
        assert.ok(flags[i].source_property_name.includes("('%.3s' * #hover_text) = '§"+c+"'"));
        assert.ok(flags[i].source_property_name.includes("('%.6s' * #hover_text) = '§o§"+c+"'"));
      }
    }
  }
});

test('both language runs agree on all sixteen probes, including renamed, mixed and repeated lore',()=>{
  const expected=[0,0,1,2,null,1,null,null,null,null,null,2,1,0,0,1];
  for(const rows of [enPrototype.mouse,finalLab.mouse]){
    assert.deepEqual(visible(rows),expected);
    for(const [i,r] of rows.entries()){
      const slot=lab.before.find(x=>x[0]===lab.inventorySlots[i]);
      const marks=tokens.map((t,i)=>slot?.[3].includes(t)?i:null).filter(k=>k!==null);
      assert.equal(r.texture??null,marks.length===1?marks[0]:null);
      assert.equal(Boolean(r.vanilla),!r.background);
    }
    assert.deepEqual(rows[0].hover,rows[1].hover);
    assert.equal(rows[1].background[0]-rows[0].background[0],29);
  }
  assert.deepEqual(enPrototype.after,lab.before.filter(([i])=>!enPrototype.transfers.some(([j])=>i===j)));
  assert.deepEqual(visible(enPrototype.chest),[null,0,1,2,2,1,1]);
});

test('the visible background is measured separately from the renderer at a chest edge',()=>{
  const {smallChest,largeChest,scaleMinusOne}=enPrototype.placement;
  assert.deepEqual(smallChest.slice(0,3).map(r=>r.background[0]),[-160,-160,40]);
  assert.deepEqual(largeChest[0].request,largeChest[1].request);
  assert.deepEqual(largeChest[0].renderer,largeChest[1].renderer);
  assert.deepEqual(largeChest[0].background,[-192,-123,800,280]);
  assert.deepEqual(largeChest[1].background,[64,247,800,280]);
  for(const r of [largeChest[1],largeChest[2],scaleMinusOne.result,finalLab.largeChest,colors.movedToChest]){
    const [x,y,w,h]=r.background;
    assert.ok(x>=0&&y>=0&&x+w<=runtime.client[0]&&y+h<=runtime.client[1]);
    assert.ok(Math.abs(x-r.renderer[0]-0.32*w)<1);
    assert.ok(y>r.hover[1]);
  }
});

test('standalone Korean worlds retain the color changes, sample guard, retry and relog',()=>{
  assert.deepEqual(visible(colors.observed),[null,null,1,1,0,1,null,0,2,1,2]);
  assert.deepEqual(colors.observed[0].hover,colors.observed[9].hover);
  assert.deepEqual(colors.observed[5].hover,colors.observed[10].hover);
  assert.equal(colors.movedToChest.texture,2);
  assert.deepEqual(visible(marked.first),[0,2]);
  assert.equal(marked.excluded.length,2);
  assert.deepEqual(visible(marked.filled),[1,1,1,1,1]);
  assert.equal(marked.readAfterRejoin.texture,1);
  assert.equal(marked.guard.before.empty,2);
  assert.deepEqual(marked.guard.before,marked.guard.after);
  assert.equal(marked.guard.message,'Free three inventory slots');
});
