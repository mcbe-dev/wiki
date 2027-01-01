import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const t = JSON.parse(readFileSync('trials/addon-runtime/results/tally.json'));
test('world key checkpoints and fresh process read',()=>{
  assert.deepEqual(t.windows.filter(r=>r[2]==='count').map(r=>r[3]),[500,501,1000,2048,4096]);
  assert.deepEqual(t.windows.find(r=>r[0]==='read').slice(3),[4096,118784,4096,4096,16]);
  assert.deepEqual(t.demo.map(r=>r.slice(3)),[[64,5056],[64,5056],[64,5056],[0,0]]);
});
test('matched save schedules, warning windows and persistence',()=>{
  for(const key of ['idle','tiny','half','same','rewrite']){
    assert.equal(t[key].at(-1)[2],'done');
    assert.ok(!t[key].some(r=>r[0]==='warning'));
    const s=t['save'+key];
    if(['same','rewrite'].includes(key)) continue;
    for(const marker of ['hold','ready','resumed']) assert.equal(s.filter(r=>r[0]===marker).length,5);
    assert.deepEqual(s.filter(r=>r[0]==='warning').map(r=>r[1]),key==='half'?[12.29,18.44,18.44]:[24.59,36.88,36.88]);
    assert.deepEqual(s.at(-1).slice(2),t[key].at(-1).slice(2));
  }
  assert.deepEqual(t.restart[0].slice(3),[385,12293012,384,384,32000]);
});
