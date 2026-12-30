import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { block, build, controls, invalid, model, packs } from '../trials/addon-runtime/oriel.mjs';

const bytes = key=>readFileSync(new URL('../'+key,import.meta.url));
const sha = b=>createHash('sha256').update(b).digest('hex');
const result = JSON.parse(bytes('trials/addon-runtime/results/oriel.json'));
const cases=result.observations;
const log=result.contentLog.map(row=>JSON.parse(row.split('AW-ORIEL ')[1]));
const observation=name=>cases.find(r=>r.name===name);
const state=name=>log[cases.indexOf(observation(name))].state;
const update=name=>observation(name).rows[0][1].NewBlockRuntimeID;
const bits=name=>result.colors[name].map(n=>Number(n>600)).join('');
const geometry=name=>block(name)['minecraft:block'].components['minecraft:geometry'];
const bones=name=>model(name)['minecraft:geometry'][0].bones;

test('Names and parent links isolate direct, nested and similarly named panes',()=>{
  const base=bones('plain');
  assert.deepEqual(base.map(b=>[b.name,b.parent]),[
    ['frame',undefined],['holder',undefined],['bank','holder'],['pane','bank'],
    ['leaf','pane'],['bank_trim','frame'],['cap','bank_trim'],
  ]);
  assert.ok(!base[1].cubes);
  assert.ok(base.slice(2).every(b=>b.cubes.length===4));
  const exact=structuredClone(base);
  exact[5].name='bank*';
  exact[6].parent='bank*';
  assert.deepEqual(bones('literal'),exact);
  for (const [name,keys] of Object.entries({...controls,...invalid})) {
    assert.deepEqual(geometry(name).bone_visibility??{},keys,name);
    assert.ok(Object.values(keys).every(k=>typeof k==='string'));
  }
  assert.deepEqual(invalid.star,invalid.literal);
  assert.deepEqual(controls.parent,{bank:'false'});
  assert.deepEqual(controls.child,{pane:'false'});
  assert.deepEqual(controls.empty,{holder:'false'});
});

test('Laboratory phase and block state readings match the observation order',()=>{
  assert.equal(cases.length,48);
  assert.equal(log.length,42);
  assert.equal(log.length,cases.filter(t=>t.mode!=='crest').length);
  for (const [i,p] of log.entries()) {
    const row=cases[i];
    assert.equal(row.cmd.startsWith('click')?'read '+row.name:row.cmd,p.op+' '+p.arg);
    if (p.op==='show') assert.equal(p.after,p.arg==='oriel'?'aw:oriel':'aw:oriel_'+p.arg);
    else if (p.op==='remove') assert.equal(p.after,'minecraft:air');
    else assert.equal(p.after,p.before);
    if (i>0 && row.mode===cases[i-1].mode) {
      assert.ok(p.tick>log[i-1].tick);
      assert.equal(p.before,log[i-1].after);
    }
  }
  assert.equal(bits('plain'),'11111');
  assert.equal(bits('empty'),'11111');
  for (const [name,pattern] of Object.entries({
    parent:'01111',decouple:'01111',child:'10111',split:'10111',
    grand:'11011',sibling:'11101',chain:'00011',
  })) assert.equal(bits(name),pattern,name);
});

test('All sixteen combinations render on the same type and return to the initial runtime ID',()=>{
  const seen=new Set();
  for (let i=0;i<16;i++) {
    const name='mask'+String(i).padStart(2,'0');
    assert.equal(state(name)['aw:mask'],i);
    assert.equal(log[cases.indexOf(observation(name))].after,'aw:oriel_steps');
    const panes=[1,2,4,8].map(bit=>(i&bit)?0:1);
    assert.equal(bits(name),panes.join('')+'1',name);
    seen.add(update(name));
  }
  assert.equal(seen.size,16);
  assert.equal(update('mask00'),update('steps'));
  assert.equal(bits('mask00'),bits('steps'));
});

test('The star was literal and all seven diagnostic errors stay in the negative pack',()=>{
  assert.equal(result.errors.length,7);
  for (const name of Object.keys(invalid)) {
    const match=result.errors.filter(s=>s.includes("'aw:oriel_"+name+"'"));
    assert.equal(match.length,name==='literal'?0:1);
    if (match.length) {
      assert.ok(match[0].includes('bone '+Object.keys(invalid[name])[0]+' is invalid'));
      assert.equal(bits(name),'11111');
    }
  }
  assert.equal(bits('literal'),'11101');
  assert.equal(bits('star'),'11111');
});

