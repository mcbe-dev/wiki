import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { files } from '../trials/addon-runtime/aimline/build.mjs';

const { guns, water, pool, guide } = JSON.parse(readFileSync(new URL('../trials/addon-runtime/results/aimline.json', import.meta.url)));
const lab = files(true);
const demo = files(false);
const actor = key => JSON.parse(lab['behavior_packs/probe/entities/' + key + '.json'])['minecraft:entity'];

test('demo shares shot definitions and switch code, excludes player targeting and tank', () => {
  for (const [name,data] of Object.entries(demo)) {
    if (name.includes('/entities/') || name.endsWith('/change.js')) assert.deepEqual(data,lab[name]);
  }
  const ids = Object.keys(demo).filter(s => s.includes('/entities/')).map(s => s.split('/').at(-1));
  assert.deepEqual(ids.sort(), ['blue.json','dummy.json','red.json','relay.json']);
  assert.doesNotMatch(demo['behavior_packs/probe/scripts/main.js'].toString(), /runCommand|setItem/);
  for (const color of ['red','blue'])
    assert.equal(actor('relay').component_groups['aw:'+color]['minecraft:shooter'].def, 'aw:aimline_'+color);
  const letters = shots => shots.map(([,a])=>a).join('');
  assert.match(letters(guns.fixed.shots), /^A{6,}$/);
  for (const shots of [guns.relay.shots,guide]) assert.equal(letters(shots),'ABABABA');
  for (const shots of [guns.relay.shots,guns.fixed.shots])
    shots.slice(1).forEach(([t],i)=>assert.equal(t-shots[i][0],21));
});

test('a late guard item alone does not suppress firing, a disabled group leaves a shot in flight', () => {
  const count = (id,i) => guns[id].shots.filter(([t])=>Math.floor(t/74)===i).length;
  for (const key of ['control','inventory','stash','extraInventory']) assert.ok(count(key,0)>0);
  assert.equal(count('hand',0),0);
  assert.ok(count('hand',2)>0);
  assert.equal(count('gate',2),0);
  assert.ok(count('gate',3)>0);
  assert.ok(guns.gate.hits.some(([tick])=>tick>=148 && tick<222));
});

test('forward drag, crossflow and dummy hits are separate observations', () => {
  const sample = (kind,lane='wet') => water.find(r=>r.kind===kind && r.lane===lane && r.mode==='forward');
  const at20 = r => r.samples.find(([tick])=>tick===20).slice(1,4);
  assert.equal(actor('normal').components['minecraft:projectile'].liquid_inertia,0.6);
  assert.equal(actor('dry').components['minecraft:projectile'].liquid_inertia,1);
  assert.deepEqual(at20(sample('dry','air')),[0,0,6.4]);
  assert.deepEqual(at20(sample('dry')),[2.94,0,6.4]);
  assert.deepEqual(at20(sample('normal')),[0.648,0,0.8]);
  assert.equal(sample('dry').hit,null);
  assert.deepEqual(at20(sample('steer')),[0,0,6.4]);
  assert.equal(sample('steer').hit,null);
  assert.deepEqual(pool.find(r=>r.kind==='dry' && r.lane==='wet').hit,[26,'aw:aimline_dummy']);
  for (const row of water.filter(r=>r.mode==='down'))
    assert.deepEqual(row.samples.slice(1).map(s=>s[1]),Array(6).fill(0.006));
});
