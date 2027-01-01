import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { board, build, trial } from '../trials/addon-runtime/loupe.mjs';

const bytes = key => readFileSync(new URL('../'+key,import.meta.url));
const sha = b => createHash('sha256').update(b).digest('hex');
const result = JSON.parse(bytes('trials/addon-runtime/results/loupe.json'));
const { screens, pixels, contentLog, clicks, packets, regions } = result;
const at = key => screens.find(s => s.key === key);
const events = contentLog.map(line => JSON.parse(line.split('AW-LOUPE ')[1]));
const read = label => events.find(e => e.label === label);

test('Loupe demo is exactly the standalone RP tested with vanilla items', () => {
  const root = mkdtempSync(join(tmpdir(),'loupe-'));
  try {
    const dir = join(root,'lab');
    build(dir);
    const rp = unzipSync(readFileSync(join(dir,'Loupe.mcpack')));
    const demo = trial('quays');
    assert.deepEqual(Object.keys(rp).sort(),['manifest.json','pack_icon.png',...Object.keys(demo)].sort());
    assert.deepEqual(Object.fromEntries(Object.entries(rp).map(([k,v]) => [k,sha(v)])),result.demoPack);
    const { header, modules } = JSON.parse(Buffer.from(rp['manifest.json']));
    assert.deepEqual(modules.map(m => m.type),['resources']);
    assert.equal(header.name,'Loupe');
    const ids = new Set([header.uuid,modules[0].uuid]);
    const snippet = bytes('src/examples/Loupe.mdx').toString();
    for (const [file,body] of Object.entries(demo)) {
      assert.deepEqual(JSON.parse(Buffer.from(rp[file])),body);
      const code = snippet.split('title="RP/'+file+'"')[1].split('```')[0];
      assert.deepEqual(JSON.parse(code),body,file);
    }
    for (const variant of ['trace','atlas','folio','linen','quays']) {
      for (const type of ['behavior_packs','resource_packs']) {
        const path = join(dir,variant,type,variant);
        const { header, modules } = JSON.parse(readFileSync(join(path,'manifest.json')));
        for (const { uuid } of [header,...modules]) {
          assert.ok(!ids.has(uuid));
          ids.add(uuid);
        }
      }
    }
  } finally {
    rmSync(root,{recursive:true,force:true});
  }
});

test('Original Loupe regions have published dimensions and digests', () => {
  assert.deepEqual(Object.keys(result.sha256).sort(),['board',...screens.map(s=>s.key)].sort());
  for (const [key,hash] of Object.entries(result.sha256)) {
    const png = bytes('static/img/design/addon-runtime/loupe-'+key+'.png');
    const region = key === 'board' ? regions.board
      : at(key).host === 'hud' ? regions.hud : at(key).profile ? regions.pocket : regions.classic;
    assert.equal(png.toString('ascii',1,4),'PNG');
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],region.slice(2));
    assert.equal(sha(png),hash,key);
  }
});

test('Board and wide controls draw square markers at four pixels per GUI unit of width', () => {
  const sizes = board().controls.flatMap(c => Object.entries(c)
    .filter(([k]) => k.startsWith('sample_')).map(([,v]) => v.size));
  assert.deepEqual(sizes,[[8,8],[16,16],[24,24],[32,16],[16,32],[32,32]]);
  for (const [i,[w,h]] of sizes.entries()) {
    assert.deepEqual(result.board[i].slice(2),[4*w,4*h]);
    assert.deepEqual(pixels.board[i].slice(2),[4*w,4*w]);
  }
  assert.deepEqual(at('parent-classic-chest').panel.slice(2),[128,128]);
  for (const host of ['hud','chest']) {
    const a = 'parent-classic-'+host, b = 'base-classic-'+host;
    assert.deepEqual(at(a).item,at(b).item);
    assert.deepEqual(pixels[a],pixels[b]);
  }
  assert.deepEqual(pixels['rect-classic-chest'].chest.pink.slice(2),[128,128]);
  assert.deepEqual(pixels['rect-pocket-chest'].chest.pink.slice(2),[144,144]);
  assert.deepEqual(pixels['rect-classic-hud'].hud.pink.slice(2),[64,64]);
});

test('Neighbor occlusion, bottom clipping and player rows differ by host', () => {
  for (const profile of ['classic','pocket']) {
    for (const host of ['chest','hud']) {
      const suffix = '-'+profile+'-'+host;
      const base = at('base'+suffix), large = at('large'+suffix);
      assert.deepEqual(large.cell,base.cell);
      if (host === 'chest') {
        const samples = screens.filter(s=>s.key.endsWith(suffix) && s.button);
        assert.ok(samples.length>0);
        for (const s of samples) assert.deepEqual(s.button,s.cell);
      }
      assert.deepEqual(at('release'+suffix).item,at('small'+suffix).item);
      assert.deepEqual(at('release'+suffix).hot,at('small'+suffix).hot);
      const ctx = host === 'hud' ? 'hud' : 'chest';
      for (const [single,pair] of [['large','pair'],['small','two']]) {
        const whole = pixels[single+suffix][ctx].pink;
        const { pink,blue } = pixels[pair+suffix][ctx];
        assert.equal(pink[2],large.cell[2]);
        assert.equal(pink[0]+pink[2],blue[0]);
        assert.deepEqual(blue.slice(2),whole.slice(2));
      }
    }
  }
  assert.deepEqual(pixels['large-classic-hud'].hud.pink.slice(2),[128,112]);
  assert.deepEqual(pixels['large-classic-chest'].player.pink.slice(2),[64,64]);
  assert.deepEqual(pixels['large-pocket-chest'].player.pink.slice(2),[144,129]);
});

test('Clicks in the cyan overlap select different cells and the held return is kept', () => {
  const entry = name => clicks.find(c => c.label === name);
  const request = name => packets.find(p => p.id === entry(name).newRequest);
  for (const prefix of ['c-','p-']) {
    const profile = prefix === 'c-' ? 'classic' : 'pocket';
    const key = 'pair-'+profile+'-chest';
    assert.equal(entry(prefix+'over-empty').newRequest,null);
    assert.deepEqual(read(prefix+'over-empty').markers,[1,0,1,0]);
    for (const id of [13,14]) {
      const label = prefix+'over-'+id;
      const [left,top,w,h] = pixels[key].chest.blue;
      const { x,y } = entry(label);
      assert.ok(x>=left && x<left+w && y>=top && y<top+h);
      assert.equal(Math.floor((x-at(key).cell[0])/at(key).cell[2])+13,id);
      assert.deepEqual(request(label).from,[7,id]);
      assert.deepEqual(request(label).to,[59,0]);
      assert.deepEqual(read(label).markers,id === 13 ? [1,1,0,1] : [1,1,1,0]);
    }
  }
  assert.equal(request('c-reset-14').to,null);
  assert.deepEqual(read('c-reset-14').markers,[1,1,1,0]);
  assert.deepEqual(request('retry-back').to,[7,14]);
  assert.deepEqual(read('retry-back').markers,[1,1,1,1]);
  assert.equal(events.filter(e=>e.cmd==='place').length,5);
  assert.equal(events.filter(e=>e.cmd==='remove' && !e.placed && e.empty===36
    && e.markers.every(x=>x===0)).length,5);
});
