import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { actor, carts, files, generate } from '../trials/addon-runtime/sidecars.mjs';

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8').replaceAll('\r','');
const record = JSON.parse(read('trials/addon-runtime/results/sidecars.json'));
const { restore, early } = record;
const source = read('trials/addon-runtime/sidecars.js');
const get = (rows,stage,k) => rows.findLast(r=>r[1]===stage && r[2]===k);
const watch = (rows,k,t) => {
  const id = get(rows,'built',k)[3][0];
  const a = rows.find(r=>r[1]==='watch' && r[2]===id && r[3]===t);
  const at = rows.find(r=>r[1]==='load' && r[2][0]===id)[0];
  assert.equal(a[0],at+t);
  return a[4];
};

test('seat group, temporary and physics controls are separate',()=>{
  const ent=k=>actor(k)['minecraft:entity'];
  const c=k=>ent(k).components;
  assert.equal(carts.length,12);
  assert.deepEqual(ent('group').component_groups['aw:bench']['minecraft:rideable'],c('edge')['minecraft:rideable']);
  assert.ok(!c('plain')['minecraft:persistent'] && !c('soft')['minecraft:persistent']);
  assert.deepEqual(c('narrow')['minecraft:physics'],{has_gravity:false,has_collision:false});
  assert.ok(c('fleet')['minecraft:transient'] && c('cap')['minecraft:persistent']);
  for(const k of ['auto','auto_short']){
    const names=c(k)['minecraft:addrider'].riders.map(v=>v.entity_type.slice(6));
    assert.equal(names.length,2);
    for(const name of names)assert.equal(Boolean(c(name)['minecraft:transient']), k==='auto_short');
  }
});

test('demo archive has six matched actors, linked BP/RP and no lab commands',()=>{
  const dir=mkdtempSync(join(tmpdir(),'sc-demo-'));
  try {
    const dest=join(dir,'demo.mcaddon');
    generate(dest,true);
    assert.throws(()=>generate(dest,true),{code:'EEXIST'});
    const outer=unzipSync(readFileSync(dest));
    const bp=unzipSync(outer['Sidecars-BP.mcpack']), rp=unzipSync(outer['Sidecars-RP.mcpack']);
    const json=x=>JSON.parse(Buffer.from(x).toString('utf8'));
    const m=json(bp['manifest.json']);
    assert.equal(m.dependencies[0].uuid,json(rp['manifest.json']).header.uuid);
    assert.equal(m.dependencies[1].version,'2.12.0');
    assert.equal(Buffer.from(bp[m.modules[1].entry]).toString('utf8').replaceAll('\r',''),source);
    assert.ok(!bp['scripts/sidecars-lab.js']);
    assert.equal(Object.keys(bp).filter(k=>k.startsWith('entities/')).length,6);
    for(const k of ['patch','renew','pin','cap','pulse','flare']){
      assert.deepEqual(json(bp['entities/'+k+'.json']),actor(k));
      assert.equal(json(rp['entity/'+k+'.entity.json'])['minecraft:client_entity'].description.identifier,'aw:sc_'+k);
    }
    assert.ok(files(true)['behavior_packs/probe/scripts/sidecars-lab.js']);
  } finally {rmSync(dir,{recursive:true,force:true});}
});

test('each world began with 36 actors and reopened with 11 empty cart load callbacks',()=>{
  for(const rows of [restore,early]){
    assert.deepEqual(rows.filter(r=>r[1]==='session').map(r=>r[2]),[1,2]);
    assert.equal(get(rows,'count','built')[3],36);
    const ids=new Set();
    for(const k of carts){
      const r=get(rows,'built',k);
      ids.add(r[3][0]);
      assert.equal(r[4].length,2);
      for (const lamp of r[5]) { ids.add(lamp[0]); assert.equal(lamp[3],r[3][0]); }
    }
    assert.equal(ids.size,36);
    const hosts=rows.filter(r=>r[1]==='load' && carts.includes(r[2][1]));
    assert.equal(hosts.length,11);
    for(const h of hosts) assert.deepEqual(h[3],[]);
  }
});

test('boundary carts differ at +1, all six untouched layouts kept both original IDs',()=>{
  for(const k of ['edge','group']){
    const [one,two]=get(restore,'built',k)[4];
    assert.deepEqual(watch(restore,k,1),[one]);
    const at=id=>restore.find(r=>r[1]==='load'&&r[2][0]===id)[0];
    assert.equal(at(two)-at(one),2);
    assert.deepEqual(watch(early,k,1),get(early,'built',k)[4]);
  }
  for(const k of ['base','plain','thin','edge','group','auto']){
    const ids=get(restore,'built',k)[4];
    for(const t of [5,20,39,41,70])assert.deepEqual(watch(restore,k,t),ids);
    assert.deepEqual(get(restore,'check',k)[4],ids);
  }
});

test('transient occupants disappeared even with addrider, transient host left detached lamps',()=>{
  for(const rows of [restore,early]){
    for(const k of ['short','auto_short']){
      assert.deepEqual(get(rows,'check',k)[4],[]);
      assert.deepEqual(get(rows,'check',k)[5],[null,null]);
    }
    const fleet=get(rows,'check','fleet');
    assert.equal(fleet[3],null);
    assert.ok(fleet[5].every(a=>a[3]===null && a[2][1]===64));
  }
});

