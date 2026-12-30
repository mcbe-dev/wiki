import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { appearance, build, demos, packs, template } from '../trials/addon-runtime/carrack.mjs';

const bytes = key => readFileSync(new URL('../'+key,import.meta.url));
const sha = b => createHash('sha256').update(b).digest('hex');
const json = b => JSON.parse(Buffer.from(b));
const values = JSON.parse(bytes('trials/addon-runtime/results/carrack.json'));
const lineData = values.contentLog.map(s => JSON.parse(s.slice(s.indexOf('{'))));
const modeLogs = mode => lineData.filter(x=>x.mode===mode);

// Independent reader for the small subset emitted by the generator.
function decode(buffer) {
  let offset=0;
  const byte=()=>buffer.readUInt8(offset++);
  const number=kind=>{const x=buffer[kind](offset); offset+=4; return x;};
  const int=()=>number('readInt32LE');
  const text=()=>{
    const length=buffer.readUInt16LE(offset);
    offset+=2;
    const start=offset;
    offset+=length;
    return buffer.toString('utf8',start,offset);
  };
  function body(type) {
    if(type===1) return byte();
    if(type===3) return int();
    if(type===5) return number('readFloatLE');
    if(type===8) return text();
    if(type===9 || type===11) {
      const element=type===9?byte():3;
      const size=int();
      assert.ok(size>=0 && size<=8);
      return Array.from({length:size},()=>body(element));
    }
    assert.equal(type,10);
    const obj={};
    for(let id=byte();id;id=byte()){
      const key=text();
      assert.ok(!Object.hasOwn(obj,key));
      obj[key]=body(id);
    }
    return obj;
  }
  assert.equal(byte(),10);
  assert.equal(text(),'');
  const result=body(10);
  assert.equal(offset,buffer.length);
  return result;
}

test('Carrack makes one new chest cart and carries neither saved items nor world blocks',()=>{
  for(const [name,custom,tagged] of [['air',true,false],['gold_block',true,false],
    ['air',false,false],['air',false,true]]) {
    const nbt=decode(template(name,custom,tagged));
    assert.equal(nbt.format_version,2);
    assert.deepEqual(nbt.size,[1,2,1]);
    const {block_indices,palette,entities}=nbt.structure;
    assert.deepEqual(block_indices,[[]]);
    assert.deepEqual(palette,{});
    assert.equal(entities.length,1);
    const [cart]=entities;
    assert.equal(cart.identifier,'minecraft:chest_minecart');
    assert.deepEqual(cart.Pos,[0.5,0.5,0.5]);
    assert.equal(cart.CustomDisplayTile,Number(custom));
    assert.equal(cart.DisplayOffset,6);
    assert.deepEqual(cart.DisplayBlock,{name:'minecraft:'+name,states:{},version:18168865});
    assert.equal(cart.CustomName,tagged?'carrack':undefined);
    for(const k of ['ChestItems','Items','UniqueID','OwnerID']) assert.ok(!(k in cart));
  }
  assert.throws(()=>template('other'));
});

test('Carrack release files match the isolated worlds and have no lab script or chest assets',()=>{
  const root=mkdtempSync(join(tmpdir(),'carrack-'));
  try {
    const out=join(root,'demo');
    build(out);
    const archive=unzipSync(readFileSync(join(out,'CarrackShop.mcaddon')));
    assert.deepEqual(Object.keys(archive).sort(),['CarrackMarker.mcpack','CarrackShop.mcpack']);
    const uuids=new Set();
    for(const [name,data] of Object.entries(demos())) {
      const files=unzipSync(archive[name]??readFileSync(join(out,name)));
      assert.deepEqual(Object.keys(files).sort(),Object.keys(data).sort());
      const manifest=json(files['manifest.json']);
      const {header,modules}=manifest;
      for(const {uuid} of [header,...modules]) {
        assert.match(uuid,/^[a-f0-9-]{36}$/);
        assert.ok(!uuids.has(uuid));
        uuids.add(uuid);
      }
      assert.equal(modules.length,1);
      assert.ok(['data','resources'].includes(modules[0].type));
      assert.deepEqual(Object.fromEntries(Object.entries(files).map(([k,v])=>[k,sha(v)])),values.demos[name]);
      assert.equal(Object.keys(files).length,3);
      assert.ok(Object.keys(files).every(k=>['manifest.json','pack_icon.png','entity/chest_minecart.entity.json',
        'structures/aw_carrack/bare.mcstructure','structures/aw_carrack/shop.mcstructure'].includes(k)));
    }
  } finally {
    rmSync(root,{recursive:true,force:true});
  }
});

