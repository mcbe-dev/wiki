import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {compare,verifyBus} from './regression.mjs';
import snapshot from '../static/ai/knowledge.json' with {type:'json'};

test('replay a real 400-tick log and detect drift or partial captures',()=>{
  const text=fs.readFileSync('trials/hud-bus/windows-1.26.71.1.txt','utf8');
  assert.deepEqual(verifyBus(text).map(r=>r.differences),[[],[]]);
  assert.deepEqual(verifyBus(text.replace('1512','1520'))[0].differences,['chars']);
  assert.throws(()=>verifyBus(text.replace('400','50')));
  assert.throws(()=>verifyBus(''));
});

test('do not pass held measurements, result pointers or under-sampled runs',()=>{
  const rows=compare(snapshot,snapshot);
  assert.ok(rows.some(r=>r.status==='same'));
  assert.ok(rows.some(r=>r.status==='review'));
  assert.ok(rows.every(r=>r.status!=='same'||r.baseline.every(x=>x.status==='observed')));
  const run={build:'1.0.0',platform:'Windows',value:'8',status:'observed',input:'mouse'};
  const snap=(...runs)=>({experiments:[{id:'x',runs}]});
  const check=(v,across)=>compare(snap(run),snap({...run,...v}),across)[0].status;
  assert.equal(check({value:'7'}),'changed');
  assert.equal(check({input:'touch'}),'missing');
  assert.equal(check({build:'1.0.1'}),'missing');
  assert.equal(check({build:'1.0.1'},true),'same');
  assert.equal(check({status:'hold'}),'review');
  assert.equal(compare(snap(run),snap(run,run))[0].status,'repeat-count');
});
