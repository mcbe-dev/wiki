import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { unzipSync } from 'fflate';
import { actor, ammo, generate } from '../trials/addon-runtime/retaliation.mjs';

const root=new URL('../',import.meta.url);
const read=name=>readFileSync(new URL(name,root),'utf8');
const report=JSON.parse(read('trials/addon-runtime/results/retaliation.json'));
const e=(name,probe=true)=>actor(name,probe)['minecraft:entity'];
const p=name=>e(name).components['minecraft:projectile'];
const rows=n=>report.events.filter(r=>r[1]===n);
const event=(n,tag)=>rows(n).find(r=>r[3]===tag);
const hit=n=>rows(n).find(r=>r[3]==='hurt'&&r[4]==='red'&&r[6]==='projectile');
const strike=(n,who)=>rows(n).some(r=>r[3]==='hurt'&&r[4]===who&&r[6]==='entityAttack'&&r[7]==='red');

test('the defender can retaliate but has no autonomous target selection',()=>{
  const g=e('sentry');
  assert.ok(g.components['minecraft:behavior.hurt_by_target']);
  assert.ok(g.components['minecraft:behavior.melee_attack']);
  assert.equal(g.components['minecraft:behavior.nearest_attackable_target'],undefined);
  assert.equal(g.components['minecraft:on_target_acquired'].event,'aw:seen');
  assert.deepEqual(g.events['aw:seen'].sequence.slice(1).map(x=>x.filters.subject),['target','target','target']);
  assert.equal(e('sentry',false).description.properties,undefined);
});

test('the comparison changes the runtime ID while retaining the impact payload',()=>{
  for(const k of ['plain','old','snow','arrow','ball']) {
    assert.deepEqual(p(k).on_hit,p('plain').on_hit);
    assert.equal(p(k).on_hit.impact_damage.destroy_on_hit,false);
    assert.equal(e('gun_'+k).component_groups['aw:aim']['minecraft:shooter'].def,ammo(k));
  }
  assert.equal(e('old').description.runtime_identifier,undefined);
  for(const [name,id] of [['snow','snowball'],['arrow','arrow'],['ball','fireball']]) {
    assert.equal(e(name).description.runtime_identifier,'minecraft:'+id);
    assert.deepEqual(p(name),p('old'));
  }
  assert.equal(ammo('fire'),'minecraft:fireball');
  assert.equal(ammo('small'),'minecraft:small_fireball');
  assert.equal(p('tip').on_hit.impact_damage.destroy_on_hit,true);
});

test('changing owner changes contact source without redirecting a plain projectile hit',()=>{
  for(const [n,owner] of [[2,'blue'],[3,'none'],[4,'green']]) {
    assert.equal(event(n,'manual')[4],owner);
    assert.equal(event(n,'contact')[5],owner);
    assert.deepEqual(hit(n).slice(5,9),[3,'projectile','shot','shot']);
    assert.equal(event(n,'acquired')[9],3);
    assert.ok(event(n,'end')[4][0]>8);
  }
  assert.equal(event(1,'acquired'),undefined);
  assert.deepEqual(event(1,'end')[8].slice(0,3),[80,80,80]);
  assert.equal(event(5,'melee')[4],'shot');
  assert.ok(strike(5,'shot'));
  assert.deepEqual(event(5,'parked')[4],[3.5,65,5.5]);
});

test('with a known owner the same payload can yield three different targets',()=>{
  for(const n of [5,6]) {
    assert.equal(event(n,'acquired')[9],3);
    assert.ok(strike(n,'shot'));
  }
  for(const n of [7,10,11]) {
    assert.deepEqual(hit(n).slice(5),[3,'projectile','shot','shot']);
    assert.equal(event(n,'acquired'),undefined);
    assert.equal(event(n,'melee'),undefined);
    assert.deepEqual(event(n,'end')[4],[3.5,64,0.5]);
  }
  for(const n of [8,9]) {
    assert.deepEqual(hit(n).slice(5),[3,'projectile','blue','shot']);
    assert.equal(event(n,'acquired')[9],1);
    assert.ok(strike(n,'blue'));
  }
  assert.equal(rows(9).filter(a=>a[3]==='hurt'&&a[6]==='fireTick').length,4);
});

test('automatic snowball runtime shots and manual shots expose different attackers',()=>{
  for(const n of [16,30,37]) {
    assert.equal(event(n,'native')[4],'blue');
    assert.equal(event(n,'contact')[5],'blue');
    assert.deepEqual(hit(n).slice(5),[3,'projectile','blue','shot']);
    assert.equal(event(n,'acquired')[9],1);
    assert.ok(strike(n,'blue'));
  }
  for(const n of [7,11,36]){
    assert.equal(event(n,'manual')[4],'blue');
    assert.equal(event(n,'contact')[5],'blue');
    assert.equal(hit(n)[7],'shot');
    assert.equal(event(n,'acquired'),undefined);
    assert.equal(event(n,'melee'),undefined);
  }
  for(const n of [14,15]) {
    assert.equal(event(n,'native')[4],'blue');
    assert.equal(hit(n)[7],'shot');
    assert.equal(event(n,'acquired')[9],3);
    assert.ok(event(n,'end')[4][0]>8);
  }
  assert.ok(!hit(19));
  assert.equal(event(19,'native')[5][1],63.5);
});

