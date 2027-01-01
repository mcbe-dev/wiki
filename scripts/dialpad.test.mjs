import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/dialpad/build.mjs';
import { charge, direction, pan, windowAt } from '../trials/addon-runtime/dialpad/logic.mjs';

const log = JSON.parse(readFileSync(new URL('../trials/addon-runtime/results/dialpad.json',import.meta.url)));
test('dialpad uses one refill, two scans and no refill after removal', () => {
  let state = { clip:3, spare:9 };
  const actions = log.trace.filter(r => ['load','inspect','scan'].includes(r[1]));
  assert.deepEqual(actions.map(r=>r[1]),['inspect','load','inspect','scan','inspect','scan']);
  for (const [,op,,clip,spare,amount] of actions) {
    state = charge(state,op);
    assert.deepEqual([state.clip,state.spare,state.amount],[clip,spare,amount]);
    if (clip === 8) assert.equal(charge(state,'load').amount,0);
  }
  assert.equal(charge({clip:0,spare:0},'scan').cost,0);
  assert.equal(charge({clip:2,spare:1},'load').amount,1);
});
test('dialpad reproduces the loaded terrain and heading samples', () => {
  const here = {x:0,z:0};
  const east = pan(here,0);
  assert.deepEqual(pan(east,1),here);
  assert.deepEqual(pan(pan(here,2),3),here);
  function read(x,z) {
    if (x === 2 && z === -2) return 'gold_block';
    if (x < -2) return 'dirt';
    if (x === -2) return 'sand';
    if ((z === -2 && x<=7) || (x === 2 && z>=-1)) return 'stone';
    if (x>=4 && x<=6 && (z===2 || z===3)) return 'red_concrete';
    return 'grass_block';
  }
  const frames = log.trace.filter(r=>r[1]==='frame');
  assert.equal(frames.length,4);
  frames.forEach((row,i)=>{
    const center = i===1 ? east : here;
    assert.deepEqual(row.slice(2),[center.x,0,0,0,direction(i===3?-90:0),
      windowAt(center,here,(x,z)=>'minecraft:'+read(x,z))]);
  });
  assert.equal(windowAt(here,here,()=>undefined)[4],'0000b0000');
});
test('only the keys control replaces HUD bindings and guide ships without logging', t=>{
  const root = mkdtempSync(join(tmpdir(),'dialpad-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  build('keys',join(root,'keys'));
  const hud = JSON.parse(readFileSync(join(root,'keys/resource_packs/dialpad/ui/hud_screen.json')));
  assert.deepEqual(hud.hud_screen.button_mappings.map(x=>x.to_button_id),
    ['button.use','button.build_or_interact','button.dial_open','button.slot_8']);
  assert.equal(log.keys.filter(row=>row[1]==='open').length,1);
  build('guide',join(root,'guide'));
  const files = unzipSync(readFileSync(join(root,'guide/FieldDial.mcaddon')));
  assert.equal(Object.keys(files).length,11);
  assert.ok(!Object.keys(files).some(k=>k.startsWith('RP/ui/')));
  assert.doesNotMatch(Buffer.from(files['BP/scripts/trace.js']).toString(),/sendMessage/);
  assert.match(Buffer.from(files['BP/scripts/main.js']).toString(),/logic\.js/);
});
