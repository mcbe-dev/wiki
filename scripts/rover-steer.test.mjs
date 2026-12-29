import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { actor, files, generate } from '../trials/addon-runtime/rover-steer.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8').replaceAll('\r', '');
const code = read('trials/addon-runtime/rover-steer.js');
const data = JSON.parse(read('trials/addon-runtime/results/rover-steer.json'));
const bp = name => actor(name)['minecraft:entity'];
const c = name => bp(name).components;
const approx = (n,m) => assert.ok(Math.abs(n-m)<1e-8, n+' != '+m);

test('the example drives only the dedicated cart and leaves the player view alone', () => {
  const ticks = [];
  const car = { isValid:true, typeId:'aw:rover_manual', getRotation:() => ({ y:0 }),
    getVelocity:() => ({x:0,y:-1,z:0}), setRotation:r => ticks.push(r.y), applyImpulse:i => ticks.push(i.y) };
  const player = { getComponent:() => ({ entityRidingOn:car }), inputInfo:{getMovementVector:() => ({ x:-1,y:1 })} };
  let tick;
  runInNewContext(code.slice(code.indexOf('\n')).replace('export function','function'), {
    system:{ runInterval(fn,n) { assert.equal(n,1); tick=fn; }}, world:{getAllPlayers:() => [player]}
  });
  tick();
  assert.deepEqual(ticks,[4,0]);
  car.typeId = 'aw:rover_ground';
  tick();
  assert.deepEqual(ticks,[4,0]);
  assert.doesNotMatch(code,/getViewDirection|p\.getRotation|teleport|runCommand|setVelocity|clearVelocity/);
});

test('steering uses the chassis yaw and independent axes for throttle and turn', () => {
  const logic = code.slice(code.indexOf('function axis'),code.indexOf('system.runInterval')).replace('export function','function');
  const drive = runInNewContext(logic+'\nsteering');
  const from = (yaw,x,y) => drive(yaw,{x,y},{x:0,y:4,z:0});
  const ahead = from(0,0,1);
  approx(ahead.impulse.x,0); approx(ahead.impulse.y,0); approx(ahead.impulse.z,0.075);
  approx(from(90,0,1).impulse.x,-0.075);
  approx(from(-90,0,1).impulse.x,0.075);
  approx(from(0,0,-1).impulse.z,-0.075);
  approx(from(179,-1,0).heading,-177);
  approx(from(-179,1,0).heading,177);
  approx(from(0,-1,0).heading,4);
  approx(from(0,0.05,0.05).heading,0);
  const braking = drive(20,{x:0,y:0},{x:0.4,y:-3,z:-0.3}).impulse;
  approx(Math.hypot(braking.x,braking.z),0.075);
  approx(braking.y,0);
  assert.ok(braking.x<0 && braking.z>0);
});

test('native comparison and the script-only build use different input sources', () => {
  for (const key of ['manual','idle','ground','old','free','air']) {
    assert.equal(bp(key).description.runtime_identifier, undefined);
    assert.equal(c(key)['minecraft:rideable'].seat_count,1);
    assert.deepEqual(c(key)['minecraft:rideable'].family_types,['player']);
    assert.deepEqual(c(key)['minecraft:rideable'].seats,[{position:[0,0.88,0]}]);
  }
  assert.deepEqual(c('manual'), c('idle'));
  assert.doesNotMatch(JSON.stringify(c('manual')),/input_ground_controlled|free_camera_controlled|input_air_controlled/);
  assert.deepEqual(c('ground')['minecraft:input_ground_controlled'],{});
  assert.deepEqual(c('free')['minecraft:free_camera_controlled'],{});
  assert.deepEqual(c('old')['minecraft:input_air_controlled'],{});
  assert.equal(actor('old').format_version,'1.21.100');
  assert.equal(actor('air').format_version,'1.26.70');
  assert.ok(files(true,true)['behavior_packs/probe/entities/air.json']);
  assert.equal(files(true)['behavior_packs/probe/entities/air.json'],undefined);
});

