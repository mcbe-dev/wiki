import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { behavior, build, packs, playback, visuals } from '../trials/addon-runtime/handbell.mjs';

const bytes = key => readFileSync(new URL('../'+key,import.meta.url));
const sha = b => createHash('sha256').update(b).digest('hex');
const data = JSON.parse(bytes('trials/addon-runtime/results/handbell.json'));
const board = behavior(true)['minecraft:entity'];
const demo = behavior(false)['minecraft:entity'];
const events = data.contentLog.map(t=>JSON.parse(t.split('AW-BELL ')[1]));
const run = name => data.runs.find(r=>r.name===name);
const frames = name => data.frames.filter(([id])=>id.startsWith(name+'-'));
const rise = name => data.frames.find(([id])=>id===name)[3];

test('The only comparison command is queued by the same non-consuming interaction',()=>{
  assert.equal(board.description.identifier,'aw:bell_board');
  assert.equal(demo.description.identifier,'aw:handbell');
  for (const entity of [board,demo]) {
    const {description,components,events}=entity;
    const action=components['minecraft:interact'].interactions[0];
    assert.deepEqual(action.on_interact,{event:'aw:ring',target:'self'});
    assert.equal(action.use_item,false);
    assert.equal(action.cooldown,0);
    assert.deepEqual(description.properties['aw:ring'],{type:'int',range:[0,255],client_sync:true,default:0});
    assert.equal(events['aw:ring'].set_property['aw:ring'],"math.mod(q.property('aw:ring') + 1, 256)");
  }
  assert.deepEqual(board.events['aw:ring'].queue_command,{target:'self',command:'playanimation @s animation.aw.handbell.command'});
  assert.equal(demo.events['aw:ring'].queue_command,undefined);
  const script=packs(true).behavior_packs['scripts/main.js'];
  assert.doesNotMatch(script,/runCommand|playAnimation|setProperty|triggerEvent/);
});

test('Matched curves and one-shot states differ in when they read the same number',()=>{
  const curves=[];
  for (const diagnostic of [true,false]) {
    const rp=visuals(diagnostic);
    const animations=rp['animations/handbell.animation.json'].animations;
    const controllers=rp['animation_controllers/handbell.controller.json'].animation_controllers;
    const description=rp['entity/handbell.entity.json']['minecraft:client_entity'].description;
    for (const key of diagnostic?['command','ignore','pending']:['pending']) {
      const a=animations['animation.aw.handbell.'+key];
      assert.equal(a.animation_length,1.6);
      assert.equal(a.loop,false);
      curves.push(a.bones[key].position);
      if (key==='command') continue;
      const ctrl=controllers[description.animations['ctrl_'+key]];
      assert.deepEqual(ctrl,playback(key));
      const active=ctrl.states.ring;
      assert.deepEqual(active.animations,[key]);
      assert.deepEqual(active.transitions,[{idle:'q.all_animations_finished'}]);
      const slot=key==='pending'?'on_entry':'on_exit';
      assert.deepEqual(active[slot],description.scripts.initialize.filter(t=>t.startsWith('v.'+key+'_seen')));
      assert.equal(active[slot].length,1);
      assert.equal(active[slot==='on_entry'?'on_exit':'on_entry'],undefined);
      assert.equal(ctrl.states.idle.transitions[0].ring,"q.property('aw:ring') != v."+key+'_seen');
    }
  }
  for (const curve of curves) {
    assert.deepEqual(curve,curves[0]);
    assert.deepEqual(curve['0.0'],curve['1.6']);
    assert.equal(curve['0.8'][1],12);
  }
});

test('The reusable bilingual snippets mirror the standalone entity',()=>{
  const snippets=[...bytes('src/examples/Handbell.mdx').toString().matchAll(/```json[^\n]*\n([^\x60]+)```/g)]
    .map(m=>JSON.parse(m[1]));
  const rp=visuals(false);
  const {animations,scripts}=rp['entity/handbell.entity.json']['minecraft:client_entity'].description;
  assert.deepEqual(snippets,[
    {description:{properties:demo.description.properties},
      components:{'minecraft:interact':demo.components['minecraft:interact']},events:demo.events},
    {animations,scripts},rp['animation_controllers/handbell.controller.json'].animation_controllers,
  ]);
  for (const root of ['docs','i18n/en/docusaurus-plugin-content-docs/current']) {
    const article=bytes(root+'/rendering/animations-and-controllers.mdx').toString();
    assert.match(article,/<Handbell \/>/);
    for (const [,name] of article.matchAll(/\/handbell-([\w-]+)\.png/g)) assert.ok(data.images[name]);
  }
});

