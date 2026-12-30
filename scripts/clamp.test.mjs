import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { actor, block, cases, files, generate } from '../trials/addon-runtime/clamp.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8').replaceAll('\r','');
const record=JSON.parse(read('trials/addon-runtime/results/clamp.json'));
const {trial,timingLog:timing,cycleLog:cycle}=record;
const source=read('trials/addon-runtime/clamp.js');
const legs=trial.filter(r=>r[2]==='build' && r[3].length===15).map(r=>r[1]);
const first=(name,stage)=>trial.find(r=>r[1]===name&&r[2]==='snapshot'&&r[3]===stage);
const at=(name,key,stage)=>first(name,stage)[5][Object.keys(cases).indexOf(key)];
const shift=(name,key)=>+(at(name,key,'end')[0]-at(name,key,'start')[0]).toFixed(4);
function table(rows,leg){
  const selected=rows.filter(r=>r[1]===leg);
  const keys=selected.find(r=>r[2]==='layout')[3];
  const snapshots=selected.filter(r=>r[2]==='snapshot');
  return (key,t)=>snapshots.find(r=>r[3]===t)[4][keys.indexOf(key)];
}
const faces=[4,5,2,3];
const axes=faces.flatMap(f=>['axis'+f+'-push','axis'+f+'-pull']);
const coord=p=>p?.slice(0,3);

test('zero-size controls vary block pushing and frame collision independently',()=>{
  const entity=k=>actor(k)['minecraft:entity'].components;
  assert.equal(actor('first').format_version,'1.26.10');
  assert.equal(actor('pin').format_version,'1.26.70');
  for(const k of ['pin','first','free','keep','lock','lose','gone']){
    const c=entity(k);
    assert.deepEqual(c['minecraft:collision_box'],{width:0,height:0});
    assert.deepEqual(c['minecraft:physics'],{has_gravity:false,has_collision:false});
    assert.equal(Boolean(c['minecraft:pushable_by_block']),['free','keep','lose'].includes(k));
    assert.equal(c['minecraft:pushable_by_entity'],undefined);
  }
  for(const k of ['frame','window']){
    const c=block(k)['minecraft:block'].components;
    assert.equal(c['minecraft:movable'].movement_type,'immovable');
    assert.equal(c['minecraft:collision_box'],k==='frame');
  }
});

test('both earlier worlds reproduce the source-only control and cycle uses the final script',()=>{
  const script=mode=>files(true,...mode)['behavior_packs/probe/scripts/clamp.js'].toString().replaceAll('\r','');
  for(const mode of [[],[true]])assert.ok(script(mode).includes('for(const pos of piston.getAttachedBlocksLocations())'));
  assert.equal(script([false,true]),source);
  assert.deepEqual([trial.length,timing.length,cycle.length],[1011,381,683]);
  assert.equal(legs.length,17);
  for(const l of legs){
    assert.equal(first(l,'end')[4],20);
    assert.equal(trial.filter(r=>r[1]===l&&r[2]==='event').length,15);
  }
});

test('moving the stone under a non-push zero-size marker left it in place',()=>{
  for(const leg of legs){
    for(const key of ['first','pin','legacy','gone']){
      const start=coord(at(leg,key,'start'));
      assert.ok(start);
      assert.deepEqual(coord(at(leg,key,'end')),start);
    }
  }
  for(const name of ['frame','window','edge','mid'])for(const phase of ['push','pull']){
    const l=name+'-'+phase;
    assert.equal(at(l,'pin','start')[3],1);
    assert.equal(at(l,'pin','end')[3],1);
  }
});

test('enabled, edge, raised and immediate despawn markers diverge',()=>{
  for(const [name,dx,back] of [['frame',1,-1.5],['window',1,-1.5],['edge',0.5,-1],['mid',0,0]]){
    for(const [stage,value] of [['push',dx],['pull',back]]){
      const leg=name+'-'+stage;
      assert.equal(shift(leg,'free'),value);
      assert.equal(shift(leg,'keep'),0);
      assert.equal(at(leg,'lose','end')===null,name!=='mid');
    }
  }
  const out=trial.find(r=>r[1]==='frame-push'&&r[2]==='sense'&&r[3]==='keep'&&r[4]==='out');
  const event=trial.find(r=>r[1]==='frame-push'&&r[2]==='event'&&r[3]==='keep');
  assert.equal(out[0],event[0]);assert.equal(out[5][0],2.5);
  const fix=trial.find(r=>r[1]==='frame-push'&&r[2]==='repair'&&r[3]==='keep');
  assert.equal(fix[0],event[0]+1);assert.equal(fix[6][0],1.5);
  assert.equal(trial.find(r=>r[0]===event[0]+1 && r[2]==='snapshot')[5][12],null);
});

