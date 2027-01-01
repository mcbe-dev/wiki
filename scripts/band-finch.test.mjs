import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { palette, bodyMesh, bandMesh, dyeMask, alphas, swatches } from '../trials/addon-runtime/band-finch-art.mjs';
import { behavior, build, client, controllers } from '../trials/addon-runtime/band-finch.mjs';

const description = key => client(key)['minecraft:client_entity'].description;
const actor = key => behavior(key)['minecraft:entity'];

test('Band Finch ships two original actors, their art and no script or lab tools', t => {
  const dir = mkdtempSync(join(tmpdir(), 'band-finch-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const out = join(dir, 'packs');
  build(out);
  assert.throws(() => build(out), { code: 'EEXIST' });
  const kit = unzipSync(readFileSync(join(out, 'BandFinch.mcaddon')));
  const read = name => JSON.parse(Buffer.from(kit[name]).toString());
  assert.deepEqual(Object.keys(kit).filter(name => name.startsWith('FinchBP/entities/')).sort(),
    ['FinchBP/entities/band.json', 'FinchBP/entities/crest.json']);
  const bp = read('FinchBP/manifest.json');
  const rp = read('FinchRP/manifest.json');
  assert.deepEqual(bp.modules.map(m => m.type), ['data']);
  assert.deepEqual(rp.modules.map(m => m.type), ['resources']);
  assert.deepEqual(bp.dependencies, [{ uuid: rp.header.uuid, version: rp.header.version }]);
  assert.equal(new Set([bp.header.uuid, rp.header.uuid, bp.modules[0].uuid, rp.modules[0].uuid]).size, 4);
  for (const [path, raw] of Object.entries(kit)) {
    const [prefix, ...parts] = path.split('/');
    const folder = prefix === 'FinchBP' ? 'behavior_packs' : 'resource_packs';
    assert.doesNotMatch(path, /chart|mixed|script|\.js$/);
    assert.deepEqual(Buffer.from(raw), readFileSync(join(out, 'finch', folder, 'finch', ...parts)));
    if (path.endsWith('.json')) assert.doesNotMatch(JSON.stringify(read(path)), /runtime_identifier|minecraft:player|minecraft:world/);
  }
  for (const type of ['band', 'crest']) {
    const desc = description(type);
    assert.equal(desc.identifier, actor(type).description.identifier);
    assert.ok(actor(type).components['minecraft:persistent']);
    for (const ref of Object.values(desc.textures)) {
      assert.ok(kit['FinchRP/' + ref + '.png'] || kit['FinchRP/' + ref + '.tga'], ref);
    }
    for (const name of desc.render_controllers) assert.ok(controllers(false).render_controllers[name], name);
  }
  const lab = JSON.parse(readFileSync(join(out, 'dyes/behavior_packs/dyes/manifest.json')));
  assert.equal(lab.dependencies.find(v => v.module_name === '@minecraft/server').version, '2.12.0');
  const probe = readFileSync(join(out, 'dyes/behavior_packs/dyes/scripts/main.js'), 'utf8');
  assert.doesNotMatch(probe, /PALETTE|\.setProperty\(|\.value\s*=|\.tame\(/);
  for (const variant of evidence.runs) {
    const folder = join(out, variant.run);
    const wrappers = ['behavior_packs', 'resource_packs'].map(type =>
      JSON.parse(readFileSync(join(folder, 'world_' + type + '.json'))));
    assert.deepEqual(wrappers, variant.active.map(pack_id => [{ pack_id, version: evidence.packVersion }]));
    const mask = readFileSync(join(folder, 'resource_packs', variant.run, 'textures/entity/aw_finch/mask.tga'));
    assert.deepEqual(mask, dyeMask(variant.maskAlpha));
    const data = JSON.parse(readFileSync(join(folder, 'behavior_packs', variant.run, 'manifest.json')));
    assert.deepEqual(data.header.min_engine_version, evidence.minEngineVersion);
    assert.equal(data.dependencies.find(d => d.module_name === '@minecraft/server')?.version ?? null, variant.server);
  }
});

test('One palette covers all sixteen dye identifiers, filter labels and custom textures once', () => {
  assert.deepEqual(palette.map(row => row.name), [
    'white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray',
    'light_gray', 'cyan', 'purple', 'blue', 'brown', 'green', 'red', 'black',
  ]);
  for (const key of ['name', 'item', 'filter', 'index', 'rgb']) {
    assert.equal(new Set(palette.map(row => row[key])).size, 16);
  }
  assert.equal(palette[5].filter, 'light_green');
  assert.equal(palette[8].filter, 'silver');
  assert.equal(palette[11].item, 'minecraft:blue_dye');
  assert.equal(palette[14].item, 'minecraft:red_dye');
  const trim = controllers(false).render_controllers['controller.render.aw.trim'];
  assert.equal(trim.textures[0], "Array.trims[query.property('aw:band')]");
  assert.deepEqual(trim.arrays.textures['Array.trims'], palette.map(row => 'Texture.' + row.name));
});

test('Only the separate collar geometry uses dye masking or a selected texture', () => {
  assert.equal(description('band').materials.default, 'entity_alphatest');
  assert.equal(description('band').materials.band, 'entity_change_color');
  assert.equal(description('crest').materials.band, 'entity_alphatest');
  assert.deepEqual(controllers(false).render_controllers['controller.render.aw.finch'].textures, ['Texture.default']);
  const base = bodyMesh()['minecraft:geometry'][0];
  const stripe = bandMesh()['minecraft:geometry'][0];
  assert.equal(base.bones.some(b => b.name === 'band'), false);
  assert.deepEqual(stripe.bones.map(b => b.name), ['band']);
  assert.equal(swatches.length, 4);
  assert.equal(alphas.length, 8);
  const off = dyeMask(0), on = dyeMask(255);
  assert.deepEqual(on.subarray(0, 18), off.subarray(0, 18));
  for (let start = 18; start < off.length; start += 4) {
    assert.deepEqual(on.subarray(start, start + 3), off.subarray(start, start + 3));
    assert.deepEqual([off[start + 3], on[start + 3]], [0, 255]);
  }
});

test('The tag and ownership check both come after hand and different-color checks', () => {
  const native = actor('band');
  const controlled = actor('crest');
  assert.ok(native.components['minecraft:is_dyeable']);
  assert.equal(native.components['minecraft:color'].value, 14);
  assert.equal(controlled.components['minecraft:is_dyeable'], undefined);
  assert.equal(controlled.components['minecraft:color'], undefined);
  assert.equal(native.components['minecraft:interact'], undefined);
  assert.deepEqual(controlled.description.properties['aw:band'],
    { type: 'int', range: [0, 15], default: 14, client_sync: true });
  const rules = controlled.components['minecraft:interact'].interactions;
  assert.equal(rules.length, 16);
  for (const [i, rule] of rules.entries()) {
    const event = rule.on_interact;
    assert.equal(event.target, 'self');
    assert.equal(rule.use_item, true);
    assert.deepEqual(event.filters.all_of, [
      { test: 'has_equipment', subject: 'other', domain: 'interaction_hand', value: palette[i].item },
      { test: 'int_property', subject: 'self', domain: 'aw:band', operator: '!=', value: i },
      { any_of: [
        { test: 'is_owner', subject: 'other', value: true },
        { test: 'has_tag', subject: 'other', value: 'aw.tailor' },
      ] },
    ]);
    assert.deepEqual(controlled.events[event.event], { set_property: { 'aw:band': i } });
  }
});

const raw = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const evidence = JSON.parse(raw('trials/addon-runtime/results/band-finch.json'));
const samples = (run, phase, label) => evidence.rows.filter(r => r.run === run && r.phase === phase && r.label === label);
function one(run, phase, label = 'read') {
  const rows = samples(run, phase, label);
  assert.equal(rows.length, 1, [run, phase, label].join('/'));
  return rows[0];
}

test('Shared JSON excerpts are literal subsets of the two release entities and controllers', () => {
  const blocks = name => [...raw('src/examples/' + name + '.mdx')
    .matchAll(/\x60{3}json\s+([\s\S]*?)\x60{3}/g)].map(m => JSON.parse(m[1]));
  const [entity, rp, rendering] = blocks('BandFinch');
  for (const [k, v] of Object.entries(entity.components)) assert.deepEqual(v, actor('band').components[k]);
  for (const [k, v] of Object.entries(rp)) assert.deepEqual(v, description('band')[k]);
  for (const [k, v] of Object.entries(rendering.render_controllers)) {
    assert.deepEqual(v, controllers(false).render_controllers[k]);
  }
  const [blue] = blocks('BandFinchPermit');
  const crest = actor('crest');
  assert.deepEqual(blue.description.properties, crest.description.properties);
  assert.deepEqual(blue.components['minecraft:interact'].interactions,
    [crest.components['minecraft:interact'].interactions[11]]);
  assert.deepEqual(blue.events, { 'aw:paint_blue': crest.events['aw:paint_blue'] });
});

test('Measured item, built-in color, is_color and settled custom number all agree for 16 dyes', () => {
  assert.deepEqual(evidence.palette, palette);
  const hits = samples('blank', 'chart', 'interact');
  const filters = samples('blank', 'chart', 'filter').filter(r => r.tick > hits[0].tick);
  assert.equal(hits.length, 16);
  assert.equal(filters.length, 16);
  const chart = actor('chart').events['aw:read'].sequence;
  for (const [index, entry] of palette.entries()) {
    const hit = hits[index], check = filters[index];
    assert.deepEqual([hit.item, hit.before, hit.after, hit.color], [entry.name + '_dye', 3, 2, index]);
    assert.deepEqual([check.color, check.observed], [index, index]);
    assert.ok(hit.tick < check.tick && check.tick < (hits[index + 1]?.tick ?? Infinity));
    assert.equal(chart[index].filters.value, entry.filter);
    assert.equal(chart[index].set_property['aw:observed'], index);
    const key = 'c-' + index;
    const dye = one('dyes', key, 'interact');
    assert.deepEqual([dye.item, dye.before, dye.after, dye.tamed, dye.tailor], [hit.item, 3, 2, true, false]);
    for (const label of ['settled', 'read']) {
      const state = one('dyes', key, label);
      assert.deepEqual([state.color, state.dyeable, state.band, state.count], [null, false, index, 2]);
    }
  }
  const immediate = one('dyes', 'c-15', 'interact');
  const later = one('dyes', 'c-15', 'settled');
  assert.deepEqual([immediate.band, later.band, later.tick - immediate.tick], [14, 15, 3]);
  const rapid = ['guard-a', 'guard-b'].flatMap(phase => samples('blank', phase, 'interact').map(r => r.item));
  assert.deepEqual(hits.map(r => r.item).filter(name => !rapid.includes(name)), ['gray_dye', 'cyan_dye']);
});

test('Survival spends only for an allowed change, with a fresh read on rejoin and Creative controls', () => {
  for (const [phase, tamed, tag, band, used] of [
    ['wild-blue', false, false, 14, 0],
    ['grant-blue', false, true, 11, 1],
    ['repeat-blue', false, true, 11, 0],
    ['revoke-green', false, false, 11, 0],
    ['bond', true, false, 11, 1],
    ['owned-green', true, false, 13, 1],
    ['repeat-green', true, false, 13, 0],
    ['dual', true, true, 10, 1],
    ['after-rejoin', true, false, 9, 1],
  ]) {
    const after = one('blank', phase);
    assert.deepEqual([after.tamed, after.tailor, after.band], [tamed, tag, band], phase);
    const events = samples('blank', phase, 'interact');
    assert.equal(events.length, used);
    if (used) {
      assert.deepEqual([events[0].before, events[0].after, after.count], [3, 2, 2]);
    } else {
      const before = one('blank', phase, 'before');
      assert.deepEqual([after.held, after.count, after.band], [before.held, before.count, before.band]);
    }
  }
  const restored = samples('blank', 'start', 'spawn').find(r => r.actor === 'crest_finch');
  assert.equal(one('blank', 'before-save', 'before').band, 15);
  assert.deepEqual([restored.tamed, restored.tailor, restored.band], [true, false, 15]);
  const basic = one('dyes', 'native-blue', 'interact');
  assert.deepEqual([basic.actor, basic.color, basic.before, basic.after], ['band_finch', 11, 3, 2]);
  assert.equal(one('dyes', 'native-repeat').count, 2);
  assert.equal(samples('dyes', 'native-repeat', 'interact').length, 0);
  const saved = samples('dyes', 'start', 'spawn').find(r => r.actor === 'band_finch');
  assert.equal(saved.color, 11);
  assert.equal(one('dyes', 'red-after-rejoin').color, 14);
  for (const [phase, field, index] of [['creative-guard', 'band', 8], ['creative-native', 'color', 9]]) {
    const e = one('dyes', phase, 'interact');
    assert.deepEqual([e.before, e.after, one('dyes', phase)[field]], [2, 2, index]);
  }
});

test('The mixed control allowed an untagged dye and spent two green dyes on separate uses', () => {
  for (const [phase, expected] of [
    ['mixed-guest', [false, 11, 14, 1]],
    ['first-green', [true, 13, 14, 2]],
    ['second-green', [true, 13, 13, 1]],
    ['third-green', [true, 13, 13, 1]],
  ]) {
    const r = one('dyes', phase);
    assert.equal(r.actor, 'mix_finch');
    assert.equal(r.tamed, false);
    assert.deepEqual([r.tailor, r.color, r.band, r.count], expected);
  }
  const first = one('dyes', 'first-green', 'interact');
  const second = one('dyes', 'second-green', 'interact');
  assert.ok(first.tick < second.tick);
  assert.deepEqual([first.before, first.after, second.before, second.after], [3, 2, 2, 1]);
  assert.equal(samples('dyes', 'third-green', 'interact').length, 0);
});

test('The two mask trials differ at the band while the breast and clasp stay close', () => {
  assert.deepEqual(evidence.chartLayout.materials, swatches);
  assert.deepEqual(evidence.chartLayout.alpha, alphas);
  const rgb = (img, [x, y]) => [...evidence.pixels, ...evidence.chart]
    .find(s => s.img === img && s.x === x && s.y === y).rgb;
  const difference = (a, b) => Math.max(...a.map((v, index) => Math.abs(v - b[index])));
  const shift = (a, b, point) => difference(rgb(a, point), rgb(b, point));
  for (const [run, phase] of [['blank', 'alpha-zero'], ['dyes', 'native-blue']]) {
    assert.equal(one(run, phase, 'before').color, 14);
    assert.equal(one(run, phase).color, 11);
  }
  for (const [point, pos] of Object.entries(evidence.samples)) {
    assert.ok(shift('mask-zero-red', 'mask-zero-blue', pos) <= 4);
    assert.ok(point === 'collar' ? shift('native-red', 'native-blue', pos) > 100 :
      shift('native-red', 'native-blue', pos) <= 4);
  }
  for (const [index, y] of evidence.chartLayout.y.entries()) {
    const changed = x => shift('chart-red', 'chart-sky', [x, y]) > 60;
    assert.equal(changed(236), index === 2);
    assert.equal(changed(278), false);
    assert.equal(changed(524), index !== 0);
  }
});

test('Script-free evidence retains both colors, seed count and the original published JPEGs', () => {
  assert.deepEqual(evidence.runs.map(r => [r.server, r.logged]), [['2.12.0', 171], ['2.12.0', 111], [null, null]]);
  for (const variant of evidence.runs) {
    assert.equal(evidence.rows.filter(row => row.run === variant.run).length, variant.logged ?? 0);
  }
  assert.deepEqual(evidence.finch.map(s => s.slots.join('')), ['333', '233', '233', '233', '232', '222', '222']);
  for (const row of evidence.finch.slice(-2)) assert.deepEqual([row.band, row.crest], ['cyan', 'pink']);
  const path = 'rendering/render-controllers.mdx';
  const pages = [raw('docs/' + path), raw('i18n/en/docusaurus-plugin-content-docs/current/' + path)];
  for (const photo of evidence.screens) {
    const file = evidence.prefix + photo.img + evidence.suffix;
    const jpg = readFileSync(new URL('../' + file, import.meta.url));
    assert.equal(jpg.length, photo.size);
    assert.equal(jpg.readUInt16BE(), 0xffd8);
    assert.equal(jpg.readUInt16BE(jpg.length - 2), 0xffd9);
    assert.equal(createHash('sha256').update(jpg).digest('hex'), photo.sha256);
    for (const page of pages) assert.ok(page.includes(file.slice('static'.length)), file);
  }
});
