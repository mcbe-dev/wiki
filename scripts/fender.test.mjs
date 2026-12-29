import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { unzipSync } from 'fflate';
import { actor, demoActor, generate } from '../trials/addon-runtime/fender.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root),'utf8');
const results = JSON.parse(read('trials/addon-runtime/results/fender.json'));
const c = name => actor(name)['minecraft:entity'].components;
const seats = name => c(name)['minecraft:rideable'].seats.map(s=>s.position);
const box = name => c(name)['minecraft:collision_box'];
const auto = rows => rows.slice(0,rows.findIndex(r=>r[1]==='done'));
const sample = (name,post='post',yaw=0,count=2) => auto(results.sweep)
  .find(r=>r[1]==='sample' && r[4]===60 && r[2]===name && r[3]===post && r[16]===yaw && r[15].length===count);
const stops = [...results.suite,...results.sweep].filter(r=>r[1]==='stop');

test('each automated group has the same start and a final sample at tick 60', () => {
  for(const [run,count] of [[results.suite,30],[results.sweep,45]]) {
    const rows=auto(run);
    const starts=rows.filter(r=>r[1]==='placed');
    const ends=rows.filter(r=>r[1]==='sample' && r[4]===60);
    assert.equal(starts.length,count);
    assert.equal(ends.length,count);
    for (const [i,a] of starts.entries()) {
      assert.deepEqual(a.slice(5,8),[0.5,64,0.5]);
      assert.equal(ends[i][0]-a[0],60);
      assert.deepEqual(ends[i].slice(2,4),a.slice(2,4));
      assert.equal(ends[i][15].length,a[15].length);
    }
    assert.ok(!run.some(a=>a[1]==='rejected'));
  }
});

test('overlap of 0.01 moves the base even if mounted posts have both physics flags disabled', () => {
  assert.equal(box('post').width,1.2);
  assert.equal(box('inset').width,1.2);
  assert.deepEqual(seats('inset'),[[1.19,0.05,0],[2.6,0.05,0]]);
  assert.deepEqual(c('off')['minecraft:physics'],{has_gravity:false,has_collision:false});
  assert.equal(sample('inset','post',0,0)[5],0.5);
  assert.equal(sample('inset','post',0,1)[5],-0.09);
  for(const post of ['post','weak','float','off']) {
    const a=sample('inset',post);
    assert.deepEqual(a.slice(5,11),[-0.09,64,0.5,-0.01,0,0]);
  }
  assert.equal(sample('inset','soft')[5],0.5);
  const late=results.suite.find(a=>a[2]==='inset'&&a[3]==='off'&&a[4]===240);
  assert.deepEqual(late.slice(5,11),[-1.89,64,0.5,-0.01,0,0]);
});

test('the script-free demo spawns its own two riders on one base', () => {
  const tmp=mkdtempSync(join(tmpdir(),'fender-'));
  try {
    const path=join(tmp,'test.mcaddon');
    generate(path,true);
    const outer=unzipSync(readFileSync(path));
    const [bp,rp]=['BP','RP'].map(side=>unzipSync(outer['Fender-'+side+'.mcpack']));
    const parse=x=>JSON.parse(Buffer.from(x));
    const manifest=parse(bp['manifest.json']);
    assert.deepEqual(manifest.modules.map(m=>m.type),['data']);
    assert.equal(manifest.dependencies[0].uuid,parse(rp['manifest.json']).header.uuid);
    assert.equal(manifest.dependencies.length,1);
    assert.deepEqual(Object.keys(bp).sort(),['entities/brace.json','entities/post.json','manifest.json']);
    assert.deepEqual(parse(bp['entities/brace.json']),demoActor('brace'));
    const base=demoActor('brace')['minecraft:entity'];
    assert.deepEqual(base.events['minecraft:entity_spawned'].queue_command.command,
      Array(2).fill('ride @s summon_rider aw:fender_post'));
    assert.equal(base.description.runtime_identifier,undefined);
    assert.deepEqual(base.components,{...c('brace'),'minecraft:body_rotation_always_follows_head':{}});
    assert.deepEqual(parse(bp['entities/post.json']),demoActor('post'));
    assert.ok(demoActor('post')['minecraft:entity'].components['minecraft:rotation_locked_to_vehicle']);
    assert.ok(rp['models/entity/post.geo.json']);
  } finally {rmSync(tmp,{recursive:true,force:true});}
});


