import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { distance, firstObstacle, logs, plan, shape } from '../trials/addon-runtime/shaftline/route.js';
import { generate } from '../trials/addon-runtime/shaftline/build.mjs';

const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8');
const {cases,before,during,controls}=JSON.parse(read('trials/addon-runtime/results/shaftline.json'));
const pos = sample => ({x:sample[1],y:sample[2],z:sample[3]});
const cell = (typeId,state={}) => ({typeId,permutation:{getState:key=>state[key]}});
const air = cell('minecraft:air'), rock = cell('minecraft:stone');
const at = (x,y,z,block) => p=> p.x===x && p.y===y && p.z===z ? block : air;

function reproduce(r) {
  const [x,y,z,log,piece,state]=r.setup;
  const anchor={x,y,z};
  const check=p=>{
    if (r.scene==='down' && p.x===0 && p.z===0 && p.y===69) return rock;
    if (p.x===x && p.y===y && p.z===z) return cell('minecraft:'+log);
    if (p.y===63) return rock;
    if (r.scene==='roof' && p.x===x && p.y===y+2 && p.z===z) return cell('minecraft:orange_concrete');
    if (r.scene==='overhang' && p.x===0 && p.y===69 && p.z===4) return cell('minecraft:orange_concrete');
    return at(0,64,4,cell(piece,state))(p);
  };
  return plan(check,r.start?pos(r.start[3]):pos(r.stop[4]),anchor);
}

test('all eight complete flights match every recorded point and land on the timber',()=>{
  for(const scene of ['up','short','east','diagonal','down','bottom','mine','quarry']) {
    const r=cases[scene], {points,end}=reproduce(r);
    assert.ok(logs.has(r.start[1]));
    assert.equal(points.length,r.count);
    assert.deepEqual(r.stop.slice(0,3),['landed',r.count,false]);
    assert.deepEqual(pos(r.after),end);
    assert.equal(r.after[9],20);
    for (const [i,step] of points.entries()) {
      assert.ok(distance(step,pos(r.rows[i]))<0.001);
      assert.ok(distance(step,points[i-1]??pos(r.start[3]))<0.420001);
      assert.equal(r.rows[i][0]-r.start[3][0],i+1);
    }
  }
});

test('walls, stone, upper slab, stairs, obstruction, headroom and range stop at takeoff',()=>{
  for(const scene of ['top','stairs','roof','overhang','far','stone','wall']) {
    const r=cases[scene];
    assert.equal(r.rows.length,0);
    assert.deepEqual(pos(r.after),{x:0.5,y:64,z:0.5});
    if(['wall','stone'].includes(scene)) {
      assert.equal(r.stop[0],'timber');
      assert.equal(r.stop[3],'minecraft:stone');
    } else {
      const {reason,obstacle}=reproduce(r);
      assert.equal(reason,r.stop[0]);
      assert.deepEqual(obstacle??null,r.stop[3]);
    }
  }
});

test('segment test handles negative direction, corner clearance, narrow gaps and unloaded cells',()=>{
  const wall=at(0,64,0,rock);
  const near={x:-2,y:64,z:0.5},far={...near,x:3};
  assert.ok(firstObstacle(wall,far,near));
  assert.ok(firstObstacle(wall,near,far));
  assert.equal(firstObstacle(wall,{x:-2,y:64,z:0.1},{x:0.1,y:64,z:-2}),undefined);
  assert.throws(()=>firstObstacle(()=>undefined,near,far),/Unloaded/);
  assert.equal(firstObstacle(wall,{...near,z:-0.34},{...far,z:-0.34}),undefined);
  assert.ok(firstObstacle(wall,{...near,z:-0.31},{...far,z:-0.31}));
  const fence=at(0,63,0,cell('minecraft:spruce_fence'));
  assert.ok(firstObstacle(fence,near,far));
  assert.equal(firstObstacle(wall,{...near,y:65},{...far,y:65}),undefined);
});

test('airborne interruption lands at full health after the support probe was added',()=>{
  const snippet=read('src/examples/Shaftline.mdx').split('\n').slice(1,-2).join('\n');
  const overAir=Function('shape',snippet+'\nreturn overAir')(shape);
  for(const scene of ['drop','lost','newWall','sneak']) {
    const r=cases[scene];
    assert.ok(r.rows.length>0 && r.count<r.start[2]);
    assert.equal(r.stop[2],true);
    assert.equal(during[scene].stop[4][7],1);
    assert.equal(during[scene].after[9],20);
    assert.ok(overAir({location:pos(r.stop[4]),isOnGround:true,dimension:{getBlock:()=>air}}));
    assert.equal(r.after[2],64);
    assert.equal(r.after[9],20);
    assert.equal(r.hurt,undefined);
    if (scene==='sneak') continue;
    const old=before[scene];
    assert.equal(old.stop[2],false);
    assert.deepEqual(pos(old.stop[4]),pos(r.stop[4]));
    assert.deepEqual(old.hurt[0].slice(1),['fall',2]);
  }
  assert.equal(cases.newWall.stop[3].z,6);
  assert.ok(cases.newWall.stop[4][3]+0.33<6);
  assert.deepEqual(cases.unbraked.hurt[0].slice(1),['fall',2]);
  assert.equal(cases.unbraked.after[9],18);
  assert.deepEqual(pos(cases.unbraked.stop[4]),pos(cases.drop.stop[4]));
  assert.equal(overAir({location:{y:64},isOnGround:true,dimension:{getBlock:()=>rock}}),false);
});

