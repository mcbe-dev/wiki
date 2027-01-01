import assert from 'node:assert/strict';
import { mkdtempSync,readFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { capturePixel } from './capture-pixel.mjs';
import { build,files,hud } from '../trials/addon-runtime/trilock/build.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const rows=JSON.parse(read('trials/addon-runtime/results/trilock.json'));
const shot=(name,w,h)=>capturePixel(read(rows.base+name+'.png'),w,h);

test('Trilock ships one item with a shared icon and no HUD or lab commands',()=>{
  const dest=mkdtempSync(join(tmpdir(),'trilock-'));
  try {
    build(dest);
    const pair=files(), lab=files(true), bundle=unzipSync(readFileSync(join(dest,'Trilock.mcaddon')));
    assert.deepEqual(Object.keys(bundle).sort(),['TrilockBP.mcpack','TrilockRP.mcpack']);
    for(const side of ['bp','rp']){
      const pack=pair[side], archived=unzipSync(bundle['Trilock'+side.toUpperCase()+'.mcpack']);
      assert.deepEqual(Object.keys(archived).sort(),Object.keys(pack).sort());
      for(const [key,item] of Object.entries(pack)){
        assert.doesNotMatch(key,/^ui\/|lab\.js|player\.entity/);
        if(key!=='manifest.json')assert.deepEqual(item,lab[side][key]);
        if(typeof item==='string')assert.equal(Buffer.from(archived[key]).toString(),item);
        else if(Buffer.isBuffer(item))assert.deepEqual(Buffer.from(archived[key]),item);
        else assert.deepEqual(JSON.parse(Buffer.from(archived[key])),item);
      }
    }
    const bp=pair.bp['manifest.json'];
    assert.equal(bp.dependencies[0].uuid,pair.rp['manifest.json'].header.uuid);
    assert.equal(bp.dependencies[1].version,'2.12.0');
    assert.deepEqual(Object.keys(pair.bp).filter(k=>k.startsWith('items/')),['items/trilock.json']);
    const item=pair.bp['items/trilock.json']['minecraft:item'];
    assert.equal(item.description.identifier,'aw:trilock');
    assert.equal(item.components['minecraft:max_stack_size'],1);
    assert.ok(item.components['minecraft:dyeable']);
    const atlas=pair.rp['textures/item_texture.json'].texture_data;
    const tex=Object.values(item.components['minecraft:icon'].textures);
    assert.deepEqual(tex.map(k=>atlas[k].textures),Array(2).fill('textures/items/aw_trilock'));
    assert.deepEqual(lab.rp['ui/hud_screen.json'],hud());
    assert.ok(lab.bp['scripts/lab.js']);
  }finally{
    rmSync(dest,{recursive:true,force:true});
  }
});

test('Snapshot reads the inventory without consuming materials. Manual steps change one bit.',()=>{
  let use;
  const system={beforeEvents:{startup:{subscribe:f=>f({itemComponentRegistry:{
    registerCustomComponent:(name,events)=>{assert.equal(name,'aw:trilock');use=events.onUse;}
  }})}}};
  const src=read('trials/addon-runtime/trilock/main.js').toString().replace(/^import .*$/m,'').replaceAll('export ','');
  const {readMask,toColor}=runInNewContext(src+'\n({readMask,toColor})',{system,EquipmentSlot:{Mainhand:'main'}});
  const items=[], dye={}, gear={getEquipment:()=>stack,setEquipment:(slot,item)=>{
    assert.equal(slot,'main');assert.equal(item,stack);
  }};
  const stack={typeId:'aw:trilock',getComponent:k=>k==='minecraft:dyeable'?dye:null};
  const player={isSneaking:false,getComponent:key=>key==='minecraft:equippable'?gear:{
    container:{size:36,getItem:i=>items[i]?{typeId:'minecraft:'+items[i]}:null}
  }};
  const scan=()=>{use({source:player});return readMask(dye.color);};
  for(let mask=0;mask<8;mask++)assert.equal(readMask(toColor(mask)),mask);
  assert.equal(scan(),0);
  items[20]='redstone';items[9]='redstone';items[11]='emerald';
  assert.equal(scan(),3);
  items[35]='lapis_lazuli';
  assert.equal(readMask(dye.color),3);
  assert.equal(scan(),7);
  player.isSneaking=true;
  const states=[7,...Array.from({length:8},scan)];
  assert.equal(states.at(-1),7);assert.equal(new Set(states).size,8);
  states.slice(1).forEach((mask,i)=>assert.ok([1,2,4].includes(mask^states[i])));
});

test('RGB and signed hotbar values round-trip at the measured boundaries',()=>{
  const ui=hud().root_panel.modifications[0].value[0].trilock_readout;
  const table=ui.controls[0].channels.controls[1].readout;
  assert.equal(table.collection_name,'hotbar_items');
  const labels=table.controls[0].trilock_0.controls[5].channel0;
  const common=labels.bindings.slice(0,3);
  const snippet=read('src/examples/Trilock.mdx').toString().split('```json')[1].split('```')[0];
  const example=JSON.parse(snippet);
  assert.deepEqual(example.bindings.slice(0,3),common);
  assert.deepEqual(example.bindings,table.controls[0].trilock_0.controls[6].channel1.bindings);
  assert.equal(common[0].binding_name,'#item_custom_color');
  const div=(n,d)=>Math.trunc(n/d);
  for (const [label,index] of [['tp4',6],['tp5',7]]) {
    for (const [slot,raw] of rows.rawBindings[label].entries()) {
      const item=rows.lab[index][2][slot];
      if(raw===-1){
        assert.equal(item,'minecraft:stick');
        continue;
      }
      const shifted=raw-div(raw,16777216)*16777216+16777216;
      const p=shifted-div(shifted,16777216)*16777216;
      const rgb=[div(p,65536),div(p,256)-div(p,65536)*256,p-div(p,256)*256];
      assert.deepEqual(rgb,item[1]);
      assert.equal(raw,p===16777215?2147483647:p-16777216);
    }
  }
});
test('Dye channel inputs select the measured block, item and potion IDs through one renderer',()=>{
  const expected=[rows.potions.aux,rows.items.aux,[...rows.items.aux].reverse(),rows.items.aux,rows.potions.aux];
  for(const [i,values] of expected.entries()){
    const actual=rows.lab[i+1][2].map(([,rgb])=>{
      const [r,g,b]=rgb;
      assert.equal(r,7);
      const packed=r*65536+g*256+b;
      const numeric=packed-Math.trunc(packed/1024)*1024;
      const data=Math.trunc(packed/1024)-Math.trunc(packed/65536)*64;
      return numeric*65536+data;
    });
    assert.deepEqual(actual,values);
  }
});
test('All eight dye combinations and the white control are simultaneous in two icon views',()=>{
  const expected=rows.meter[0][2].map(stack=>stack[1]);
  assert.deepEqual(expected.slice(0,8),Array.from({length:8},(_,i)=>[1,2,4].map(bit=>i&bit?254:0)));
  assert.deepEqual(expected[8],[255,255,255]);
  for(const {shot:name,size,x,y,step} of [rows.hotbar,rows.inventory]){
    const at=shot(name,...size);
    assert.deepEqual(x.map(center=>[-1,0,1].map((k,i)=>at(center+k*step,y)[i])),expected);
  }
  const {size,main,off,full}=rows.hand;
  const ref=rows.meter[0][3][1];
  for(const [i,bytes] of expected.entries()){
    const at=shot('tr'+i,...size);
    for(const [points,input] of [[main,bytes],[off,ref]]){
      for(const [channel,point] of points.entries()) {
        assert.deepEqual(at(...point),[0,1,2].map(k=>k===channel&&input[channel]?full:0));
      }
    }
  }
});
test('HUD icons reverse and return to the same captured pixels',()=>{
  function series(name){
    const at=shot(name,1180,635);
    return Array.from({length:9},(_,i)=>{
      const sum=[0,0,0], y=[75,104,134,164,193,222,252,282,311][i];
      for(let x=811;x<833;x++)for(let v=y-10;v<=y+10;v++){
        at(x,v).forEach((p,c)=>sum[c]+=p);
      }
      return sum;
    });
  }
  const forward=series('tp0'),reverse=series('tp1').reverse();
  assert.deepEqual(forward,series('tp2'));
  assert.deepEqual(series('tpPotions'),series('tp3'));
  assert.equal(new Set(forward.map(v=>v.join(','))).size,9);
  for(const [i,row] of forward.entries()){
    row.forEach((n,c)=>assert.ok(Math.abs(n-reverse[i][c])<550));
  }
});
test('The survival demo changes one light per sneak-use across a complete cycle',()=>{
  const {manualMasks:masks,manualSamples:points}=rows.demo;
  assert.equal(masks.at(-1),7);
  assert.equal(new Set(masks).size,8);
  for (const [i,mask] of masks.entries()){
    const at=shot('tg'+i,720,388);
    const flags=points.map((p,c)=>at(...p)[c]>180);
    assert.deepEqual(flags.map(Number),[1,2,4].map(k=>Number(Boolean(mask&k))));
    assert.ok([1,2,4].includes(mask^(masks[i-1]??7)));
  }
});