test('separation preserves solid posts without turning physics off', () => {
  assert.equal(sample('mirror')[5],1.09);
  assert.equal(sample('locked')[5],-0.09);
  assert.equal(sample('rock')[5],-0.09);
  assert.equal(sample('driftpush')[5],-0.09);
  for(const name of ['edge','clear','narrow','up','floor'])assert.deepEqual(sample(name).slice(5,8),[0.5,64,0.5]);
  assert.equal(seats('edge')[0][0],(box('post').width+box('edge').width)/2);
  assert.deepEqual(seats('narrow'),seats('inset'));
  assert.ok(seats('narrow')[0][0]>(box('post').width+box('narrow').width)/2);
  assert.ok(seats('up')[0][1]>box('up').height);
  assert.deepEqual(c('post')['minecraft:is_collidable'],{});
  assert.equal(c('soft')['minecraft:is_collidable'],undefined);
  const at=kind=>stops.find(r=>r[2]==='clear'&&r[3]===kind);
  assert.equal(at('post')[13],-0.4);
  assert.equal(at('off')[13],-0.4);
  assert.ok(at('soft')[13]>1.1);
});


test('yaw can put separated posts back into the body box', () => {
  for(const kind of ['clear','narrow']) {
    assert.notEqual(sample(kind,'post',45)[5],0.5);
    assert.equal(sample(kind)[5],0.5);
  }
  for(const kind of ['up','apart'])assert.equal(sample(kind,'post',45)[5],0.5);
  for(const angle of [0,15,30,45,90]) {
    const a=sample('brace','post',angle);
    assert.deepEqual(a.slice(5,8),[0.5,64,0.5]);
    for(const p of a[15])assert.ok(Math.max(Math.abs(p[0]-a[5]),Math.abs(p[2]-a[7]))>1.2);
  }
  assert.ok(seats('brace')[1][0] > Math.SQRT2*1.2);
  assert.equal(sample('damp')[5],-0.09);
  assert.equal(sample('skip')[5],-0.09);
  assert.equal(sample('d10')[5],0.3);
  assert.equal(sample('d10')[8],0);
  assert.equal(sample('d05')[8],-0.05);
});


test('walking into a freestanding post and a mounted post stops on the same boundary', () => {
  const solo=kind=>stops.find(r=>r[2]==='solo'&&r[3]===kind);
  const mount=(kind,yaw=0)=>stops.find(r=>r[2]===kind&&r[16]===yaw);
  assert.deepEqual(c('gate'),{...c('plain'),'minecraft:is_collidable':{}});
  assert.deepEqual(c('one'),{...c('open'),'minecraft:is_collidable':{}});
  for(const kind of ['plain','open','soft'])assert.ok(solo(kind)[13]>2);
  for(const kind of ['gate','one'])assert.equal(solo(kind)[13],-0.3);
  for(const kind of ['post','off'])assert.equal(solo(kind)[13],-0.4);
  for(const kind of ['narrow','up','blank','brace']) {
    const s=mount(kind);
    assert.deepEqual(s.slice(5,8),[0.5,64,0.5]);
    assert.equal(s[13],-0.4);
  }
  assert.equal(mount('brace',45)[13],0.84451);
  for(const s of stops)assert.equal(s[14],0);
});


test('the brace is still after rotation but can move in response to a single impulse', () => {
  const event=tag=>results.sweep.find(a=>a[1]===tag);
  assert.deepEqual(event('brace_turn').slice(5,8),[0.5,64,0.5]);
  assert.deepEqual(event('brace_late').slice(5,11),[0.5,64,0.8304,0,0,0]);
  assert.equal(event('brace_late')[16],45);
  assert.equal(event('clear_turn')[5],-0.1888);
  assert.equal(event('clear_end')[16],45);
  assert.equal(event('clear_end')[5],-0.1888);
  assert.equal(results.suite.length,436);
  assert.equal(results.sweep.length,1028);
});

test('both pages use the exact two definitions, measured numbers and available images', () => {
  const dir='static/img/design/addon-runtime/fender/';
  assert.deepEqual(readdirSync(new URL(dir,root)).sort(),results.screens.map(k=>k+'.png').sort());
  for(const id of results.screens) {
    const png=readFileSync(new URL(dir+id+'.png',root));
    assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a');
  }
  const definitions=read('src/examples/Fender.mdx').replaceAll('\r','').split('```');
  for(const [i,name] of ['brace','post'].entries()) {
    const json=definitions[1+i*2].split('\n').slice(1).join('\n');
    assert.deepEqual(JSON.parse(json),demoActor(name));
  }
  for(const prefix of ['docs/','i18n/en/docusaurus-plugin-content-docs/current/']) {
    const page=read(prefix+'content/entities.mdx');
    for(const token of ['<Fender />','1.74451','0.84451','0.1888','0.11709','fender/slide-early.png','fender/demo-diagonal.png']) {
      assert.ok(page.includes(token),token);
    }
  }
});
