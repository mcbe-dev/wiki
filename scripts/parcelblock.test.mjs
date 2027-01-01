import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { unzipSync } from 'fflate';

const root = 'trials/addon-runtime';
const { lab } = JSON.parse(readFileSync(root + '/results/parcelblock.json'));
const rows = op => lab.filter(r => r[1] === op);
test('Parcel data and inventory are independent, break stages differ', () => {
  assert.deepEqual(rows('component').map(r => r[3].slice(1,3)), [
    [null,null],[null,null],[null,null],[14,null],[null,9],[16,9],[17,null],[18,null],[19,null],
  ]);
  assert.deepEqual(rows('read').map(r => r[3].map(e => [e[1], e[4]])), [
    [['before',73],['player',null],['break',null],['after',null]], [['before',73]], [['break',null]],
  ]);
});
test('Parcel powers the open container and compares vertical transfers', () => {
  assert.deepEqual(rows('power').filter(r => r[2] !== r[3] && typeof r[2] === 'number').map(r => r.slice(2)), [
    [0,15,'minecraft:diamond'], [15,0,'minecraft:coal'],
  ]);
  for (const op of ['hopper','vanilla']) {
    const r = rows(op);
    assert.equal(r.at(-1)[0]-r[0][0],100);
    assert.deepEqual(r.at(-1)[3].map(c => c[1]), op === 'hopper' ? [0,2,3] : [5,0,0]);
  }
});
test('Parcel two-part updates preserve per-part codes in both orders', () => {
  for (const op of ['both','swap']) {
    const end = rows(op).at(-1);
    assert.deepEqual(end[3].map(c=>[c[1],c[3],c[4]]),[[100,true,0],[101,true,1]]);
    assert.deepEqual(rows('load')[0][2],end[3]);
  }
  for (const op of ['bottom','top','late']) assert.ok(rows(op).at(-1)[3].every(c=>c[0]==='minecraft:air'));
  assert.equal(rows('late').find(r=>r[2]==='late')[3][1][0],'minecraft:air');
});
test('Parcel demo excludes lab commands and contains the tested script', t => {
  const folder = mkdtempSync(join(tmpdir(),'parcelblock-'));
  t.after(()=>rmSync(folder,{recursive:true, force:true}));
  for (const mode of ['lab','guide']) {
    const dir = join(folder,mode);
    execFileSync(process.execPath,[root+'/parcel/build.mjs',mode,dir]);
    const bp = join(dir,'behavior_packs/parcel');
    const depot = JSON.parse(readFileSync(join(bp,'blocks/depot.json')))['minecraft:block'].components;
    assert.equal('parcel:power' in depot,mode==='lab');
    assert.equal(depot['minecraft:block_entity'].container.title,'Parcel Depot');
  }
  const files = unzipSync(readFileSync(join(folder,'guide/Parcel.mcpack')));
  assert.deepEqual(Object.keys(files).filter(p=>p.startsWith('blocks/')).sort(),['blocks/depot.json','blocks/mast.json','blocks/seal.json']);
  const js = Buffer.from(files['scripts/main.js']).toString();
  assert.equal(js,readFileSync(root+'/parcel/guide.js','utf8'));
  assert.doesNotMatch(js,/runCommand|setItem|parcel:lab/);
});