test('Recorded ticks, property changes and transactions agree, including the fast burst',()=>{
  const input=events.filter(e=>e.kind==='input');
  assert.equal(input.length,27);
  for (const [i,row] of input.entries()) {
    assert.equal(row.ring,i+1);
    assert.deepEqual(events.filter(e=>e.kind==='event')[i],{...row,kind:'event'});
    assert.deepEqual(events.filter(e=>e.kind==='settled')[i],{...row,kind:'settled',tick:row.tick+2});
  }
  assert.equal(data.board_commands.length,27);
  for (const [i,packet] of data.board_commands.entries()) {
    const {n,s,...fields}=packet;
    assert.ok(n>data.board_clicks[i].n && s>=data.board_clicks[i].s);
    assert.deepEqual(fields,{
      Animation:'animation.aw.handbell.command',NextState:'default',StopCondition:'query.any_animation_finished',
      StopConditionVersion:1,Controller:'__runtime_controller',BlendOutTime:0,EntityRuntimeIDs:[2],
    });
  }
  for (const [session,start,count] of [['board',0,27],['music',0,4],['rejoined',4,2]]) {
    const sets=data.runs.filter(r=>r.session===session);
    const clicks=data[session+'_clicks'];
    assert.equal(clicks.length,count);
    assert.deepEqual(sets.flatMap(r=>r.clicks),clicks.map(c=>c.n));
    assert.ok(clicks.every(p=>p.target===data[session].id && p.action===0 && p.item===0));
    assert.deepEqual(data[session+'_changed'].map(p=>p.values),Array.from({length:count+1},(_,i)=>[[0,start+i]]));
    if (session==='board') {
      for (const row of sets) assert.deepEqual(row.ticks,input.filter(t=>t.run===row.name).map(t=>t.tick));
    } else assert.deepEqual(data[session+'_commands'],[]);
  }
  assert.equal(run('rapid').offsets.length,8);
  assert.equal(run('rapid').clicks.length,4);
  assert.deepEqual(run('double').ticks,[27644,27660]);
  assert.deepEqual(run('split3').ticks,[30943,30985]);
});

test('The denser runs show a restart, ignored input and a coalesced follow-up',()=>{
  assert.equal(data.runs.filter(r=>r.sparse).length,5);
  for (const row of data.runs) {
    const seq=frames(row.name);
    assert.equal(seq[0][2],0);
    assert.equal(row.sparse,seq[1][1]>500 || seq.slice(1).some(([,a,b])=>b-a>500));
  }
  assert.deepEqual(rise('double-04'),[159,158.5,159]);
  assert.deepEqual(rise('double-05'),[18,139.5,140]);
  assert.deepEqual(rise('double-11'),[0,0,160]);
  function lifts(name,lane) {
    const values=frames(name).map(e=>e[3][lane]);
    return values.filter((v,i)=>v>100 && values[i-1]<=100).length;
  }
  for (const [name,expected] of Object.entries({
    single:[1,1,1],double:[2,1,2],triple3:[1,1,2],split3:[2,2,2],rapid:[1,1,2],
    extend:[3,2,3],tap:[1],taps:[2],again:[2],
  })) {
    assert.equal(run(name).sparse,false);
    assert.deepEqual(expected.map((_,i)=>lifts(name,i)),expected,name);
    assert.ok(frames(name).at(-1)[3].every(n=>n===0));
  }
});

test('All original PNGs and the script-free distribution match the measured files',()=>{
  const keys=['board','demo','join0','join1','join2','join3',...data.frames.map(x=>x[0])];
  assert.equal(keys.length,194);
  assert.equal(new Set(keys).size,keys.length);
  for (const key of keys) assert.equal(sha(bytes('static/img/design/addon-runtime/handbell-'+key+'.png')),data.images[key]);
  const temp=mkdtempSync(join(tmpdir(),'aw-handbell-'));
  try {
    const out=join(temp,'new');
    build(out);
    assert.throws(()=>build(out),/EEXIST/);
    const archive=unzipSync(readFileSync(join(out,'Handbell.mcaddon')));
    assert.deepEqual(Object.keys(archive).sort(),['Handbell-BP.mcpack','Handbell-RP.mcpack']);
    const observed={};
    for (const [label,folder] of [['BP','behavior_packs'],['RP','resource_packs']]) {
      const files=unzipSync(archive['Handbell-'+label+'.mcpack']);
      for (const [path,b] of Object.entries(files)) {
        assert.doesNotMatch(path,/^scripts\//);
        assert.equal(sha(b),sha(readFileSync(join(out,'music',folder,'music',path))));
        observed[folder+'/'+path]=sha(b);
      }
    }
    assert.deepEqual(observed,data.demoFiles);
  } finally {
    rmSync(temp,{recursive:true,force:true});
  }
});
