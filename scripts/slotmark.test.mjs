import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { unzipSync } from 'fflate';
import { build } from '../trials/addon-runtime/slotmark.mjs';

const file = name => readFileSync(new URL('../' + name, import.meta.url));
const data = JSON.parse(file('trials/addon-runtime/results/slotmark.json'));
const rows = name => data.frames.find(f => f.name === name).raw;
const count = (name, key) => rows(name).filter(s => s.includes(key)).length;

test('Slotmark ships isolated resource packs and modifies the intended controls only', t => {
  const root = mkdtempSync(join(tmpdir(), 'slotmark-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const ids = new Set();
  for (const mode of ['common','lab','guide','hud']) {
    const path = join(root, mode);
    build(mode, path);
    const files = unzipSync(readFileSync(join(path, 'Slotmark.mcpack')));
    const read = name => JSON.parse(Buffer.from(files[name]));
    for (const [name, bytes] of Object.entries(files))
      assert.deepEqual(Buffer.from(bytes), readFileSync(join(path, 'resource_packs/slotmark', name)));
    assert.deepEqual(JSON.parse(readFileSync(join(path, 'world_behavior_packs.json'))), []);
    ids.add(read('manifest.json').header.uuid);
    const icons = patch => {
      const [edit] = patch.modifications;
      assert.deepEqual([edit.array_name, edit.operation], ['controls','insert_back']);
      return Object.assign({}, ...edit.value);
    };
    const base = icons(read('ui/ui_common.json').container_item);
    assert.equal(!!base.slotmark_probe, ['common','lab'].includes(mode));
    assert.equal(!!files['ui/inventory_screen.json'], mode !== 'common');
    if (mode !== 'common') assert.deepEqual(icons(read('ui/inventory_screen.json').inventory_container_item), base);
    assert.equal(!!files['ui/hud_screen.json'], mode === 'hud');
    for (const [key, icon] of Object.entries(base)) {
      assert.equal(icon.bindings[0].binding_collection_name, '$item_collection_name');
      assert.equal(icon.bindings[0].binding_name, '#item_id_aux');
      if (icon.type !== 'image') continue;
      assert.ok(files[icon.texture + '.png']);
      if (mode === 'hud') {
        const hud = icons(read('ui/hud_screen.json').gui_hotbar_grid_item)[key];
        assert.equal(hud.bindings[0].binding_collection_name, '$hotbar_collection_name');
        assert.deepEqual(hud.bindings[1], icon.bindings[1]);
      }
    }
    assert.equal(base.slotmark_glint.bindings[1].source_property_name, '((#item_id_aux / 32768) = 637)');
    const mdx = file('src/examples/Slotmark.mdx').toString();
    const sample = JSON.parse(mdx.split('\n').slice(1,-2).join('\n'));
    assert.deepEqual(icons(sample.container_item).slotmark_sword, base.slotmark_sword);
  }
  assert.equal(ids.size, 4);
});

test('Creative search needs the second patch in these two controls', () => {
  const result = 'grid_item_for_recipe_book/';
  for (const [frame, n] of Object.entries({
    'common-search': 0, 'common-stone': 0, 'lab-search': 1, 'lab-stone': 1, 'lab-other': 0,
    'lab-return': 1, 'guide-search': 1, 'guide-picked': 1, 'guide-stone': 1, 'guide-iron': 0,
  })) assert.equal(count(frame, result), n);
  assert.equal(count('hud-search', 'slotmark_sword'), 4);
  assert.equal(count('hud-picked', 'slotmark_sword'), 5);
  assert.equal(count('guide-chest', 'small_chest_grid/'), 2);
});

test('Positive item numbers, the enchant bit, and the two threshold controls', () => {
  const id = data.registry.entries.find(x => x.Name === 'minecraft:diamond_sword').RuntimeID;
  assert.equal(id, 318);
  const packed = id * 65536 + 32768;
  assert.equal(Math.trunc(packed / 32768), 637);
  assert.equal(Math.trunc(packed / 65536), 318);
  assert.equal(Math.fround(packed - 1), packed);
  assert.notEqual(Math.fround(packed - 2), packed);
  assert.deepEqual(Object.keys(data.threshold).map(n => count(n, 'slotmark_glint')), [0,1,1,0,1]);
});

test('Key seven moves the badge into the third inventory cell and updates the visible HUD', () => {
  assert.equal(count('guide-hud','slotmark_'), 0);
  assert.equal(count('hud-reload','slotmark_'), 0);
  assert.equal(count('hud-live','gui_hotbar_grid_item/'), 6);
  for (const [before, after] of [['guide-survival','guide-swap'],['hud-bag','hud-bag-swap']]) {
    assert.equal(count(before, 'grid_item_for_hotbar/slotmark_glint'), 1);
    assert.equal(count(after, 'grid_item_for_inventory/slotmark_glint'), 1);
    assert.equal(count(after, 'grid_item_for_hotbar/slotmark_glint'), 0);
  }
  assert.equal(count('hud-survival','slotmark_glint'), 1);
  assert.equal(count('hud-swap','slotmark_glint'), 0);
  assert.equal(count('hud-swap','slotmark_stone'), 3);
});

test('Original screens and visible icon color samples retain the tooltip obstruction', () => {
  const folder = 'static/img/design/addon-runtime/slotmark/';
  assert.deepEqual(readdirSync(new URL('../' + folder, import.meta.url)).sort(), data.frames.map(f => f.name+'.png').sort());
  const missing = [];
  for (const f of data.frames) {
    const png = file(folder + f.name + '.png');
    assert.equal(createHash('sha256').update(png).digest('hex'), f.sha256);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)], f.size);
    assert.equal(f.raw.length, f.colorHits.length);
    f.colorHits.forEach((n,i) => { if (!n) missing.push([f.name,f.raw[i]]); });
  }
  assert.equal(data.frames.reduce((n,f) => n + f.raw.length, 0), 208);
  assert.deepEqual(missing, [['guide-bag', 'hotbar_grid/grid_item_for_hotbar/slotmark_sword  1216,761 24x24 layer=40']]);
});