test('Carrack variants separate model parts, script scale, conditional rendering and block data',()=>{
  const desc=k=>appearance(k)['entity/chest_minecart.entity.json']['minecraft:client_entity'].description;
  assert.deepEqual(appearance('stock'),{});
  assert.deepEqual(appearance('blank'),{});
  assert.equal(desc('scale').scripts.scale,'0.0');
  assert.equal(desc('gates').render_controllers[0]['controller.render.minecart'],'0.0');
  assert.deepEqual(desc('bones').render_controllers,['controller.render.aw_carrack_hidden']);
  assert.equal(desc('lower').scripts.scale,desc('upper').scripts.scale);
  const sample=bytes('src/examples/Carrack.mdx').toString().trim().split('\n').slice(1,-1).join('\n');
  assert.equal(JSON.parse(sample).scale,desc('lower').scripts.scale);
  const packed=packs('blank',50).behavior_packs['structures/aw/carrack.mcstructure'];
  assert.ok(packed.equals(demos()['Carrack.mcpack']['structures/aw_carrack/bare.mcstructure']));
});

test('Ten fresh diagnostic worlds preserve the ordinary chest and double chest controls',()=>{
  assert.equal(values.lab.length,10);
  for(const {name,transfers,opens} of values.lab) {
    const records=modeLogs(name);
    const aim=records.find(r=>r.label==='aim');
    assert.deepEqual(aim.aim,['minecraft:chest_minecart']);
    assert.deepEqual(aim.chests,[27,54,54]);
    assert.deepEqual(aim.empty,[27,54,54]);
    assert.equal(aim.slots,27);
    assert.equal(aim.free,27);
    assert.equal(aim.playerFree,34);
    assert.equal(records.at(-1).removed,true);
    assert.ok(opens.length>0 && opens.every(o=>o.actor && o.type===0));
    if(transfers.length===0) continue;
    for(const [label,marks,free] of [['filled',[1,0,1],26],['reopen',[1,0,1],26],['returned',[1,1,0],27]]) {
      const r=records.find(r=>r.label===label);
      assert.deepEqual(r.values,marks);
      assert.equal(r.free,free);
    }
  }
});

test('Player slot 2 and storage slot 13 round trip through the UI, including release world reloads',()=>{
  const moved=[...values.lab,...values.standalone].filter(x=>x.transfers.length);
  assert.equal(moved.length,10);
  for(const {name,opens,transfers} of moved){
    assert.equal(opens.length,2);
    assert.ok(opens[0].packet<transfers[0].packet && opens[1].packet>transfers[1].packet);
    assert.ok(opens[1].packet<transfers[2].packet);
    assert.deepEqual(transfers.map(r=>r.from),[[28,2],[59,0],[7,13],[59,0]],name);
    assert.deepEqual(transfers.map(r=>r.to),[[59,0],[7,13],[59,0],[28,2]],name);
    assert.ok(transfers.every(r=>r.count===1));
    if(values.standalone.some(s=>s.name===name)) assert.ok(values.images[name+'-rejoin']);
  }
  assert.equal(values.summon.length,3);
  assert.ok(values.summon.every(r=>r.name===''));
});

test('The custom flag and follow-up block change are kept distinct',()=>{
  const target=key=>values.lab.find(x=>x.name===key).spawn;
  assert.equal(target('stock').fields[2],0);
  assert.equal(target('blank').fields[2],1);
  assert.equal(target('crate').fields[2],0);
  assert.deepEqual(target('blank').fields,target('fruit').fields);
  const update=values.goldUpdate;
  assert.equal(update.runtime,target('fruit').runtime);
  assert.ok(update.packet>target('fruit').packet);
  assert.notEqual(update.fields[0],target('fruit').fields[0]);
});

test('The in-game Carrack captures match their original digests',()=>{
  for(const [tag,hash] of Object.entries(values.images)) {
    const image=bytes('static/img/design/addon-runtime/carrack-'+tag+'.jpg');
    assert.equal(sha(image),hash,tag);
  }
});
