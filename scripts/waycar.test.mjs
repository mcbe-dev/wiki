import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { actor, files, generate } from '../trials/addon-runtime/waycar.mjs';
import { formats, versions } from '../trials/addon-runtime/waycar-formats.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8').replaceAll('\r','');
const record=JSON.parse(read('trials/addon-runtime/results/waycar.json'));
const rows=record.eventsLog;
const source=read('trials/addon-runtime/waycar.js');
const result=(event,k)=>rows.filter(r=>r[1]===event && r[2]===k);
const sample=(event,k,age)=>result(event,k).find(r=>r[3]===age);
const bp='behavior_packs/probe/', rp='resource_packs/probe/';
const home=[0.5,64,0.5], end=[10.5,64,0.5];

test('two seats, a single parcel in the array and an independently registered remote',()=>{
  const control=files(true);
  const c=actor('waycar')['minecraft:entity'].components;
  assert.equal(c['minecraft:rideable'].seat_count,2);
  assert.deepEqual(c['minecraft:addrider'],{riders:[{entity_type:'aw:parcel'}]});
  const item=JSON.parse(control[bp+'items/waypad.json'])['minecraft:item'];
  assert.ok(item.components['aw:open_pad']);
  assert.ok(control[rp+'textures/aw/waypad.png']);
  assert.ok(control[bp+'scripts/waycar-lab.js']);
  assert.equal(result('start','auto')[0][8][0],'box');
});

test('the demo contains the same travel script with neither lab nor invalid actors',()=>{
  const dir=mkdtempSync(join(tmpdir(),'waycar-'));
  try {
    const dest=join(dir,'demo.mcaddon');
    generate(dest,true);
    assert.throws(()=>generate(dest,true),{code:'EEXIST'});
    const outer=unzipSync(readFileSync(dest));
    const bpZip=unzipSync(outer['Waycar-BP.mcpack']),rpZip=unzipSync(outer['Waycar-RP.mcpack']);
    const decode=b=>Buffer.from(b).toString('utf8').replaceAll('\r','');
    const m=JSON.parse(decode(bpZip['manifest.json']));
    assert.equal(m.dependencies[0].uuid, JSON.parse(decode(rpZip['manifest.json'])).header.uuid);
    assert.deepEqual(m.dependencies.slice(1).map(d=>[d.module_name,d.version]),
      [['@minecraft/server','2.12.0'],['@minecraft/server-ui','2.4.0']]);
    assert.deepEqual(Object.keys(bpZip).filter(k=>k.startsWith('entities/')).sort(),
      ['entities/parcel.json','entities/waycar.json']);
    assert.deepEqual(Object.keys(bpZip).filter(k=>k.endsWith('.js')),['scripts/waycar.js']);
    assert.equal(decode(bpZip[m.modules[1].entry]),source);
    assert.ok(!source.includes('runCommand'));
    assert.ok(decode(rpZip['texts/ko_KR.lang']).includes('action.hint.exit.aw:waycar='));
  } finally {rmSync(dir,{recursive:true,force:true});}
});

test('only the version trial writes obsolete definitions, while keeping its pack minimum fixed',()=>{
  const controls=formats();
  assert.deepEqual(JSON.parse(controls[bp+'manifest.json']).header.min_engine_version,[1,26,70]);
  assert.equal(versions.length,10);
  for(const v of versions)for(const mode of ['single','array']){
    const k=mode+'_'+v.replaceAll('.','');
    const specimen=JSON.parse(controls[bp+'entities/'+k+'.json']);
    const expected=actor('waycar');
    expected.format_version=v;
    expected['minecraft:entity'].description.identifier='aw:'+k;
    if(mode==='single') expected['minecraft:entity'].components['minecraft:addrider']={entity_type:'aw:parcel'};
    assert.deepEqual(specimen,expected);
    assert.equal(JSON.parse(controls[rp+'entity/'+k+'.entity.json'])['minecraft:client_entity'].description.identifier,'aw:'+k);
  }
});

