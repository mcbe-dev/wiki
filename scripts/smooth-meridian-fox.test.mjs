import {test} from 'node:test';
import assert from 'node:assert/strict';
import {smoothFox} from './smooth-meridian-fox.mjs';

test('fox swing eases into two cycles and keeps ear and head motion coupled', () => {
  const bones = {head:{},tail:{},ear1:{},ear3:{},body:{position:[1,2,3]}};
  smoothFox({animations:{'animation.modelling.metronome_fox.tick':{animation_length:2.4,bones}}});
  const z = Object.values(bones.tail.rotation).map(v=>v[2]);
  assert.equal(z.length,49);
  assert.deepEqual([0,6,12,18,24,30,36,48].map(i=>z[i]),[0,30,0,-30,0,30,0,0]);
  assert.ok(Math.max(...z.slice(1).map((n,i)=>Math.abs(n-z[i]))) < 9.56);
  for (const [t,[,,tail]] of Object.entries(bones.tail.rotation)) {
    const left = bones.ear1.rotation[t][0];
    const right = bones.ear3.rotation[t][0];
    assert.equal(left*right,0);
    assert.ok(Math.abs(left-right-tail*.4)<.001);
    assert.ok(Math.abs(bones.head.rotation[t][2]+tail/6)<.001);
  }
  assert.deepEqual(bones.body.position,[1,2,3]);
});
