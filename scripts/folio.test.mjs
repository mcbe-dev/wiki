import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build, pocket } from '../trials/addon-runtime/folio.mjs';

const bytes = key => readFileSync(new URL('../'+key,import.meta.url));
const sha = b => createHash('sha256').update(b).digest('hex');
const { screens, contentLog, packets, sha256, demoPack } = JSON.parse(bytes('trials/addon-runtime/results/folio.json'));
const byID = new Map(screens.map(x => [x.id,x]));
const at = id => byID.get(id);

test('Folio changes only two Pocket variables in the reproduction RP', () => {
  const doc = JSON.parse(bytes('src/examples/Folio.mdx').toString().trim().split('\n').slice(1,-1).join('\n'));
  assert.deepEqual(doc, pocket());
  assert.equal(doc.namespace,'crafting_pocket');
  assert.deepEqual(Object.keys(doc.inventory_screen_pocket),['$screen_content','$top_half_variant']);
  const root = mkdtempSync(join(tmpdir(),'folio-'));
  try {
    const dir = join(root,'sample');
    build(dir);
    const kit = unzipSync(readFileSync(join(dir,'Folio.mcpack')));
    assert.deepEqual(Object.keys(kit).sort(), ['manifest.json','pack_icon.png','ui/inventory_screen_pocket.json']);
    assert.deepEqual(JSON.parse(Buffer.from(kit['ui/inventory_screen_pocket.json'])),doc);
    for (const [k,b] of Object.entries(kit)) assert.equal(sha(b),demoPack[k]);
    for (const [name,cache] of [['folio',undefined],['atlas',true],['linen',false]]) {
      const ui = readFileSync(join(dir,name,'resource_packs',name,'ui/inventory_screen_pocket.json'));
      assert.deepEqual(JSON.parse(ui),pocket(cache));
    }
  } finally {
    rmSync(root,{recursive:true,force:true});
  }
});

test('Catalog, split, bag and unmodified Pocket tabs have different control trees', () => {
  assert.equal(screens.length,51);
  assert.deepEqual(Object.keys(sha256).sort(),[...byID.keys()].sort());
  for (const [id,x] of byID) {
    assert.equal(sha(bytes('static/img/design/addon-runtime/folio-'+id+'.jpg')),sha256[id]);
    assert.equal(x.mode, x.left ? 'pocket' : x.bag ? x.book ? 'split' : 'bag' : 'catalog');
    assert.ok(x.bar[2] > 0);
    if (x.mode === 'pocket') {
      assert.deepEqual(x.buttons,[null,null,null]);
      assert.ok(x.left && x.right);
      assert.equal(x.host,'inventory_screen_pocket');
    }
  }
  assert.deepEqual(at('pocket-inv').tabs, at('pocket-after-inv').tabs);
  assert.equal(at('pocket-after-inv').tabs[0],'inventory_tab_content');
  assert.deepEqual(at('pocket-start').tabs,at('pocket-reset').tabs);
  for (const chosen of ['split','bag']) {
    assert.equal(at('classic-after-'+chosen).mode,chosen);
    for (const k of ['two','on','off']) {
      assert.equal(at(k+'-'+chosen).mode,chosen);
      assert.equal(at(k+'-after-'+chosen).mode,'catalog');
      assert.equal(at(k+'-after-'+chosen).host,'inventory_screen_pocket');
      assert.equal(at(k+'-return').host,'inventory_screen');
      assert.equal(at(k+'-return').mode,'bag');
      assert.equal(at(k+'-after-catalog').mode,'catalog');
    }
  }
  assert.equal(at('two-rejoin').mode,'bag');
  assert.equal(at('scl-after-bag').mode,'bag');
  assert.equal(at('spk-after-bag').mode,'split');
  assert.equal(at('spk-after-bag').buttons[0],null);
  assert.equal(at('rp-after-bag').mode,'catalog');
  assert.equal(at('rp-return').mode,'bag');
});

test('Reported choices in SetPlayerInventoryOptions agree with the five captured bytes', () => {
  const indices = new Map(packets.map(p => [p.phase,p.rows.map(x => x.InventoryLayout)]));
  assert.deepEqual(indices.get('stock'),[2,1,3,3]);
  for (const k of ['two','on','off']) {
    assert.deepEqual(indices.get(k+'-1'),[2]);
    assert.deepEqual(indices.get(k+'-2'),[1]);
  }
  for (const segment of packets) for (const p of segment.rows) {
    const body = p.hex.split(' ').map(x=>parseInt(x,16));
    assert.deepEqual(body,[p.LeftInventoryTab*2,p.RightInventoryTab*2,Number(p.Filtering),
      p.InventoryLayout*2,p.CraftingLayout*2]);
    assert.equal(p.CraftingLayout,0);
  }
});

test('Marked samples survived the layout changes and were removed in all four lab worlds', () => {
  const logs = contentLog.map(line => JSON.parse(line.split('AW-FOLIO ')[1]));
  assert.equal(logs.length,39);
  assert.equal(logs.filter(l => l.cmd === 'sample').length,4);
  assert.equal(logs.filter(l => l.cmd === 'restore').length,4);
  assert.equal(logs.filter(l => l.label === 'final').length,4);
  let active = false;
  for (const x of logs) {
    if (x.cmd === 'sample') { assert.equal(active,false); active = true; }
    if (x.cmd === 'restore') { assert.equal(active,true); active = false; }
    assert.deepEqual([x.size,x.selected,x.empty,x.marked],[36,0,active ? 34 : 36,active]);
    if (x.label === 'final') assert.equal(x.mode,'Creative');
  }
  for (const phase of ['pre-rejoin','post-rejoin','spk-after-bag','two-after-bag']) {
    assert.equal(logs.find(e => e.label === phase).marked,true);
  }
  assert.equal(active,false);
});