test('the 20 version samples distinguish rejected definitions and empty vehicles',()=>{
  assert.equal(record.formats.length,20);
  for(const v of versions){
    const lookup=key=>record.formats.find(r=>r[0]===key && r[1]===v).slice(2);
    assert.deepEqual(lookup('array'),['loaded',v==='1.21.120'?[]:['aw:parcel']]);
    assert.deepEqual(lookup('single'),v==='1.21.120'?['loaded',['aw:parcel']]:['failed','InvalidArgumentError']);
  }
  assert.equal(record.diagnostics.versionErrors,19);
  assert.equal(record.diagnostics.labErrors+record.diagnostics.demoErrors,0);
});

test('moving either rider detaches just that rider',()=>{
  for(const k of ['pilot','passenger']){
    assert.equal(result('raw',k)[0][3],true);
    for(const age of [0,1,5,16]){
      const r=sample('after',k,age);
      assert.deepEqual(r[4],home);
      assert.deepEqual(r[k==='pilot'?5:6],end);
      assert.deepEqual(r.slice(8),k==='pilot'?[['box'],'none','car','none']:[['pilot'],'car','none','none']);
    }
  }
});

test('three cart methods preserve the links and shift rider positions one tick later',()=>{
  for(const [k,status] of [['plain',null],['command',1],['try',true]]){
    assert.equal(result('raw',k)[0][3],status);
    const before=sample('before',k,0);
    for(const age of [0,1,5,16]){
      const r=sample('after',k,age);
      assert.equal(r[0]-before[0],age);
      assert.deepEqual(r[4],end);
      assert.deepEqual(r.slice(5,7).map(a=>a[0]),age?[9.84,11.16]:[-0.16,1.16]);
      assert.deepEqual(r.slice(7),[[0.5,64,7.5],['pilot','box'],'car','car','none']);
    }
  }
});

test('a block at the base fails, a low ceiling passes the cart check but fails the form',()=>{
  assert.equal(result('raw','wall')[0][3],false);
  assert.deepEqual(sample('after','wall',16)[4],home);
  assert.equal(result('raw','low')[0][3],true);
  assert.deepEqual(sample('after','low',16)[4],[10.5,64,7.5]);
  assert.deepEqual(sample('form','ceiling',16)[4],home);
  assert.equal(result('test','10 64 7')[0][3],'ceiling');
});

test('negative, elevated and ordinary inputs moved only the occupied shuttle',()=>{
  assert.equal(rows.length,151);
  const accepted=result('form','moved').filter(r=>r[3]===0);
  assert.deepEqual(accepted.map(r=>r[4]),[end,[-6.5,64,0.5],[0.5,66,-3.5]]);
  for(const r of accepted){
    const next=rows.find(x=>x[0]===r[0]+1 && x[1]==='form');
    assert.deepEqual(next.slice(7),[[0.5,64,7.5],['pilot','box'],'car','car','none']);
    assert.equal(next[5][2],next[4][2]);
    assert.equal(next[6][2],next[4][2]);
    assert.notDeepEqual(next.slice(5,7),r.slice(5,7));
  }
});

test('the real form rejected changed riders, bad input and occupancy, and respected cancellation',()=>{
  assert.equal(result('ui','open').length,8);
  assert.equal(result('ui','submit').length,7);
  assert.equal(result('ui','cancel')[0][3],'UserClosed');
  const event=result('during','none')[0];
  assert.equal(event[0]-result('ui','open')[4][0],5);
  assert.ok(event[0]<sample('form','changed',0)[0]);
  for(const label of ['changed','syntax','occupied','UserClosed'])assert.deepEqual(sample('form',label,16)[4],home);
  assert.deepEqual(sample('form','changed',0).slice(8),[['box'],'none','car','none']);
});

