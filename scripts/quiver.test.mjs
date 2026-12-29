import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { actor, generate } from '../trials/addon-runtime/quiver.mjs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const report = JSON.parse(read('trials/addon-runtime/results/quiver.json'));
const e = id => actor(id)['minecraft:entity'];
const c = id => e(id).components;
const gun = id => c(id)['minecraft:shooter'];
const rows = (n, name) => report.events.filter(row => row[1] === n && row[3] === name);
const turn = n => rows(n,'begin')[0];
const shots = n => rows(n,'spawn');
const boxAfter = n => rows(n,'end')[0][4];
const stock = a => a.reduce((n,s) => n + (s[1] === 'arrow' ? s[2] : 0),0);
const script = read('trials/addon-runtime/quiver.js').replaceAll('\r','').trimEnd();

test('the metered turret and the inventory-only turret have identical components', () => {
  assert.deepEqual(c('list'), c('meter'));
  assert.equal(gun('meter').def, undefined);
  assert.deepEqual(gun('meter').projectiles, [{
    def: 'minecraft:arrow',
    filters: { test: 'has_equipment', subject: 'self', domain: 'inventory', value: 'minecraft:arrow' }
  }]);
  assert.equal(gun('fallback').def, 'minecraft:arrow');
  assert.equal(gun('swap').def, 'minecraft:snowball');
  assert.equal(c('meter')['minecraft:inventory'].inventory_size, 27);
  assert.deepEqual(c('meter')['minecraft:behavior.nearest_attackable_target'].entity_types[0].filters,
    {test:'is_family', subject:'other', value:'aw_q_mark'});
  assert.equal(c('fire')['minecraft:behavior.fire_at_target'].projectile_def,'minecraft:arrow');
  assert.deepEqual(e('gate').component_groups['aw:ready']['minecraft:shooter'],gun('plain'));
});

test('only a new arrow from the enabled turret debits its first live slot', () => {
  let hook;
  const world = { afterEvents: { entitySpawn: { subscribe(fn) { hook=fn; } } } };
  const source = script.replace(/^import .*?;\s*/, '').replace('export function','function');
  runInNewContext(source, { world, EntityInitializationCause: { Loaded:'Loaded' } });
  const contents = [{typeId:'minecraft:stick', amount:7},undefined,{typeId:'minecraft:arrow', amount:2, label:'kept'},
    {typeId:'minecraft:arrow', amount:1}];
  const box = { isValid: true, size: contents.length, getSlot(i) {
    return {
      hasItem: () => Boolean(contents[i]),
      get typeId(){ return contents[i].typeId; },
      get amount(){ return contents[i].amount; },
      set amount(n){ assert.ok(n>0); contents[i].amount=n; },
      setItem(item) { contents[i]=item; }
    };
  } };
  const owner = { typeId:'aw:q_meter', getComponent: () => ({container:box}) };
  const entity = { isValid:true, typeId:'minecraft:arrow', getComponent: () => ({owner}),
    remove(){ this.isValid = false; } };
  hook({entity, cause:'Loaded'});
  hook({entity:{...entity,typeId:'minecraft:snowball'},cause:'Spawned'});
  owner.typeId='aw:q_list';
  hook({entity,cause:'Spawned'});
  owner.typeId='aw:q_meter';
  assert.equal(contents[2].amount,2);
  const fire = () => hook({entity,cause:'Spawned'});
  fire();
  assert.deepEqual(contents[2],{typeId:'minecraft:arrow',amount:1,label:'kept'});
  fire();
  assert.equal(contents[2],undefined);
  assert.equal(contents[3].amount,1);
  fire();
  assert.equal(contents[3],undefined);
  assert.ok(entity.isValid);
  fire();
  assert.equal(entity.isValid,false);
  assert.equal(contents[0].amount,7);
});

