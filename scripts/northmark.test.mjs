import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { build, files } from '../trials/addon-runtime/northmark/build.mjs';
import { position, project, tint, matches } from '../trials/addon-runtime/northmark/point.js';

const results = JSON.parse(readFileSync(new URL('../trials/addon-runtime/results/northmark.json', import.meta.url)));
const origin = {x:0, z:0, dimension:'minecraft:overworld'};
const here = (x,z) => ({ ...origin,x,z });
const move = (x,z) => project(here(x,z), origin);

test('Northmark uses floor at negative block edges and hides missing or foreign targets', () => {
  assert.deepEqual(position({x:-118.25, z:271.75}, origin.dimension),here(-119,271));
  assert.deepEqual(position({x:749984.5, z:-250024.5}, origin.dimension),here(749984,-250025));
  for (const p of [undefined, null, {}, here(1.5,7), here(NaN,1), here(1,Number.POSITIVE_INFINITY),
                  {...origin, dimension:'minecraft:nether'}]) assert.equal(project(p,origin), undefined);
  assert.equal(matches(undefined, undefined),false);
  assert.equal(matches(tint(undefined),undefined),true);
  assert.equal(matches(tint([0,0,197]),undefined),false);
});

test('Northmark covers all 4,225 in-range points without a lookup table', () => {
  const codes = new Set();
  for (let x=-32;x<=32;x++) for(let z=-32;z<=32;z++) {
    const p = move(x,z);
    assert.deepEqual(p,[32+x,32+z,197]);
    const c = tint(p);
    assert.ok(matches(c,p));
    assert.ok(matches({red:Math.fround(c.red),green:Math.fround(c.green),blue:Math.fround(c.blue)},p));
    assert.ok(!matches(c,[p[0],p[1],198]));
    const signed = (255<<24) | p[0]<<16 | p[1]<<8 | p[2];
    const shifted = (signed % 16777216) + 16777216;
    const word = shifted % 16777216;
    assert.deepEqual([Math.trunc(word/65536),Math.trunc(word/256)%256,word%256],p);
    codes.add(signed);
  }
  assert.equal(codes.size,4225);
});

test('Northmark clips by the longer axis and preserves the stored target', () => {
  assert.deepEqual(move(32,-32),[64,0,197]);
  assert.deepEqual(move(33,-33),[64,0,198]);
  assert.deepEqual(move(-100,50),[0,48,198]);
  assert.deepEqual(move(60,15),[64,40,198]);
  const target = Object.freeze(here(750000,-250000));
  assert.deepEqual(project(target,origin), [64,21,198]);
  assert.deepEqual(project(target,here(749984,-250025)),[48,57,197]);
  assert.deepEqual(project(target,here(749984,-250024)),[48,56,197]);
  assert.deepEqual(project(target,target),[32,32,197]);
  for (const x of [-2147483647,-16777217,0,2147483647]) {
    for (const z of [-29999991,33,16777217]) {
      const [u,v,b] = move(x,z);
      assert.ok([u,v].every(n=>Number.isInteger(n) && n>=0 && n<=64));
      assert.ok([u,v].some(n=>n===0 || n===64));
      assert.equal(b,198);
    }
  }
});

test('Northmark pack has one marker, two variable spacers, two languages and a stable server dependency', () => {
  const {behavior_packs:bp,resource_packs:rp} = files();
  const ui = rp['ui/hud_screen.json'];
  const strip = ui.root_panel.modifications[0].value[0].nm_strip;
  assert.equal(strip.collection_name,'hotbar_items');
  assert.equal(strip.controls[0].nm_slot.collection_index,0);
  const flat = JSON.stringify(ui);
  for(const name of ['needle','north_gap','west_gap','#size_binding_x_absolute','#size_binding_y_absolute']) {
    assert.equal(flat.split('"'+name+'"').length-1,1,name);
  }
  assert.equal(flat.includes('#item_id_aux'),false);
  for (const key of ['#item_custom_color','(#tag = 197)','(#tag = 198)','#visible']) assert.ok(flat.includes(key));
  const item = bp['items/northmark.json']['minecraft:item'];
  assert.equal(item.components['minecraft:max_stack_size'],1);
  assert.equal(item.components['minecraft:dyeable'].default_color,'#000000');
  const recipe = bp['recipes/northmark.json']['minecraft:recipe_shaped'];
  assert.equal(recipe.result.item,item.description.identifier);
  assert.equal(recipe.key.C.item,recipe.unlock[0].item);
  const [rpDep,script] = bp['manifest.json'].dependencies;
  assert.equal(rpDep.uuid,rp['manifest.json'].header.uuid);
  assert.deepEqual(script,{module_name:'@minecraft/server',version:'2.12.0'});
  for (const lang of rp['texts/languages.json']) {
    const table = rp['texts/'+lang+'.lang'];
    for (const key of ['nm.home','nm.far','nm.set','nm.first','nm.clear','item.nm:northmark.name']) assert.ok(table.includes(key+'='));
    assert.match(table,/nm\.set=[^\n]*%1[^\n]*%2/);
  }
});