function fixture() {
  const events=[], calls=[];
  const ctx={
    system:{beforeEvents:{startup:{subscribe(){}}}},EquipmentSlot:{Mainhand:'main'},
    ModalFormData:class {}
  };
  const api=runInNewContext(source.replace(/^import .*$/gm,'').replaceAll('export function','function')+
      '\n({parse,crew,travel,landing})',ctx);
  const world={
    id:'minecraft:overworld',isChunkLoaded:()=>true,
    getBlock:({x,y,z})=>{events.push([x,y,z]);return {typeId:'minecraft:grass_block',isAir:y>=64};},
    getEntities:()=>[]
  };
  const riders=[];
  const car={id:'cart',typeId:'aw:waycar',isValid:true,dimension:world,location:{x:0.5,y:64,z:0.5},
    getComponent:()=>({getRiders:()=>riders}),tryTeleport:(pos,opts)=>{calls.push([pos,opts]);return true;}};
  const p={isValid:true,id:'player',held:'aw:waypad',getComponent:k=>k.includes('equippable')?
    {getEquipment:()=>({typeId:p.held})}:{entityRidingOn:car}};
  riders.push(p,{id:'box',typeId:'aw:parcel'});
  const ticket=api.crew(p);
  return {api,world,p,riders,car,calls,events,go:s=>api.travel(p,ticket,s)};
}

test('input parser accepts three whole numbers and preflight covers the entire pad',()=>{
  const f=fixture();
  for(const input of [undefined,null,'','~ 64 0','1e2 64 0','3.2 64 0','0 64 0 0','1 64 /tp','- 64 1','9'.repeat(49)])
    assert.equal(f.go(input),'syntax');
  for(const input of ['0 318 0','0 -64 0','49 64 0'])assert.equal(f.go(input),'range');
  assert.equal(f.go(' -7   64 0 '),'moved');
  assert.equal(f.calls.length,1);
  assert.deepEqual(JSON.parse(JSON.stringify(f.calls[0])),[{x:-6.5,y:64,z:0.5},{checkForBlocks:true,keepVelocity:false}]);
  assert.equal(new Set(f.events.map(String)).size,36);
  f.world.isChunkLoaded=()=>false;
  assert.equal(f.go('10 64 0'),'terrain');
  assert.equal(f.calls.length,1);
});

test('resubmission checks the remote, rider IDs and every arrival guard before a move',()=>{
  for(const [change,reason] of [
    [f=>f.p.held='other','changed'],[f=>f.p.isValid=false,'changed'],[f=>f.riders.pop(),'changed'],
    [f=>f.riders[1].typeId='minecraft:player','changed'],[f=>f.riders[1].id='new','changed'],
    [f=>f.world.id='minecraft:nether','range'],[f=>f.world.getEntities=()=>[{}],'occupied'],
    [f=>f.world.getBlock=()=>undefined,'floor'],[f=>f.world.getBlock=()=>({typeId:'minecraft:stone'}),'ceiling']
  ]){
    const f=fixture();change(f);assert.equal(f.go('10 64 0'),reason);assert.equal(f.calls.length,0);
  }
});

test('the two books share the measured logic and 23 sanitized images exist',()=>{
  for(const block of read('src/examples/Waycar.mdx').split('```js title="scripts/waycar.js"').slice(1)){
    assert.ok(source.includes(block.split('```')[0].trim()));
  }
  for(const root of ['docs/','i18n/en/docusaurus-plugin-content-docs/current/']){
    const page=read(root+'scripting/entities-and-components.mdx');
    for(const marker of ['<Waycar />','1.21.130','waycar/roof.png','results/waycar.json'])assert.ok(page.includes(marker));
  }
  assert.equal(new Set(record.screens).size,23);
  for(const name of record.screens){
    const data=readFileSync(new URL('../static/img/design/addon-runtime/waycar/'+name+'.png',import.meta.url));
    assert.equal(data.readUInt32BE(),0x89504e47);assert.ok(data.length>1000);
  }
});
