import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { appearance, binding, build, item, model, names, packs } from '../trials/addon-runtime/windrose.mjs';

const bytes = key=>readFileSync(new URL('../'+key,import.meta.url));
const sha = b=>createHash('sha256').update(b).digest('hex');
const result = JSON.parse(bytes('trials/addon-runtime/results/windrose.json'));
const log = result.contentLog.map(s=>JSON.parse(s.split('AW-WINDROSE ')[1]));
const read = label=>log.find(p=>p.label===label);
const comp = name=>item(name)['minecraft:item'].components;
const bones = name=>model(name)['minecraft:geometry'][0].bones;
const desc = name=>appearance(name)['minecraft:attachable'].description;
const path = 'animations/pose.animation.json';

test('Slot and bone constants match the local string tags in the native handler',()=>{
  const tag = s=>{
    let n=14695981039346656037n;
    for (const c of s) n=BigInt.asUintN(64,n*1099511628211n)^BigInt(c.charCodeAt(0));
    return n.toString(16);
  };
  const trace=bytes('native-notes/addon-runtime/windrose.md').toString();
  for (const s of ['main_hand','off_hand','rightitem','leftitem','context.item_slot']) {
    assert.ok(trace.includes(tag(s)));
  }
});

test('Only the lab contains diagnostic bones and item variants',()=>{
  const bp=packs(true).behavior_packs;
  assert.equal(bp['manifest.json'].dependencies[1].version,'2.12.0');
  assert.match(bp['scripts/main.js'],/bag\.emptySlotsCount!==36/);
  assert.match(bp['scripts/main.js'],/hotbar\[i\]===i/);
  assert.equal(comp('rose_lock')['minecraft:allow_off_hand'],false);
  assert.ok(!('minecraft:allow_off_hand' in comp('rose_auto')));
  assert.equal(bones('rose_free')[0].binding,undefined);
  assert.equal(bones('rose_pin')[0].binding,"'rightitem'");
  for (const name of names) {
    assert.equal(desc(name).identifier,'aw:'+name);
    assert.equal(desc(name).geometry.default,'geometry.aw_'+name);
    assert.equal(model(name).format_version,'1.16.0');
    if (!['rose_pin','rose_free'].includes(name)) assert.equal(bones(name)[0].binding,binding);
    if (!['rose_auto','rose_lock'].includes(name)) assert.equal(comp(name)['minecraft:allow_off_hand'],true);
  }
  assert.equal(bones('rose_grid')[1].cubes.length,175);
  assert.equal(desc('rose_same').animations.pose,'animation.aw.windrose.same');
  assert.deepEqual(desc('rose_turn').scripts.animate,['pose','turn']);
  assert.deepEqual(desc('windrose').scripts.animate,['pose']);
});

test('Both guides include the same component, pivots and tested animation',()=>{
  const example=bytes('src/examples/Windrose.mdx').toString();
  const json=[...example.matchAll(/\x60{3}json[^\n]*\n([\s\S]+?)\n\x60{3}/g)].map(x=>JSON.parse(x[1]));
  assert.deepEqual(json[0],packs(false).behavior_packs['items/windrose.json']);
  assert.deepEqual(packs(true).behavior_packs['items/rose_grid.json'],item('rose_grid',true));
  assert.equal(item('windrose')['minecraft:item'].description.menu_category,undefined);
  assert.deepEqual(json[1],bones('windrose').map(({cubes,...rest})=>rest));
  for (const mode of [false,true]) assert.deepEqual(json[2],packs(mode).resource_packs[path]);
  for (const prefix of ['docs','i18n/en/docusaurus-plugin-content-docs/current']) {
    const article=bytes(prefix+'/content/items.mdx').toString();
    assert.ok(article.includes('<Windrose />'));
    assert.ok(article.includes('windrose-show-first.jpg'));
  }
});

test('The distributed pair has only the two data packs measured in the clean world',()=>{
  const root=mkdtempSync(join(tmpdir(),'aw-windrose-'));
  try {
    const out=join(root,'new');
    build(out);
    assert.throws(()=>build(out),/EEXIST/);
    const archive=unzipSync(readFileSync(join(out,'Windrose.mcaddon')));
    assert.deepEqual(Object.keys(archive).sort(),['Windrose-BP.mcpack','Windrose-RP.mcpack']);
    const files={};
    for (const [side,kind] of [['BP','behavior_packs'],['RP','resource_packs']]) {
      const zip=unzipSync(archive['Windrose-'+side+'.mcpack']);
      for (const [p,b] of Object.entries(zip)) {
        assert.doesNotMatch(p,/^(scripts|entity|ui)\/|rose_/);
        assert.equal(sha(b),sha(readFileSync(join(out,'beams',kind,'beams',p))));
        files[kind+'/'+p]=sha(b);
      }
      assert.deepEqual(JSON.parse(Buffer.from(zip['manifest.json'])).modules.map(m=>m.type),
        [side==='BP'?'data':'resources']);
    }
    assert.deepEqual(files,result.released);
    for (const [file,raw] of Object.entries(result.measuredLab)) {
      const b=readFileSync(join(out,'wings',file));
      if (file==='behavior_packs/wings/items/rose_grid.json') {
        assert.equal(sha(b),result.listedGrid);
        const original=JSON.parse(b);
        delete original['minecraft:item'].description.menu_category;
        assert.equal(sha(JSON.stringify(original,null,2)+'\n'),raw);
      } else {
        assert.equal(sha(b),raw,file);
      }
    }
  } finally {
    rmSync(root,{recursive:true,force:true});
  }
});