test('Northmark reproduces the archive used by the client byte for byte', () => {
  const tmp = mkdtempSync(join(tmpdir(),'northmark-'));
  try {
    const dir = join(tmp,'pack');
    build(dir);
    const file = readFileSync(join(dir,'Northmark.mcaddon'));
    const hash = createHash('sha256').update(file).digest('hex');
    assert.equal(hash,results.pack.sha256);
    const archive = unzipSync(file);
    assert.deepEqual(Object.keys(archive).sort(),['behavior_packs.mcpack','resource_packs.mcpack']);
    for(const kind of ['behavior_packs','resource_packs']) {
      const contents = unzipSync(archive[kind+'.mcpack']);
      assert.equal(Object.keys(contents).length,results.pack[kind]);
      for(const [name,bytes] of Object.entries(contents)) {
        assert.deepEqual(Buffer.from(bytes),readFileSync(join(dir,kind,'northmark',name)));
      }
    }
  } finally { rmSync(tmp,{recursive:true,force:true}); }
});

test('Northmark matches measured 1930 by 1094 marker positions and hidden states', () => {
  const {samples} = results;
  assert.equal(samples.length,29);
  assert.equal(samples.filter(row=>row.markerPx).length,24);
  for(const row of samples) {
    const eye = here(...row.at);
    if (row.what==='nether') eye.dimension='minecraft:nether';
    const point = project(row.target ? here(...row.target):undefined, eye);
    if (!point) {
      assert.equal(row.markerPx,null,row.what);
      assert.equal(row.far,false,row.what);
      continue;
    }
    const [x,z,t] = point;
    assert.deepEqual(row.markerPx, [Math.round((396+x)*1930/480), Math.round((46+z)*1094/266)], row.what);
    assert.equal(t===198,row.far,row.what);
  }
  for (const row of results.controls.colors) {
    const [x,z,t] = row.rgb;
    assert.equal(!!row.markerPx,x<=64 && z<=64 && (t===197 || t===198),row.selector);
    if (row.markerPx) assert.deepEqual(row.markerPx, [Math.round((396+x)*1930/480), Math.round((46+z)*1094/266)]);
    assert.equal(row.far,t===198 && !!row.markerPx);
  }
});

test('The diagnostic item and events stay out of the playable Northmark pack', () => {
  const tmp=mkdtempSync(join(tmpdir(),'northmark-control-'));
  try {
    const dir=join(tmp,'control');
    build(dir,true);
    const bytes=readFileSync(join(dir,'NorthmarkLab.mcaddon'));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),results.controls.sha256);
    const all=unzipSync(bytes);
    const bp=unzipSync(all['behavior_packs.mcpack']);
    const rp=unzipSync(all['resource_packs.mcpack']);
    const json=file=>JSON.parse(Buffer.from(file).toString());
    const lab=json(bp['manifest.json']);
    assert.equal(lab.dependencies[0].uuid,json(rp['manifest.json']).header.uuid);
    assert.notEqual(lab.header.uuid,files().behavior_packs['manifest.json'].header.uuid);
    assert.equal(json(bp['items/sample.json'])['minecraft:item'].description.identifier,'nm:sample');
    assert.ok(bp['scripts/control.js']);
    assert.ok(!files().behavior_packs['scripts/control.js']);
    assert.ok(!files().behavior_packs['items/sample.json']);
    assert.doesNotMatch(files().behavior_packs['scripts/main.js'],/nm:lab|control\.js/);
    for (const section of ['samples','diagnostic','photos']) for (const row of results[section]) {
      if (!row.image) continue;
      const f=new URL('../static/img/design/addon-runtime/northmark/'+row.image,import.meta.url);
      assert.equal(readFileSync(f).readUInt32BE(0),0x89504e47,row.image);
    }
  } finally { rmSync(tmp,{recursive:true,force:true}); }
});