test('the rider can use the demo without lab commands or player definitions', () => {
  const dir=mkdtempSync(join(tmpdir(),'rover-steer-'));
  try {
    const file=join(dir,'demo.mcaddon');
    generate(file,true);
    const outer=unzipSync(readFileSync(file));
    const [a,b]=['BP','RP'].map(s=>unzipSync(outer['RoverSteer-'+s+'.mcpack']));
    const parse = x=>JSON.parse(Buffer.from(x));
    assert.equal(parse(a['manifest.json']).dependencies[0].uuid,parse(b['manifest.json']).header.uuid);
    assert.equal(parse(a['manifest.json']).dependencies[1].version,'2.12.0');
    assert.equal(parse(a['manifest.json']).modules[1].entry,'scripts/rover-steer.js');
    assert.deepEqual(Object.keys(a).sort(),['entities/manual.json','manifest.json','scripts/rover-steer.js']);
    assert.deepEqual(parse(a['entities/manual.json']),actor('manual'));
    assert.deepEqual(Object.keys(b).filter(k=>k.startsWith('entity/')),['entity/manual.entity.json']);
    assert.ok(b['models/entity/rover.geo.json']);
  } finally { rmSync(dir,{recursive:true,force:true}); }
});


test('forward with mouse look separates the direction of the three native controls from the scripted vehicle', () => {
  const at = name => data.events.find(r=>r[1]==='end_cross' && r[2]===name);
  for (const name of ['ground','free','old','manual','idle']) {
    const r=at(name);
    assert.equal(r[4],1);
    approx(r[7],83.1469);
    const turn=['ground','free','old'].includes(name);
    approx(r[8],turn?r[7]:0);
    assert.ok(turn?r[9]<0:r[9]===0.5);
    assert.ok(name==='idle'?r[11]===0.5:r[11]>4);
    const sample=data.events.find(x=>x[2]===name && x[3]==='cross' && x[6]===1 && x[7]>83);
    assert.ok(sample);
    if (!turn) assert.equal(sample[8],0);
    if (name!=='old') {
      const prior = data.earlyCross.find(x=>x[2]===name);
      approx(prior[7],r[7]);
      approx(prior[8],r[8]);
    }
  }
  assert.deepEqual(at('manual').slice(9,12),[0.5,64,5.3165]);
  assert.ok(data.events.filter(r=>r[2]==='manual' && r[3]==='cross').every(r=>r[8]===0 && r[9]===0.5));
  assert.equal(data.events.length,665);
});

test('key signs, dismount, collision and the yaw wrap have separate samples', () => {
  const at = tag=>data.events.find(r=>r[1]===tag);
  const tick = (trial,x,y)=>data.events.find(r=>r[3]===trial && r[5]===x && r[6]===y);
  assert.equal(tick('right',-1,0)[8],4);
  assert.equal(tick('right',0,1)[8],60);
  assert.equal(tick('left',1,0)[8],56);
  assert.equal(tick('left',0,-1)[8],12);
  assert.ok(at('end_right')[11]>at('end_left')[11]);
  assert.equal(at('steppedout')[4],0);
  assert.deepEqual(at('remount').slice(2),['manual',true]);
  assert.equal(at('reboarded')[4],1);
  assert.equal(at('reboarded')[8],12);
  const maxZ=20-c('manual')['minecraft:collision_box'].width/2;
  approx(at('wallstop')[11],maxZ);
  approx(Math.max(...data.events.filter(r=>r[3]==='wall').map(r=>r[11])),maxZ);
  const turn=tick('corner',-0.7071,0.7071);
  assert.ok(turn[8]>170 && turn[8]<174);
  const across=data.events.findIndex(r=>r[3]==='corner' && r[8]<-170);
  assert.ok(data.events[across-1][8]>170);
  assert.deepEqual(at('end_corner').slice(7,9),[86.8445,-153.2304]);
});

test('the bilingual guide embeds the actual script and references measured screenshots', () => {
  const folder='static/img/design/addon-runtime/rover-steer/';
  assert.deepEqual(readdirSync(new URL(folder,root)).sort(),data.screens.map(s=>s+'.png').sort());
  assert.equal(data.screens.length,13);
  for (const id of data.screens) {
    const png=readFileSync(new URL(folder+id+'.png',root));
    assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a');
  }
  const listing=read('src/examples/RoverSteer.mdx').split('\n').slice(1,-2).join('\n');
  assert.equal(listing,code.trimEnd());
  for (const base of ['docs/','i18n/en/docusaurus-plugin-content-docs/current/']) {
    const page=read(base+'guides/rider-animation.mdx');
    for (const term of ['<RoverSteer />','5.3165','83.1469','19.285','rover-steer/ground.png','rover-steer/manual.png']) {
      assert.ok(page.includes(term),term);
    }
    assert.match(read(base+'content/entities.mdx'),/rider-animation\.mdx#steering-independently-of-view/);
  }
});