test('the two demo packs include the live debit script but leave out the scripted test arena', () => {
  const dir=mkdtempSync(join(tmpdir(),'quiver-'));
  try {
    const path=join(dir,'demo.mcaddon');
    generate(path,true);
    const outer=unzipSync(readFileSync(path));
    const packs=['BP','RP'].map(s=>unzipSync(outer['Quiver-'+s+'.mcpack']));
    const [bp,rp]=packs;
    const json=b=>JSON.parse(Buffer.from(b));
    const manifest=json(bp['manifest.json']);
    assert.equal(manifest.dependencies[0].uuid,json(rp['manifest.json']).header.uuid);
    assert.equal(manifest.dependencies[1].version,'2.12.0');
    assert.equal(manifest.modules[1].entry,'scripts/quiver.js');
    assert.equal(Buffer.from(bp['scripts/quiver.js']).toString().replaceAll('\r','').trimEnd(),script);
    assert.deepEqual(Object.keys(bp).sort(),['entities/mark.json','entities/meter.json','manifest.json','scripts/quiver.js']);
    for (const name of ['meter','mark']) {
      assert.deepEqual(json(bp['entities/'+name+'.json']),actor(name,true));
      assert.equal(json(rp['entity/'+name+'.entity.json'])['minecraft:client_entity'].description.identifier,
        'aw:q_'+name);
    }
  } finally {
    rmSync(dir,{recursive:true,force:true});
  }
});

test('the same reserve gates a conditional list but does not pay for its shots', () => {
  assert.deepEqual(turn(2).slice(4),['list','sweep']);
  assert.deepEqual(shots(2).slice(0,4).map(r=>r[2]),[70,91,112,133]);
  assert.ok(shots(2).slice(0,4).every(r=>stock(r[7])===1));
  assert.ok(shots(2).every(r=>r[5]==='arrow'&&stock(r[7])>0));
  assert.deepEqual(boxAfter(2),[[0,'arrow',2],[5,'arrow',1],[12,'stick',7]]);
  assert.ok(!shots(2).some(r=>r[2]>=138&&r[2]<198));
  assert.equal(shots(2)[4][2],217);
  for(const n of [1,3]){
    assert.ok(shots(n).some(r=>stock(r[7])===0&&r[5]==='arrow'));
    assert.deepEqual(boxAfter(n),boxAfter(2));
  }
  assert.ok(shots(4).every(r=>r[5]===(stock(r[7])?'arrow':'snowball')));
  assert.equal(new Set(shots(4).map(r=>r[5])).size,2);
});

test('spending at spawn bills misses and restarts after the last slot empties', () => {
  assert.deepEqual(turn(7).slice(4),['meter','sweep']);
  assert.deepEqual(shots(7).map(r=>r[2]),[68,215,236,299]);
  assert.deepEqual(shots(7).map(r=>stock(r[7])),[0,1,0,0]);
  assert.equal(rows(7,'hit').length,2);
  assert.deepEqual(boxAfter(7),[[12,'stick',7]]);
  assert.deepEqual(shots(8).map(r=>r[7]),[
    [[0,'stick',7],[5,'arrow',1],[26,'arrow',1]], [[0,'stick',7],[26,'arrow',1]], [[0,'stick',7]]
  ]);
  assert.equal(shots(9).length,1);
  assert.deepEqual(boxAfter(9),[]);
});

test('no shot without a target or behind a wall and no cross-charge between turrets', () => {
  assert.equal(turn(10)[5],'alone');
  assert.equal(shots(10).length,0);
  assert.equal(stock(boxAfter(10)),3);
  assert.deepEqual(rows(11,'wall').map(r=>[r[2],r[4]]),[[0,true],[60,false]]);
  assert.deepEqual(shots(11).map(r=>r[2]),[82,103,124]);
  assert.deepEqual(boxAfter(11),[[0,'stick',7]]);
  assert.equal(turn(12)[5],'pull');
  assert.equal(shots(12).length,0);
  assert.deepEqual(shots(13).map(r=>r[6]),['gun','gun2','gun','gun']);
  assert.deepEqual(shots(13)[1][7],[]);
  assert.deepEqual(rows(13,'doneCase')[0][6],[]);
  assert.deepEqual(boxAfter(13),[[0,'stick',7]]);
});

