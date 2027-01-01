import '../trials/play-menu/test.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { pack } from '../trials/play-menu/build.mjs';
import { fixture, samples } from '../trials/play-menu/world-order.mjs';

const record = JSON.parse(readFileSync(new URL('../trials/play-menu/results.json', import.meta.url)));

test('the global shortcut is byte identical to the tested pack', () => {
  assert.equal(createHash('sha256').update(pack()).digest('hex'), record.packSha256);
});

test('the four local worlds follow LastPlayed across swaps, entry and edits', () => {
  const order = times => [...times.keys()].sort((a,b) => times[b] - times[a])
    .map(i => 'ABCD'[i]).join('');
  const rows = record.relativeOrder;
  for (const row of rows) {
    assert.equal(row.order, order(row.lastPlayed), row.event);
    if (row.image) assert.ok(statSync(new URL('../static/img/ore-ui/play-menu/' + row.image + '.jpg', import.meta.url)).size > 0);
  }
  assert.notEqual(order(record.fileTimeSeconds), rows[0].order);
  assert.deepEqual(rows[0].lastPlayed, rows[1].lastPlayed);
  const [a,b,c,d] = rows[1].lastPlayed;
  assert.deepEqual(rows[2].lastPlayed, [d,b,c,a]);
  assert.deepEqual(rows.slice(3).map((row,i) => row.lastPlayed.flatMap((v,j) =>
    v === rows[i+2].lastPlayed[j] ? [] : [j])), [[1],[3],[3],[2]]);
});

test('world-order fixture makes four unique, pack-free copies and refuses existing paths', t => {
  const root = mkdtempSync(join(tmpdir(), 'world-order-'));
  t.after(() => rmSync(root, {recursive:true,force:true}));
  const tag = (n, name, value) => Buffer.from([n,name.length,0,...Buffer.from(name),...value]);
  const off = ['LANBroadcast','LANBroadcastIntent','MultiplayerGame','MultiplayerGameIntent',
    'experiments_ever_used','saved_with_toggled_experiments'];
  const source = Buffer.concat([Buffer.alloc(8), ...off.map(k => tag(1,k,[0])),
    tag(1,'commandsEnabled',[1]), tag(3,'GameType',[1,0,0,0]),
    tag(4,'LastPlayed',Buffer.alloc(8)), tag(8,'LevelName',[1,0,65])]);
  source.writeUInt32LE(source.length - 8,4);
  const file = join(root,'level.dat'), dest = join(root,'worlds');
  writeFileSync(file,source);
  const now = record.relativeOrder[0].lastPlayed[0] + 600;
  fixture(root,dest,now);
  assert.deepEqual(readFileSync(file),source);
  assert.throws(() => fixture(root,dest,now), { code:'EEXIST' });
  for(const [i,[folder,title]] of samples.entries()){
    const path = join(dest,folder);
    assert.deepEqual(readdirSync(path).sort(), ['level.dat','levelname.txt','world_behavior_packs.json','world_resource_packs.json']);
    assert.equal(readFileSync(join(path,'levelname.txt'),'utf8'),title);
    const level = readFileSync(join(path,'level.dat'));
    assert.equal(level.readBigInt64LE(level.indexOf('LastPlayed')+10),BigInt(record.relativeOrder[0].lastPlayed[i]));
    assert.equal(Math.round(statSync(join(path,'level.dat')).mtimeMs / 1000),record.fileTimeSeconds[i]);
  }
});