test('Real placement, interaction requests, state packets, reentry and cleanup agree',()=>{
  const ids=['demo0','shut','all','back'].map(update);
  assert.equal(new Set(ids).size,4);
  for (const [k,name] of ['demo0','shut','all','back'].entries()) {
    assert.equal(state(name)['aw:phase'],k);
  }
  assert.equal(state('neighbor')['aw:phase'],1);
  assert.deepEqual(observation('neighbor').requests,[]);
  assert.deepEqual(observation('neighbor').rows,[]);
  assert.equal(cases.flatMap(t=>t.rows).length,46);
  for (const row of cases) {
    for (const [n,p] of row.rows) {
      assert.ok(row.from<=n && n<=row.to,row.name);
      assert.deepEqual(p.Position,result.location[row.mode]);
      assert.equal(p.Layer,0);
    }
  }
  for (const [i,name] of ['placed','left-off','right-off','closed','reopen'].entries()) {
    const row=observation(name);
    assert.equal(row.requests.length,1);
    const [req]=row.requests;
    assert.ok(req.n>=row.from && req.n<row.rows[0][0]);
    assert.equal(req.face,i===0?1:2);
    assert.deepEqual(req.origin,i===0?[0,-61,3]:[0,-60,3]);
    if (i) {
      assert.equal(req.item,0);
      assert.equal(req.previous,ids[i-1]);
    } else {
      assert.notEqual(req.item,0);
    }
    assert.equal(update(name),ids[i%4]);
    assert.equal(bits(name),['11111','00011','11100','00000','11111'][i]);
  }
  assert.equal(bits('kept'),'00000');
  assert.equal(bits('reload'),'00000');
  for (const mode of ['posts','wrong','crest']) {
    assert.equal(update('clean-'+mode),update('clean-posts'));
    assert.equal(bits('clean-'+mode),'00000');
  }
});

test('Article and standalone pack use the same block component and the original picture files',()=>{
  const example=bytes('src/examples/Oriel.mdx').toString();
  const json=example.match(/\x60{3}json[^\n]*\n([\s\S]+?)\n\x60{3}/);
  assert.deepEqual(JSON.parse(json[1]),geometry('oriel'));
  for (const root of ['docs','i18n/en/docusaurus-plugin-content-docs/current']) {
    const text=bytes(root+'/content/blocks.mdx').toString();
    assert.ok(text.includes('<Oriel />'));
    for (const match of text.matchAll(/oriel-([a-z0-9-]+)\.jpg/g)) assert.ok(result.photos[match[1]]);
  }
  assert.equal(Object.keys(result.photos).length,51);
  for (const [name,hash] of Object.entries(result.photos)) {
    const b=bytes('static/img/design/addon-runtime/oriel-'+name+'.jpg');
    assert.equal(sha(b),hash);
    assert.equal(b.readUInt16BE(0),0xffd8);
    assert.equal(b.readUInt16BE(b.length-2),0xffd9);
  }
});

test('Build emits one playable block and leaves the commands and invalid names in isolated packs',()=>{
  const root=mkdtempSync(join(tmpdir(),'aw-oriel-'));
  try {
    const destination=join(root,'fresh');
    build(destination);
    assert.throws(()=>build(destination),/EEXIST/);
    const demo=unzipSync(readFileSync(join(destination,'Oriel.mcaddon')));
    assert.deepEqual(Object.keys(demo).sort(),['Oriel-BP.mcpack','Oriel-RP.mcpack']);
    const hashes={};
    for (const [side,kind] of [['BP','behavior_packs'],['RP','resource_packs']]) {
      const files=unzipSync(demo['Oriel-'+side+'.mcpack']);
      for (const [file,b] of Object.entries(files)) {
        hashes[kind+'/'+file]=sha(b);
        assert.equal(sha(readFileSync(join(destination,'crest',kind,'crest',file))),sha(b));
      }
      if (side==='BP') {
        assert.deepEqual(Object.keys(files).filter(k=>k.startsWith('blocks/')),['blocks/oriel.json']);
        const script=Buffer.from(files['scripts/main.js']).toString();
        assert.match(script,/onPlayerInteract/);
        assert.match(script,/block\.typeId !== 'aw:oriel'/);
        assert.doesNotMatch(script,/scriptEventReceive|runCommand|\.setType\(|\.getBlock\(/);
        assert.deepEqual(JSON.parse(Buffer.from(files['blocks/oriel.json'])),block('oriel'));
      }
    }
    assert.deepEqual(hashes,result.released);
    assert.ok(!('blocks/oriel.json' in packs('wrong').behavior_packs));
    assert.deepEqual(packs('posts').behavior_packs['blocks/oriel.json'],block('oriel'));
  } finally {
    rmSync(root,{recursive:true,force:true});
  }
});
