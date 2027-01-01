import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const t = JSON.parse(readFileSync('trials/addon-runtime/results/pindrop.json'));
test('observer packet counts at matched positions',()=>{
  assert.deepEqual(t.runs.map(r=>[r[0],r[6]]),[['self',50],['other',0],['all',50],['other',0]]);
  assert.equal(t.capture.length,300);
  for(const [,start,end,a,b,out,inc] of t.runs){
    const packets=t.capture.filter(r=>r[0]>=start && r[0]<=end);
    assert.equal(packets[0][1],a);
    assert.equal(packets.at(-1)[1],b);
    const xs=d=>packets.filter(r=>r[2]===d).map(r=>r[3]);
    assert.equal(xs('out').length,50);
    assert.equal(out,50);
    assert.equal(xs('in').length,inc);
    assert.equal(new Set(xs('out')).size,5);
    if(inc) assert.deepEqual(xs('in'),xs('out'));
  }
  assert.deepEqual(t.demo.map(r=>r[1]),[50,50]);
});
