import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { capturePixel } from './capture-pixel.mjs';
import { files,bytes } from '../trials/addon-runtime/glasswork/build.mjs';
import { build,blade,reader } from '../trials/addon-runtime/glasswork/mix.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const rows=JSON.parse(read('trials/addon-runtime/results/glasswork.json'));
const key='minecraft:attachable';
const tool='attachables/aw_glasswork_iron_axe.json';
const liquid='attachables/aw_glasswork_potion.json';
function samePack(data,kit){
  const archive=unzipSync(data);
  assert.deepEqual(Object.keys(archive).sort(),Object.keys(kit).sort());
  for (const [file,v] of Object.entries(kit)) {
    assert.deepEqual(Buffer.from(archive[file]),bytes(v));
    assert.doesNotMatch(file,/lab\.js|player\.|items\/|item_texture\.json|ui\//);
  }
}
test('Glasswork packages contain only the intended vanilla replacement and matching files',()=>{
  const dir=mkdtempSync(join(tmpdir(),'glasswork-'));
  try {
    const axe=blade(), pair=reader(), lab=reader(true);
    build(join(dir,'axe'),'axe');
    samePack(readFileSync(join(dir,'axe','GlassworkAxe.mcpack')),axe);
    build(join(dir,'reader'),'reader');
    const entries=unzipSync(readFileSync(join(dir,'reader','GlassworkReader.mcaddon')));
    assert.deepEqual(Object.keys(entries).sort(),['ReaderBP.mcpack','ReaderRP.mcpack']);
    for (const side of ['bp','rp']) {
      samePack(entries['Reader'+side.toUpperCase()+'.mcpack'],pair[side]);
      for (const [file,v] of Object.entries(pair[side]))if(file!=='manifest.json')assert.deepEqual(v,lab[side][file]);
    }
    assert.deepEqual(Object.keys(axe).filter(k=>k.startsWith('attachables/')),[tool]);
    assert.deepEqual(Object.keys(pair.rp).filter(k=>k.startsWith('attachables/')),[liquid]);
    assert.deepEqual(Object.keys(axe).filter(k=>Object.hasOwn(pair.rp,k)).sort(),['manifest.json','pack_icon.png']);
    const bp=pair.bp['manifest.json'];
    assert.equal(bp.dependencies[0].uuid,pair.rp['manifest.json'].header.uuid);
    assert.equal(bp.dependencies[1].version,'2.12.0');
    assert.equal(bp.modules[1].entry,'scripts/main.js');
    assert.equal(lab.bp['manifest.json'].modules[1].entry,'scripts/lab.js');
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
});

test('The axe and reader resolve their own references and switch separate model parts',()=>{
  const control=files(), axe=blade(), {rp}=reader();
  assert.equal(control[liquid][key].description.materials.default,'entity_alphatest_change_color');
  for (const [pack,name,id] of [[axe,tool,'iron_axe'],[rp,liquid,'potion']]) {
    const d=pack[name][key].description;
    assert.equal(d.identifier,'minecraft:'+id);
    const geo=pack['models/entity/aw_glasswork_'+id+'.geo.json']['minecraft:geometry'][0];
    assert.equal(d.geometry.default,geo.description.identifier);
    const animations=Object.entries(pack).find(([k])=>k.startsWith('animations/'))[1].animations;
    assert.ok(animations[d.animations.hold]);
    const controllers=Object.entries(pack).find(([k])=>k.startsWith('render_controllers/'))[1].render_controllers;
    const rc=controllers[d.render_controllers[0]];
    for (const tex of Object.values(d.textures))assert.ok(Buffer.isBuffer(pack[tex+'.png']));
    const parts=rc.part_visibility.flatMap(m=>Object.keys(m));
    assert.deepEqual(parts,pack===axe?['edge']:['long','strong','moon']);
    for(const part of parts)assert.ok(geo.bones.some(b=>b.name===part));
    if (pack===axe) {
      assert.equal(rc.textures[0],'v.is_enchanted ? Texture.ember : Texture.default');
      assert.equal(rc.part_visibility[0].edge,'v.is_enchanted');
    } else {
      assert.equal(rc.arrays.textures['Array.aw_tones'].length,16);
      assert.equal(animations['animation.aw_glasswork.signal'].animation_length,0.15);
      assert.match(d.scripts.parent_setup,/t\.aw_glass_temp = v\.aw_glass_code/);
      assert.match(d.scripts.pre_animation[0],/v\.aw_glass_local = t\.aw_glass_temp/);
    }
  }
});

function runtime(){
  const handlers={}, timers=[];
  const events=['playerSpawn','playerLeave','playerDimensionChange','playerHotbarSelectedSlotChange','playerInventoryItemChange'];
  const world={afterEvents:Object.fromEntries(events.map(k=>[k,{subscribe:fn=>{handlers[k]=fn;}}]))};
  const system={runTimeout:(fn,delay)=>timers.push({fn,delay})};
  const source=read('trials/addon-runtime/glasswork/main.js').toString().replace(/^import .*$/m,'').replaceAll('export ','');
  const describe=runInNewContext(source+'\ndescribe',{world,system});
  return {handlers,timers,describe};
}
function mock([typeId,id,durationTicks,,nameTag]){
  return {typeId,nameTag,getComponent:key=>{
    assert.equal(key,'minecraft:potion');
    return {potionEffectType:{id,durationTicks}};
  }};
}
test('Captured stacks distinguish instant level, long duration and repeated in-place renames',()=>{
  const {describe}=runtime();
  for(const [,,slots] of [...rows.rename,...rows.reload])for(const entry of slots) {
    const s=mock(entry);
    if (entry[0]!=='minecraft:potion')assert.equal(describe(s),undefined);
    else {
      const {id,ticks,code}=describe(s);
      assert.deepEqual([id,ticks,code],entry.slice(1,4));
    }
  }
  assert.deepEqual(rows.rename[0][2].slice(1).map(e=>e[3]),[1,2,18,3,35,4,20,36]);
  assert.deepEqual(rows.rename.slice(1,4).map(([,index,list])=>list[index][3]),[99,35,99]);
  assert.deepEqual(rows.reload[0].slice(1),rows.rename.at(-1).slice(1));
  assert.equal(describe(mock(['minecraft:potion','minecraft:strong_healing',1,null,'달빛'])).code,99);
  assert.equal(describe(mock(['minecraft:potion','other',1])).code,0);
  assert.equal(describe(undefined),undefined);
});

test('Only selected slot updates send a finite code, including a return to the same potion',()=>{
  const {handlers:h,timers}=runtime(),calls=[];
  const slots=rows.rename[0][2].map(mock);
  const player={id:'p',isValid:true,selectedSlotIndex:0,
    playAnimation:(id,args)=>calls.push([id,args]),
    getComponent:key=>{assert.equal(key,'minecraft:inventory');return {container:{getItem:index=>slots[index]}};}};
  const select=i=>{player.selectedSlotIndex=i;h.playerHotbarSelectedSlotChange({player});};
  h.playerSpawn({player});
  select(5);select(5);select(3);select(5);
  slots[5].nameTag='Moon tonic';
  h.playerInventoryItemChange({player,slot:3});
  assert.equal(calls.length,3);
  h.playerInventoryItemChange({player,slot:5});
  select(0);select(5);
  assert.deepEqual(timers.map(t=>t.delay),[20,60,140]);
  select(6);timers[0].fn();player.isValid=false;timers[1].fn();
  const expected=[35,18,35,99,99,4,4];
  assert.equal(calls.length,expected.length);
  for(const [i,[id,{controller,stopExpression}]] of calls.entries()){
    assert.equal(id,'animation.aw_glasswork.signal');
    assert.equal(controller,'aw_glasswork_'+expected[i]);
    assert.equal(stopExpression,'v.aw_glass_code = '+expected[i]+'.0; return 1.0;');
  }
});

const pixel=(name,w,h)=>capturePixel(read(rows.imageBase+name+'.png'),w,h);
function count(at,[x0,y0,x1,y1],matches){
  let total=0;
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)if(matches(...at(x,y)))total++;
  return total;
}
test('Observed RP controls and fixed versus per-code controller probes',()=>{
  for (const record of [rows.rpControl,rows.controllerProbe]) {
    for (const [name,w,h,rgb] of record.images??[...record.sameName,...record.byCode]) {
      assert.deepEqual(pixel(name,w,h)(...record.pixel),rgb);
    }
  }
  for (const entry of rows.rpControl.images)assert.deepEqual(entry[3],[237,237,237]);
  const [red,orange,again]=rows.controllerProbe.byCode.map(entry=>entry[3]);
  assert.deepEqual(red,again);
  assert.notDeepEqual(red,orange);
  assert.deepEqual(rows.controllerProbe.sameName.map(entry=>entry[3]),[red,red]);
});
test('Banded and horned variants follow all 22 sampled selections, including reversals',()=>{
  const gold=(r,g,b)=>r>200&&g>=145&&g<=210&&b<112;
  for (const series of [rows.lab,rows.demo]) {
    for (const [name,slot,bands,horns] of series.images){
      const at=pixel(name,...series.size);
      assert.equal(count(at,series.bands,gold),bands);
      assert.equal(count(at,series.horn,gold),horns);
      const code=rows.rename[0][2][slot-1][3];
      assert.equal(bands>200,Boolean(code&16));
      assert.equal(horns>40,Boolean(code&32));
    }
  }
  const {images,size,box}=rows.nameBadge;
  assert.deepEqual(images.map(([name,n])=>{
    assert.equal(count(pixel(name,...size),box,(r,g,b)=>r<80&&g>116&&b>120),n);
    return n>100;
  }),[true,false,true]);
});