test('persistent repair recovers the original ID, disposable repair adds two distinct IDs',()=>{
  for(const rows of [restore,early]){
    const ids=get(rows,'built','patch')[4];
    assert.equal(get(rows,'check','off')[4].length,1);
    assert.equal(get(rows,'parked','patch')[5][1][3],null);
    assert.deepEqual(watch(rows,'patch',39),ids.slice(0,1));
    assert.deepEqual(watch(rows,'patch',41),ids);
    assert.deepEqual(watch(rows,'renew',39),[]);
    const fresh=watch(rows,'renew',41);
    assert.equal(fresh.length,2);
    assert.ok(fresh.every(id=>!get(rows,'built','renew')[4].includes(id)));
  }
});

test('immediate refill displaced the original pair, verified by a separate cart teleport',()=>{
  const race=get(early,'race','base');
  assert.deepEqual(race.slice(3,5),[0,[]]);
  assert.deepEqual(race[5].map(([id,ok])=>ok&&id),race[6]);
  const end=get(early,'check','base');
  assert.deepEqual(end[4],race[6]);
  assert.deepEqual(end[5].map(a=>a[0]),get(early,'built','base')[4]);
  assert.ok(end[5].every(a=>a[3]===null && a[2][2]===2.5));
  assert.ok(end[6].every(a=>a[3]===end[3][0] && a[2][2]===-0.5));
  assert.equal(get(restore,'count','check')[3],31);
  assert.equal(get(early,'count','check')[3],33);
});

function fixture(type='patch',accept=true) {
  const riders=[], added=[], props=new Map(), pool=new Map();
  const seats={getRiders:()=>riders,addRider:e=>{if(accept)riders.push(e);return accept;}};
  const dimension={id:'main',spawnEntity(typeId){
    const e={id:'lamp'+added.length,typeId,isValid:true,dimension,location:{x:0,y:0,z:0},
      getDynamicProperty:()=>e.owner,setDynamicProperty:(k,id)=>{e.owner=id;},
      getComponent:()=>e.riding,remove:()=>{e.isValid=false;}};
    added.push(e);pool.set(e.id,e);
    return e;
  }};
  const cart={id:'host',typeId:'aw:sc_'+type,isValid:true,dimension,location:{x:0,y:0,z:0},
    getComponent:()=>seats,getDynamicProperty:k=>props.get(k),setDynamicProperty:(k,v)=>props.set(k,v)};
  const hook={subscribe(){}};
  const fn=runInNewContext(source.replace(/^import .*$/m,'').replace('export function','function')+'\nrestore',
    {world:{afterEvents:{entityLoad:hook,entitySpawn:hook},getEntity:id=>pool.get(id)}});
  return {riders,added,props,pool,run:first=>fn(cart,first)};
}

test('missing permanent ID, changed owner, mount, type, distance or dimension prevent reattachment',()=>{
  const f=fixture();
  f.run(false); assert.equal(f.added.length,0);
  f.run(true); const lamp=f.riders.pop();
  f.pool.delete(lamp.id);f.run();assert.equal(f.added.length,2);
  f.pool.set(lamp.id,lamp);
  for(const fields of [{owner:'other'},{riding:{}},{typeId:'aw:sc_pin'},{location:{x:4.01,y:0,z:0}},{dimension:{id:'nether'}}]){
    const old={...lamp};Object.assign(lamp,fields);f.run();assert.equal(f.riders.length,1);
    Object.assign(lamp,old);lamp.riding=undefined;
  }
  lamp.location={x:4,y:0,z:0};
  f.run();f.run();assert.equal(f.riders[1],lamp);assert.equal(f.added.length,2);
});

test('disposable repair fills just the missing role and removes unsuccessful spawns',()=>{
  const f=fixture('renew');
  f.run(true);f.pool.delete(f.riders.pop().id);f.run(false);f.run(false);
  assert.equal(f.added.length,3);assert.equal(f.riders.length,2);
  assert.equal(f.props.get('aw:lamp1'),f.riders[1].id);
  const refused=fixture('renew',false);refused.run(true);
  assert.ok(refused.added.every(e=>!e.isValid));assert.equal(refused.props.size,0);
});

test('the two books share the exact recovery script and the fourteen anonymized captures',()=>{
  assert.ok(read('src/examples/Sidecars.mdx').includes(source.trim()));
  for(const root of ['docs/','i18n/en/docusaurus-plugin-content-docs/current/']){
    const page=read(root+'content/entities.mdx');
    for(const link of ['<Sidecars />','sidecars/early-split.png','results/sidecars.json','sidecars.md'])assert.ok(page.includes(link));
  }
  assert.equal(new Set(record.screens).size,14);
  for(const name of record.screens){
    const data=readFileSync(new URL('../static/img/design/addon-runtime/sidecars/'+name+'.png',import.meta.url));
    assert.equal(data.readUInt32BE(),0x89504e47);
    assert.ok(data.length>1000);
  }
});