test('both mine trips at the exact destination no longer treat a false ground flag as drift',()=>{
  for (const scene of ['mine','quarry']) {
    const prior=before[scene], next=cases[scene];
    assert.deepEqual(prior.stop.slice(0,3),['drift',29,true]);
    assert.equal(prior.stop[4][7],0);
    assert.deepEqual(pos(prior.stop[4]),pos(next.stop[4]));
    assert.equal(next.stop[0],'landed');
    assert.equal(next.after[7],1);
    assert.ok(next.rest.every(r=>distance(pos(r),pos(next.after))<0.001));
  }
  assert.equal(cases.mine.stop[4][7],0);
});

test('ground flag and velocity controls distinguish immediate reads from later ticks',()=>{
  assert.deepEqual(controls.air1.slice(1,5).map(r=>[r[0],r[8],r[10]]),[0,1,2,3].map(i=>[i,+(i<3),'minecraft:air']));
  const lifts=controls.air12.filter(r=>r[1]==='lift');
  assert.equal(lifts.length,12);
  assert.ok(lifts.every(r=>r[8]===1 && r[10]==='minecraft:air'));
  for (const body of ['player','stand']) {
    const pulse=controls[body+'_pulse'], brake=controls[body+'_brake'];
    assert.ok(pulse.filter(r=>r[0]===0).every(r=>r.slice(5,8).every(x=>x===0)));
    assert.deepEqual(pulse.find(r=>r[0]===1).slice(5,8),[0.2,0.222,0.3]);
    assert.ok(brake.every(r=>r.slice(2,8).every((x,i)=>x===brake[0][2+i])));
  }
  function key(name) {
    let h=0x811c9dc5;
    for (const c of name) h=Math.imul(h^c.charCodeAt(0),0x1000193);
    return h>>>0;
  }
  assert.equal(key('OnGroundFlagComponent'),0xc29078a0);
  assert.equal(key('PostTickPositionDeltaComponent'),0xf96968b0);
});

test('the demo has the same movement code and no lab entry or terrain setup',()=>{
  const temp=mkdtempSync(join(tmpdir(),'shaftline-'));
  try {
    const demo=join(temp,'demo'), lab=join(temp,'lab');
    generate(demo);
    generate(lab,true);
    const pair=unzipSync(readFileSync(join(demo,'Shaftline.mcaddon')));
    const bp=unzipSync(pair['Shaftline-behavior.mcpack']),rp=unzipSync(pair['Shaftline-resource.mcpack']);
    const manifest=p=>JSON.parse(Buffer.from(p['manifest.json']));
    assert.equal(manifest(bp).dependencies[0].uuid,manifest(rp).header.uuid);
    assert.deepEqual(manifest(bp).dependencies[1],{module_name:'@minecraft/server',version:'2.12.0'});
    assert.equal(manifest(bp).modules[1].entry,'scripts/main.js');
    assert.ok(!bp['scripts/lab.js']);
    assert.equal(existsSync(join(lab,'Shaftline.mcaddon')),false);
    assert.ok(existsSync(join(lab,'behavior_packs/shaftline/scripts/lab.js')));
    for(const f of ['scripts/main.js','scripts/route.js']) {
      assert.equal(Buffer.compare(bp[f],readFileSync(join(lab,'behavior_packs/shaftline',f))),0);
      assert.doesNotMatch(Buffer.from(bp[f]).toString(),/runCommand|scriptEventReceive/);
    }
    assert.ok(!bp['functions/shaftline/quarry.mcfunction']);
    assert.ok(existsSync(join(lab,'behavior_packs/shaftline/functions/shaftline/quarry.mcfunction')));
    const item=JSON.parse(Buffer.from(bp['items/reel.json']))['minecraft:item'];
    const key=item.components['minecraft:display_name'].value;
    for(const locale of ['en_US','ko_KR']) {
      assert.ok(Buffer.from(rp['texts/'+locale+'.lang']).toString().split('\n').some(line=>line.startsWith(key+'=')));
    }
    const recipe=JSON.parse(Buffer.from(bp['recipes/reel.json']))['minecraft:recipe_shaped'];
    assert.equal(recipe.result.item,item.description.identifier);
    assert.deepEqual(recipe.unlock,[{item:'minecraft:copper_ingot'}]);
    assert.ok(rp['particles/link.particle.json']);
    assert.ok(rp['textures/items/shaft_reel.png']);
  } finally { rmSync(temp,{recursive:true,force:true}); }
});