test('the corrected delayed goal and the sensor gate by presence without consuming',()=>{
  assert.deepEqual(turn(5).slice(4),['fire','sweep']);
  assert.deepEqual(turn(6).slice(4),['gate','sweep']);
  for (const n of [5,6]) {
    assert.ok(shots(n).every(r=>stock(r[7])>0));
    assert.deepEqual(boxAfter(n),boxAfter(2));
  }
  assert.equal(shots(21).length,7);
  assert.deepEqual(boxAfter(21),[[26,'arrow',1]]);
  for (const n of [14,19]) assert.equal(shots(n).length,0);
  assert.equal(shots(20).length,6);
  assert.ok(shots(20).every(r=>stock(r[7])===0));
});

test('rapid withdrawal samples distinguish a same-tick event from an earlier removal',()=>{
  assert.equal(turn(24)[4],'fire');
  assert.equal(rows(24,'edit')[0][0],shots(24)[0][0]);
  assert.deepEqual(shots(24)[0][7],[]);
  assert.equal(rows(24,'hurt')[0][2],14);
  for(const n of [29,30,31,32]) {
    assert.equal(turn(n)[4],'meter');
    assert.equal(shots(n).length,0);
    assert.deepEqual(rows(n,'edit')[0][4],[]);
  }
  for(const n of [27,28]) assert.ok(shots(n)[0][0]<rows(n,'edit')[0][0]);
});

test('both automatic queues ran to completion with matching spawn and contact totals',()=>{
  assert.equal(report.events.length,781);
  assert.equal(report.events.filter(r=>r[1]==='done').length,2);
  assert.ok(!report.events.some(r=>r[1]==='fault'));
  for(let n=1;n<=21;n++) {
    assert.equal(turn(n)[2],0);
    assert.equal(rows(n,'end')[0][2],n<=7?360:150);
    assert.deepEqual(rows(n,'doneCase')[0].slice(4,6),[shots(n).length,rows(n,'hit').length]);
  }
});

test('the filter-only archive cannot run debit or test scripts',()=>{
  const dir=mkdtempSync(join(tmpdir(),'quiver-filter-'));
  try {
    const path=join(dir,'gate.mcaddon');
    generate(path,false,true);
    const outer=unzipSync(readFileSync(path));
    const bp=unzipSync(outer['QuiverFilter-BP.mcpack']);
    const rp=unzipSync(outer['QuiverFilter-RP.mcpack']);
    const json=b=>JSON.parse(Buffer.from(b));
    const m=json(bp['manifest.json']);
    assert.deepEqual(m.modules.map(v=>v.type),['data']);
    assert.deepEqual(m.dependencies,[{uuid:json(rp['manifest.json']).header.uuid,version:[1,0,0]}]);
    assert.deepEqual(Object.keys(bp).sort(),['entities/list.json','entities/mark.json','manifest.json']);
    assert.deepEqual(json(bp['entities/list.json']),actor('list',true));
  } finally {rmSync(dir,{recursive:true,force:true});}
});

test('the bilingual guides share the exact tested slot and spawn code',()=>{
  const mdx=read('src/examples/Quiver.mdx').replaceAll('\r','');
  const parts=JSON.parse(mdx.match(/```json[^\n]*\n([\s\S]*?)```/)[1]);
  for(const [key,value] of Object.entries(parts)) assert.deepEqual(value,c('meter')[key]);
  assert.equal(mdx.match(/```js [^\n]*\n([\s\S]*?)```/)[1].trimEnd(),script);
  assert.deepEqual(readdirSync(new URL('static/img/design/addon-runtime/quiver/',root)).sort(),
    report.screens.map(k=>k+'.png').sort());
  for(const base of ['docs/','i18n/en/docusaurus-plugin-content-docs/current/']){
    const p=read(base+'content/entities.mdx');
    for(const key of ['<Quiver />','quiver/loaded.png','quiver/spent.png','aw:q_meter','aw:q_list']){
      assert.ok(p.includes(key),key);
    }
  }
});