const route=(n,s)=>report.routes.filter(x=>x[1]===n&&x[3]===s);
test('owner edits after native launch change the reported source, with three different retaliations',()=>{
  for(const [n,who,focus] of [[8,'blue',1],[9,'shot',3],[10,'green',2]]) {
    assert.equal(route(n,'native')[0][4],'blue');
    assert.equal(route(n,'swapped')[0][4],'green');
    assert.deepEqual(route(n,'contact')[0].slice(4,8),['red','green','shot','green']);
    assert.deepEqual(route(n,'hurt')[0].slice(4),['red',3,'projectile',who,'shot']);
    assert.equal(route(n,'acquired')[0][9],focus);
    assert.equal(route(n,'melee')[0][4],who);
    assert.ok(route(n,'hurt').some(r=>r[4]===who&&r[6]==='entityAttack'&&r[7]==='red'));
  }
});
test('using an armed actor or assigning owner after shoot does not recover manual snowball retaliation',()=>{
  for(const n of [4,5,6,7,18,20]) {
    assert.equal(route(n,'contact')[0][5],'blue');
    assert.equal(route(n,'hurt')[0][7],'shot');
    assert.equal(route(n,'acquired').length,0);
    assert.equal(route(n,'melee').length,0);
  }
  for(const n of [2,17,19]) {
    assert.equal(route(n,'contact')[0][5],'blue');
    assert.equal(route(n,'hurt')[0][7],'blue');
    assert.equal(route(n,'melee')[0][4],'blue');
  }
});

test('the demo contains data-driven sentry and three shooters, no tracking scripts',()=>{
  const dir=mkdtempSync(join(tmpdir(),'retaliation-'));
  try {
    const f=join(dir,'demo.mcaddon');
    generate(f,true);
    const outer=unzipSync(readFileSync(f));
    const [bp,rp]=['BP','RP'].map(k=>unzipSync(outer['Retaliation-'+k+'.mcpack']));
    const decode=v=>JSON.parse(Buffer.from(v));
    const manifest=decode(bp['manifest.json']);
    assert.equal(manifest.dependencies[0].uuid,decode(rp['manifest.json']).header.uuid);
    assert.deepEqual(manifest.modules.map(m=>m.type),['data']);
    assert.equal(manifest.dependencies.length,1);
    assert.equal(Object.keys(bp).length,8);
    assert.deepEqual(decode(bp['entities/sentry.json']),actor('sentry',false));
    for(const name of ['dart','flake','tip']) {
      const k='gun_'+name;
      assert.deepEqual(decode(bp['entities/'+name+'.json']),actor(name,false));
      assert.deepEqual(decode(bp['entities/'+k+'.json']),actor(k,false));
      const timer=e(k,false).component_groups['aw:clock']['minecraft:timer'];
      assert.deepEqual(timer.time,{min:1.9,max:1.9});
      assert.equal(timer.time_down_event.event,'aw:rest');
      assert.equal(p(name).on_hit.impact_damage.destroy_on_hit,true);
      assert.ok(rp['entity/'+name+'.entity.json']);
    }
  }finally{rmSync(dir,{recursive:true,force:true});}
});

test('the actual fireball has a separate blast and an initial contact that points to the shooter',()=>{
  assert.equal(event(19,'contact'),undefined);
  assert.equal(route(28,'melee')[0][2],119);
  assert.equal(route(28,'melee')[0][4],'blue');
  assert.equal(event(19,'acquired'),undefined);
  for(const n of [14,15]) {
    const hits=route(n,'hurt');
    assert.deepEqual(hits[0].slice(4),['red',6,'projectile','blue','shot']);
    assert.equal(hits[1][6],'entityExplosion');
    assert.equal(hits[1][7],'shot');
    assert.equal(route(n,'acquired')[0][9],1);
  }
  assert.deepEqual(route(13,'contact')[0].slice(4,7),['red','none','shot']);
  assert.equal(route(13,'melee').length,0);
  for(const n of [11,12])assert.equal(route(n,'melee')[0][4],'blue');
});

test('the shared snippets use the tested projectile and shooter group',()=>{
  const snippet=read('src/examples/Retaliation.mdx');
  const [aim,projectile]=[...snippet.matchAll(/```json[^\n]*\n([\s\S]*?)```/g)].map(m=>JSON.parse(m[1]));
  assert.deepEqual(aim['aw:aim'],e('gun_flake',false).component_groups['aw:aim']);
  assert.deepEqual(projectile,actor('flake',false));
  assert.match(snippet,/projectile\.owner = shooter;\s+projectile\.shoot\(velocity\);/);
});

test('replay logs match the archive and both guides show actual comparisons',()=>{
  const folder='static/img/design/addon-runtime/retaliation/';
  assert.deepEqual(readdirSync(new URL(folder,root)).sort(),report.screens.map(k=>k+'.png').sort());
  for(const [collection,total]of [[report.events,34],[report.routes,24]]) {
    const auto=collection.slice(0,collection.findIndex(r=>r[1]==='done'));
    assert.equal(auto.filter(r=>r[3]==='begin').length,total);
    assert.equal(auto.filter(r=>r[3]==='end').length,total);
    assert.ok(!collection.some(r=>r[1]==='fault'));
  }
  for(const base of ['docs/','i18n/en/docusaurus-plugin-content-docs/current/']) {
    const p=read(base+'content/entities.mdx');
    for(const key of ['<Retaliation />','retaliation/snow-manual.png','retaliation/snow-native.png','aw:ret_gun_flake']) {
      assert.ok(p.includes(key),key);
    }
  }
});