test('four immediate returns slipped, all delayed returns held on eight single legs',()=>{
  let missed=0;
  for(const leg of axes){
    const pos=table(timing,leg);
    const [x,y,z]=pos('now',0), [u,v,w]=pos('now',20);
    const delta=Math.hypot(u-x,v-y,w-z);
    if(delta){missed++;assert.equal(delta,0.5);}
    for(const key of ['first','pin','gone','next','two','six','keep'])assert.deepEqual(coord(pos(key,0)),coord(pos(key,20)));
    for(const key of ['now','next','two','six']){
      const r=timing.find(r=>r[1]===leg&&r[2]==='single'&&r[3]===key);
      const e=timing.find(r=>r[1]===leg&&r[2]==='piston'&&r[3]===key);
      assert.equal(r[0]-e[0],r[4]);assert.deepEqual(coord(r[6]),coord(pos(key,0)));
    }
  }
  assert.equal(missed,4);
});

test('detached, removed or distant markers were never pulled back',()=>{
  for(const leg of axes){
    const pos=table(timing,leg);
    assert.equal(pos('dead',20),null);assert.equal(pos('far',20)[1],69);
    assert.notDeepEqual(coord(pos('missing',0)),coord(pos('missing',20)));
    for(const key of ['missing','far']){
      const decisions=timing.filter(r=>r[1]===leg&&r[2]==='guard'&&r[3]===key);
      assert.deepEqual(decisions.map(r=>r[5]),[key,key,key]);
    }
  }
});

test('the support window separates 0.049 and 0.050 over this stone',()=>{
  const height=table(cycle,'height4-0');
  for(const t of [0.02,0.025,0.03,0.04,0.049,0.05]){
    assert.equal(height(t,0)[1],65+t);
    assert.equal(height(t,20)[0],t===0.05?1.5:2.5);
  }
  const raw=Buffer.alloc(4);raw.writeUInt32LE(0x3d4ccccd);
  assert.equal(raw.readFloatLE(),Math.fround(0.05));
});

test('the old return leg missed the destination, the new sweep includes both ends',()=>{
  const old=trial.find(r=>r[1]==='view-off'&&r[2]==='event'&&r[3]==='keep');
  assert.equal(old[6][0][0],2);
  assert.equal(first('view-off','start')[5][3][0],1.5);
  assert.equal(first('view-off','end')[5][3][0],1);
  const r=cycle.find(r=>r[1]==='axis4-1'&&r[2]==='piston'&&r[3]==='keep1');
  assert.deepEqual(r[5],[[2,64,-12]]);
  assert.deepEqual(r[6],[[1,64,-12],[2,64,-12]]);
});

test('four full direction trials keep both home cells through two round trips',()=>{
  const fixes=cycle.filter(r=>r[2]==='guard'&&r[5]==='returned');
  assert.equal(fixes.length,52);assert.ok(fixes.every(r=>r[4]===1));
  for(const f of faces){
    const initial=table(cycle,'axis'+f+'-0');
    for(let i=0;i<4;i++){
      const p=table(cycle,'axis'+f+'-'+i);
      for(const k of ['keep1','keep2','pin1','pin2','chain1','chain2','chain3','head1']){
        assert.deepEqual(coord(p(k,20)),coord(initial(k,0)));
      }
    }
  }
});

const sub={subscribe(){}};
const api=runInNewContext(source.replace(/^import .*$/gm,'').replaceAll('export function','function')+
  '\n({supports,saveHome,check})',{world:{afterEvents:{entitySpawn:sub,pistonActivate:sub}}});

