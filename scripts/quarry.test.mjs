import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { digits, encode, fieldWidth, increase, limits, ores, title } from '../trials/addon-runtime/quarry/codec.js';
import { layout, extract } from '../trials/addon-runtime/quarry/ui.mjs';
import { build, files } from '../trials/addon-runtime/quarry/build.mjs';

function controls(node, name) {
  return node.controls.find(child => child[name])[name];
}

test('Quarry records the two pages, a partial control and unchanged readings on re-entry', () => {
  const run = JSON.parse(readFileSync(new URL('../trials/addon-runtime/results/quarry.json',import.meta.url)));
  assert.deepEqual(run.order,ores);
  assert.deepEqual([run.final.sampleA,run.final.sampleB],limits);
  assert.equal(run.diagnostics[0].visible.filter(x => x !== null).length,4);
  assert.deepEqual(run.final.live.at(-1).seen,run.final.live.at(-2).seen);
  assert.deepEqual(run.final.live.at(-1).seen,[0,0,0,1,0,0,2,1,0]);
  assert.equal(Object.values(files()).flatMap(part => Object.keys(part)).length, run.filesMatched);
});

test('Quarry increments a decimal string without losing a digit or wrapping', () => {
  for (const s of [...limits.flat(), '9','9999999999999999999','9007199254740992','18446744073709551614']) {
    assert.equal(increase(s), s === '9'.repeat(digits) ? s : String(BigInt(s) + 1n));
  }
  for (const value of ['','00','01','9'.repeat(21),'-1','2.0','1e2','9~',' 0','0\n',4,null]) {
    assert.throws(() => increase(value));
    assert.throws(() => encode([value,...limits[0].slice(1)]));
  }
  assert.throws(() => encode(limits[0].slice(1)));
  assert.throws(() => encode(limits[0],'X'));
});

test('Quarry reads nine byte slices including repeats and ignores any tooltip suffix', () => {
  for (const values of [...limits,ores.map(() => '1'),ores.map(() => '9'.repeat(digits))]) {
    const line = encode(values);
    assert.equal(line.length,201);
    assert.equal(Buffer.byteLength(line),210);
    assert.equal(fieldWidth,23);
    for (const suffix of ['', '\n잠금 안내', '\nItem cannot be moved']) {
      const text = line + suffix;
      for (const [index,expected] of values.entries()) {
        const prefix = Buffer.from(text).subarray(0,3 + index * 23).toString();
        const rest = text.replaceAll(prefix,'');
        assert.equal(Buffer.from(rest).subarray(0,23).toString().replaceAll('~',''),'§e' + expected);
      }
    }
  }
});

test('Quarry uses one title-gated channel with one real slot and a visible way out', () => {
  const ui = layout();
  const overlay = ui.small_chest_panel.modifications[0].value[0].quarry_overlay;
  const host = controls(overlay,'host');
  assert.ok(host.ignored.includes(title));
  const frame = controls(host,'frame');
  assert.equal(frame.type,'panel');
  assert.equal(controls(frame,'sync').maximum_grid_items,1);
  const board = controls(frame,'board');
  const source = controls(controls(board,'channel'),'quarry_source');
  assert.equal(source.collection_index,0);
  assert.equal(source.bindings[0].binding_name,'#hover_text');
  assert.equal(source.bindings[0].binding_collection_name,'container_items');
  assert.ok(controls(board,'close@common.close_button'));
  for (const i of ores.keys()) {
    const label = controls(board,'total'+i);
    assert.equal(label.bindings[0].source_control_name,'quarry_source');
    assert.equal(label.bindings[1].source_property_name,extract(i));
    assert.ok(extract(i).includes("'%."+(3+i*23)+"s'"));
    assert.ok(extract(i).includes("'%.23s'"));
  }
  const bp = files().behavior_packs;
  const entity = bp['entities/reader.json']['minecraft:entity'];
  const inv = entity.components['minecraft:inventory'];
  assert.equal(inv.private,false);
  assert.equal(inv.inventory_size,1);
  assert.equal(inv.can_be_siphoned_from,false);
  assert.equal(entity.description.is_summonable,true);
});

test('Quarry builds both matching packs with all labels and no world data', () => {
  const temp = mkdtempSync(join(tmpdir(),'quarry-'));
  try {
    const out = join(temp,'trial');
    build(out);
    const archive = unzipSync(readFileSync(join(out,'Quarry.mcaddon')));
    const parts = files();
    assert.deepEqual(Object.keys(archive),['behavior_packs.mcpack','resource_packs.mcpack']);
    for (const [kind,tree] of Object.entries(parts)) {
      const zip = unzipSync(archive[kind+'.mcpack']);
      assert.deepEqual(Object.keys(zip),Object.keys(tree));
      for (const [path,bytes] of Object.entries(zip)) {
        const expected = readFileSync(join(out,kind,'quarry',path));
        assert.deepEqual(Buffer.from(bytes),expected);
      }
    }
    const bp = parts.behavior_packs, rp = parts.resource_packs;
    assert.ok(bp['manifest.json'].dependencies.some(dep => dep.uuid === rp['manifest.json'].header.uuid));
    for (const language of ['ko_KR','en_US']) {
      const lang = rp['texts/'+language+'.lang'];
      for (const ore of ores) {
        assert.ok(lang.includes('quarry.'+ore+'='));
        assert.ok(rp['textures/quarry/'+ore+'.png'].length);
      }
    }
  } finally {
    rmSync(temp,{recursive:true,force:true});
  }
});
