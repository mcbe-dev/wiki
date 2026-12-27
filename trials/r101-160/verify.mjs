import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {unzipSync,strFromU8} from 'fflate';
import {signature,write,guard,stamp,gray,signal,visibleRow,decode} from './runtime/model.js';
const bus=readFileSync(new URL('../../addons/hud-bus/bp/scripts/bus.js',import.meta.url));
const {accepts,packGuarded,sample}=await import('data:text/javascript;base64,'+bus.toString('base64'));
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const path='../../build-preview/runtime/';
const files=unzipSync(readFileSync(path+'runtime-kit.zip'));
const rows=readFileSync('cases.txt','utf8').trim().split(/\r?\n/).map(r=>r.split('|'));
assert.equal(rows.length,60);
const seen=new Set(),kits={},commands=new Map(),syntax=new Set();
for(const line of strFromU8(files.SHA256SUMS).trim().split('\n')){
  const [hash,name]=line.split('  ');
  assert.equal(createHash('sha256').update(files[name]).digest('hex'),hash,name);
  if(!name.endsWith('.mcaddon'))continue;
  const pack=unzipSync(files[name]),get=k=>JSON.parse(strFromU8(pack[k]));
  for(const [k,b] of Object.entries(pack)){
    if(k.endsWith('.json'))get(k);
    if(k.endsWith('.js')){
      const js=strFromU8(b);
      for(const [,file] of js.matchAll(/from ['"]\.\/([^'"]+)['"]/g))assert(pack['bp/scripts/'+file],file);
      if(!syntax.has(js)){
        const p=spawnSync(process.execPath,['--input-type=module','--check'],{input:js});
        assert.equal(p.status,0,k+' '+p.stderr);syntax.add(js);
      }
    }
    if(k.endsWith('.png'))assert.equal(Buffer.from(b).readUInt32BE(0),0x89504e47);
  }
  const bp=get('bp/manifest.json'),rp=get('rp/manifest.json');
  for(const {uuid} of [bp.header,...bp.modules,rp.header,...rp.modules]){
    assert.match(uuid,/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-8[a-f0-9]{3}-[a-f0-9]{12}$/);
    assert(!seen.has(uuid));seen.add(uuid);
  }
  assert.equal(bp.dependencies[0].uuid,rp.header.uuid);
  for(const d of get('rp/ui/_ui_defs.json').ui_defs)assert(pack['rp/'+d],d);
  const host=get('rp/ui/rt.json').host;
  assert(host);
  if(name==='pad.mcaddon'||name==='pad-stack.mcaddon'){
    const find=k=>host.controls.find(row=>row['case'+k])['case'+k].controls[0].a;
    assert.equal(find('131B').hover_control,'hover');
    assert.equal(find('140B').property_bag['#collection_index'],0);
    assert.equal(find('145B').button_mappings[0].scope,'global');
    assert.deepEqual(bp.header.version,[1,1,0]);
    if(name==='pad-stack.mcaddon')assert.equal(get('rp/ui/hud_screen.json').hud_screen.render_only_when_topmost,false);
  }
  const cfg=JSON.parse(strFromU8(pack['bp/scripts/config.js']).split('=')[1].split(';')[0]);
  kits[cfg.tag]=cfg;
}
for(const line of strFromU8(files['runs.csv']).trim().split('\n').slice(1)){
  const f=line.split(',');assert.equal(f.length,16);
  const [id,kit,cmd]=f,[,,ns,m]=cmd.split(' '),n=Number(ns),c=kits[kit];
  assert.equal(id,'R'+n);assert(c.ids.includes(n));
  if(c.lock){assert.equal(n,c.lock.n);assert(m===c.lock.mode||kit==='overlay-pass-repeat'&&m==='C')}
  const set=commands.get(n+m)||new Set();set.add(f[3]);commands.set(n+m,set);
}
rows.forEach((r,i)=>{
  const n=i+101;assert.equal(+r[0],n);assert.equal(r.length,9);
  assert(readFileSync('NATIVE.md','utf8').replaceAll('\r','').includes('## '+r[8]+'\n'));
  for(const m of kits.hud.variants[n]||'AB')assert.equal(commands.get(n+m)?.size,3);
});
const shapes=new Set();
for(let t=0;t<200;t++)shapes.add(signature(signal(101,'A',t)));
assert(shapes.size<200&&shapes.size>1);
for(const m of 'ABC'){
  let saved='',output=[];
  for(let i=0;guard(m,i);i++){
    const value=packGuarded(...guard(m,i),sample(i));
    if(accepts(saved,value))saved=value;
    output.push(saved.slice(3,8));
  }
  if(m==='A')assert.equal(output[2],'aa011');
  if(m==='B')assert.equal(output[3],'aa998');
  console.log('R107',m,output.join(' '));
}
for(let i=0;i<16;i++){
  const bits=gray(i)^gray((i+1)%16);
  assert.equal(bits&(bits-1),0);
  if(i<8)assert.deepEqual(decode(String(i),'C'),[i&1,(i>>1)&1,i>>2]);
}
assert.equal(visibleRow(4320,2),4323);
assert.notEqual(stamp('nether',1,2),stamp('overworld',1,2));
const state={version:1,value:1};assert.equal(write(state,0,1,true),state);
assert.equal(write(state,0,1,false).version,2);
console.log({packs:Object.keys(kits).length,cases:rows.length,variants:commands.size,signatureChanges:shapes.size});

const fast=unzipSync(readFileSync(path+'quick-kit.zip'));
for(const line of strFromU8(fast.SHA256SUMS).trim().split('\n')){
  const [hash,name]=line.split('  ');
  assert.equal(createHash('sha256').update(fast[name]).digest('hex'),hash);
  assert.deepEqual(fast[name],files[name]);
}
assert.equal(Object.keys(fast).filter(f=>f.endsWith('.mcaddon')).length,15);
const variant=unzipSync(fast['cost-switch.mcaddon']);
const subs=JSON.parse(strFromU8(variant['rp/manifest.json'])).subpacks;
assert.equal(subs.length,25);
for(const {folder_name:k} of subs)assert.deepEqual(variant['rp/subpacks/'+k+'/ui/rt.json'],unzipSync(files[k+'.mcaddon'])['rp/ui/rt.json']);
assert.equal(commands.size,139);
for(const f of ['README.md','START.md','CASES.md','NATIVE.md']){
  for(const [,dest] of strFromU8(files[f]).matchAll(/\]\(([^)]+)\)/g)){
    if(!dest.startsWith('https://'))assert(files[dest.split('#')[0]],dest);
  }
}
console.log('PASS quick kit, 25 equivalent cost profiles, document links');