test('the final sweep covers observed sources, destinations and bare arms once each',()=>{
  for(const r of cycle.filter(x=>x[2]==='piston')){
    const layout=cycle.find(x=>x[1]===r[1]&&x[2]==='layout');
    const [dx,dz]=layout.slice(-2);
    const [x,y,z]=r[6][0];
    const block={x:x-dx,y,z:z-dz,permutation:{getState:()=>dx?dx>0?4:5:dz>0?2:3}};
    const list=api.supports(block,{getAttachedBlocksLocations:()=>r[5].map(([x,y,z])=>({x,y,z}))},r[4]);
    assert.equal(JSON.stringify(list.map(p=>[p.x,p.y,p.z])),JSON.stringify(r[6]));
    assert.equal(new Set(list.map(p=>JSON.stringify(p))).size,list.length);
  }
});

test('the original frame, identity, dimension and chunk must remain available',()=>{
  const props=new Map(),calls=[];
  const d={id:'minecraft:overworld',getBlock:()=>({typeId:'aw:frame'}),isChunkLoaded:()=>true};
  const e={typeId:'aw:cl_keep',isValid:true,location:{x:1.5,y:65,z:0.5},dimension:d,
    getDynamicProperty:k=>props.get(k),setDynamicProperty:(k,v)=>props.set(k,v),teleport:p=>calls.push(p)};
  api.saveHome(e);e.location={x:2.5,y:65,z:0.5};api.saveHome(e);
  assert.equal(api.check(e),'returned');
  assert.deepEqual(calls,[{x:1.5,y:65,z:0.5}]);
  d.getBlock=()=>({typeId:'aw:window'});assert.equal(api.check(e),'missing');
  d.isChunkLoaded=()=>false;assert.equal(api.check(e),'unloaded');
  d.id='minecraft:nether';assert.equal(api.check(e),'unbound');
  e.isValid=false;assert.equal(api.check(e),'absent');
  assert.equal(calls.length,1);
});

test('the demo has the guarded script, matched resources and no test-world edits',()=>{
  const dir=mkdtempSync(join(tmpdir(),'clamp-'));
  try {
    const dest=join(dir,'demo.mcaddon');
    generate(dest,true);assert.throws(()=>generate(dest,true),{code:'EEXIST'});
    const outer=unzipSync(readFileSync(dest)),bp=unzipSync(outer['Clamp-BP.mcpack']),rp=unzipSync(outer['Clamp-RP.mcpack']);
    const txt=x=>Buffer.from(x).toString('utf8').replaceAll('\r','');
    const m=JSON.parse(txt(bp['manifest.json']));
    assert.equal(m.dependencies[0].uuid,JSON.parse(txt(rp['manifest.json'])).header.uuid);
    assert.equal(m.dependencies[1].version,'2.12.0');
    assert.equal(txt(bp[m.modules[1].entry]),source);
    assert.deepEqual(Object.keys(bp).filter(k=>k.endsWith('.js')),['scripts/clamp.js']);
    assert.ok(!source.includes('runCommand'));
    for(const key of ['free','keep','pin','lock','lose'])assert.deepEqual(JSON.parse(txt(bp['entities/'+key+'.json'])),actor(key));
    assert.ok(rp['textures/aw/frame.png']);
  } finally {rmSync(dir,{recursive:true,force:true});}
});

test('both books use the final supports function and all fourteen captures are available',()=>{
  const code=read('src/examples/Clamp.mdx').split('\n').slice(1,-2).join('\n').trim();
  assert.ok(code.includes('function supports'));assert.ok(source.includes(code));
  for(const root of ['docs/','i18n/en/docusaurus-plugin-content-docs/current/']){
    const raw=read(root+'content/entities.mdx');
    for(const link of ['<Clamp />','clamp/demo-off.png','clamp/demo-on.png','results/clamp.json'])assert.ok(raw.includes(link));
  }
  assert.equal(new Set(record.screens).size,14);
  for(const name of record.screens){
    const data=readFileSync(new URL('../static/img/design/addon-runtime/clamp/'+name+'.png',import.meta.url));
    assert.equal(data.readUInt32BE(),0x89504e47);assert.ok(data.length>1000);
  }
});