test('Main and offhand identities were measured independently of the visible markers',()=>{
  assert.equal(log[0].op,'place');
  assert.deepEqual(log[0].hotbar,[0,1,2,3,4,5,6,7,-1]);
  assert.equal(log.at(-1).removed,true);
  for (const [label,main,off] of [
    ['dual',0,1],['solo',-1,1],['primary',0,-1],['none',-1,-1],
    ['pinned',-1,2],['same',0,5],['turn',0,6],['loose',-1,7],
    ['false',0,-1],['omit',0,-1],
  ]) {
    assert.deepEqual([read(label).main,read(label).off],[main,off],label);
  }
  for (const p of log) {
    const bag=log[0].hotbar.slice();
    if (p.off>=0) bag[p.off]=-1;
    assert.deepEqual(p.hotbar,bag,p.label);
    assert.equal(p.free,p.off>=0?29:28);
    assert.equal(p.main,bag[p.selected]);
  }
});

test('Packet replies acknowledge each move of one stack to an empty destination',()=>{
  for (const t of result.clicks) {
    assert.ok(t.to>=t.from);
    for (const tx of t.actions) {
      assert.equal(tx.status,0,t.label);
      assert.ok(t.from<=tx.out && tx.out<tx.in && tx.in<=t.to,t.label);
      assert.equal(tx.actions.length,1);
      const [[src,dst]]=tx.actions;
      assert.ok(src[2]>0);
      assert.equal(dst[2],0);
      const side=v=>tx.reply.find(r=>r[0]===v[0] && r[1]===v[1]);
      assert.deepEqual(side(src).slice(2),[0,0]);
      assert.deepEqual(side(dst).slice(2),[src[2],1]);
      const spot=t.slot==='off'?[34,1]:[28,t.slot];
      const cursor=[59,0];
      assert.deepEqual([src,dst].map(v=>v.slice(0,2)),
        t.label.endsWith('-lift')?[spot,cursor]:[cursor,spot]);
    }
  }
  assert.equal(result.clicks.length,43);
  assert.equal(result.clicks.flatMap(t=>t.actions).length,36);
  const clicks=label=>result.clicks.filter(t=>t.label===label);
  for (const tag of ['dual-on','pinned-on','turn-on','same-on','loose-on','show-on']) {
    const moved=clicks(tag+'-drop').flatMap(t=>t.actions);
    assert.equal(moved.length,1,tag);
    assert.deepEqual(moved[0].actions[0][1].slice(0,2),[34,1]);
  }
  for (const label of ['false-drop','omit-drop']) {
    assert.equal(clicks(label).length,1);
    assert.equal(clicks(label)[0].actions.length,0);
  }
});

test('The marker masks distinguish identity, asymmetric orientation and camera pose',()=>{
  const colors = k=>Object.keys(result.markers[k]).sort().join(' ');
  for (const tag of ['primary-first','same-first','solo-front','alone-front']) {
    assert.equal(colors(tag),'magentaR mintR',tag);
  }
  for (const tag of ['solo-first','alone-first','primary-front','pinned-front']) {
    assert.equal(colors(tag),'magentaL mintL',tag);
  }
  for (const tag of ['none-first','none-front']) assert.equal(colors(tag),'');
  for (const key of ['dual-first','dual-front','show-first','show-front','turn-front','same-front']) {
    assert.equal(colors(key),'magentaL magentaR mintL mintR',key);
    const p=result.markers[key];
    assert.ok(p.magentaL[1]<p.mintL[1]);
    assert.equal(p.magentaR[1]<p.mintR[1],key==='dual-front'||key==='show-front'||key==='same-front');
  }
  for (const k of ['up-first','down-first','yaw-first','again-first','upright-first','upright-front']) {
    assert.equal(colors(k),'magentaL magentaR mintL mintR',k);
  }
  assert.equal(colors('clean-first'),'');
  assert.equal(colors('pinned-first'),'');
  assert.equal(colors('loose-front'),'magentaL mintR');
  for (const [k,h] of Object.entries(result.photos)) {
    const b=bytes('static/img/design/addon-runtime/windrose-'+k+'.jpg');
    assert.equal(sha(b),h,k);
    assert.equal(b.readUInt16BE(0),0xffd8);
    assert.equal(b.readUInt16BE(b.length-2),0xffd9);
  }
});
