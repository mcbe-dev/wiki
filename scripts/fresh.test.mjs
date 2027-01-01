import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const {lab,reopen,split,pair,guide} = JSON.parse(readFileSync('trials/addon-runtime/results/fresh.json'));
const rows=key=>lab.filter(r=>r[0]===key);
test('component availability and ordinary write control',()=>{
  assert.equal(rows('probe').length,7);
  for(const [,id,max,direct,has,n] of rows('probe')){
    assert.equal(direct,max===1?731:'UnsupportedFunctionalityError');
    assert.equal(has,id.startsWith('fresh:'));
    assert.equal(n,has?731:null);
  }
});
test('stack predicate and actual chest agree',()=>{
  assert.equal(rows('merge').length,9);
  for(const [,id,value,ok,left,slots] of rows('merge')){
    assert.equal(ok,value===731);
    assert.equal(left,0);
    assert.deepEqual(slots.map(r=>r.slice(1,4)),ok?[[id,5,731]]:[[id,3,731],[id,2,value]]);
  }
  assert.deepEqual(rows('overflow')[0][1].map(r=>r.slice(2,4)),[[64,731],[2,731]]);
  assert.deepEqual(rows('erased')[0].slice(1),[true,[[0,'fresh:key64',5,null,false]]]);
  assert.match(rows('missing')[0][1],/not found/);
});
test('entity binding, item entities, pickup, restart and manual split',()=>{
  assert.deepEqual(rows('bind')[0],['bind',false,true,'minecraft:cow']);
  assert.deepEqual(rows('ground').map(r=>r.slice(1)),rows('pickup')[0][1].map(r=>r.slice(1)));
  assert.deepEqual(rows('stored')[0][1],reopen[0][1]);
  assert.deepEqual(reopen[1],['resolved','minecraft:cow']);
  assert.deepEqual(split[0][1].filter(r=>r[1]==='fresh:key64').map(r=>r.slice(2,4)),[[2,731],[1,731],[2,732]]);
  for(const r of split.filter(r=>r[0]==='display'))assert.deepEqual(r.slice(-2),[null,[]]);
});
test('simulated round trip and standalone demo',()=>{
  assert.deepEqual(pair[0].slice(1),pair[1].slice(1).reverse());
  assert.deepEqual(pair[0][1].map(r=>r.slice(2,4)),[[3,731],[2,732]]);
  assert.deepEqual(guide[0].slice(0,2),[[0,5,731],[1,2,732]]);
  assert.deepEqual(guide[1],guide[2]);
  assert.equal(guide[2][2][2],'minecraft:cow');
  assert.deepEqual(guide[3].slice(0,2),[[0,10,731],[1,4,732]]);
});
