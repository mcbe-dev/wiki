import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { menuMapper } from '../trials/addon-runtime/menu-icons/map.mjs';
import { build } from '../trials/addon-runtime/menu-icons/build.mjs';
import { namedControl } from '../trials/addon-runtime/menu-icons/board.mjs';

const dir = 'trials/addon-runtime/menu-icons';
const json = file => JSON.parse(readFileSync(file));
const requests = json(join(dir, 'requests.json'));
const record = json('trials/addon-runtime/results/menu-icons.json');
const put = (file, data) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data));
};

function setup(t) {
  const root = mkdtempSync(join(tmpdir(), 'menu-icons-'));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const rp = join(root, 'base');
  // Minimal synthetic metadata. There is no vanilla art in this fixture.
  const paths = ['items/apple', 'items/door_acacia', 'blocks/door_acacia_upper', 'blocks/diamond_block', 'blocks/planks_oak', 'blocks/stone'];
  put(join(rp, 'contents.json'), { content: paths.map(name => ({ path: 'textures/' + name + '.png' })) });
  put(join(rp, 'blocks.json'), '{ // base\n"diamond_block":{"textures":"db"},"oak_stairs":{"textures":"oak"},"stone":{"textures":"rock"}}');
  put(join(rp, 'textures/terrain_texture.json'), { texture_data: {
    db: { textures: 'textures/blocks/diamond_block' }, oak: { textures: 'textures/blocks/planks_oak' },
    rock: { textures: [{ path: 'textures/blocks/stone' }, ...Array(6).fill('textures/other')] },
  } });
  return { root, rp };
}

test('Menu map reproduces the measured choices, including unresolved rows, and packs only original images', t => {
  const { root, rp } = setup(t);
  const out = join(root, 'pack');
  build(rp, out);
  assert.throws(() => build(rp, out), /EEXIST/);
  const own = join(out, 'resource_packs/quarry'), bp = join(out, 'behavior_packs/quarry');
  const args = [join(dir, 'map.mjs'), join(dir, 'requests.json'), '--rp', rp, '--rp', own, '--bp', bp];
  assert.deepEqual(JSON.parse(execFileSync(process.execPath, args)), record.mapping);
  assert.deepEqual(json(join(out, 'map.json')), record.mapping);
  const zip = unzipSync(readFileSync(join(out, 'quarry_icons.mcaddon')));
  const text = path => Buffer.from(zip[path]).toString();
  for (const [path, data] of Object.entries(zip)) {
    assert.match(path, /^(BP|RP)\//);
    const file = join(path.startsWith('BP/') ? bp : own, path.slice(3));
    assert.deepEqual(Buffer.from(data), readFileSync(file));
    if (path.endsWith('.png')) assert.match(path, /^RP\/textures\/(items\/quarry_|blocks\/quarry_|ui\/quarry\/)/);
    if (path.endsWith('.js')) execFileSync(process.execPath, ['--check', file]);
  }
  assert.equal(JSON.parse(text('RP/manifest.json')).header.uuid, record.rp);
  const manifest = JSON.parse(text('BP/manifest.json'));
  assert.equal(manifest.header.uuid, record.bp);
  assert.deepEqual(manifest.dependencies.map(d => d.uuid ?? d.version), [record.rp, record.server, record.serverUi.requested]);
  const ui = JSON.parse(text('RP/ui/quarry.json'));
  const main = Object.assign({}, ...ui.row.controls), controls = Object.assign({}, ...ui.checkrow.controls);
  assert.deepEqual(main.fixed_4.property_bag, { '#item_name': 'minecraft:oak_stairs', '#item_id_aux': 0 });
  assert.deepEqual(controls.fixed_4.property_bag, { '#item_name': 'minecraft:oak_stairs' });
  assert.ok(!main.fixed_7);
  assert.equal(main.late.property_bag['#item_name'], '');
  assert.equal(controls.late.property_bag['#item_name'], 'minecraft:apple');
  assert.equal(controls.id.bindings[0].source_control_name, 'late');
  assert.equal(ui.router.bindings[1].source_property_name, "('#menu_' + #title_text)");
  const shared = readFileSync('src/examples/MenuIcon.mdx', 'utf8').split('```')[1].slice(4);
  assert.deepEqual(JSON.parse(shared), namedControl('minecraft:oak_stairs'));
  const alt = JSON.parse(text('BP/scripts/rows.js').split(' = ')[1].trim().slice(0, -1));
  assert.deepEqual([alt[2].alt, alt[5].alt, alt[6].alt], [
    'textures/blocks/door_acacia_upper', 'textures/blocks/quarry_rings', 'textures/blocks/stone',
  ]);
  assert.ok(!alt[6].path && !alt[7].alt);
});

test('Menu map preserves namespaces, overrides, image evidence and ambiguity', t => {
  const { root, rp } = setup(t);
  const bp = join(root, 'bp'), high = join(root, 'high');
  put(join(bp, 'items/sub/one.json'), { 'minecraft:item': {
    description: { identifier: 'test:apple' }, components: { 'minecraft:icon': 'sample' },
  } });
  put(join(rp, 'textures/item_texture.json'), { texture_data: { sample: { textures: 'textures/items/apple' } } });
  put(join(high, 'textures/item_texture.json'), { texture_data: { sample: { textures: 'textures/items/fresh' } } });
  put(join(high, 'textures/items/fresh.png'), 'fixture');
  const resolve = menuMapper([['rp', rp], ['rp', high], ['bp', bp]]);
  assert.equal(resolve('test:apple').path, 'textures/items/fresh');
  assert.equal(resolve('test:apple').proof, 'file');
  assert.equal(resolve('minecraft:apple').proof, 'listed');
  assert.equal(resolve('other:apple').reason, 'no-definition');
  assert.equal(resolve('minecraft:iron_door').reason, 'provide-icon');
  assert.equal(resolve({ id: 'other:apple', icon: 'textures/items/nope' }).reason, 'file-not-found');
  assert.equal(resolve({ id: 'minecraft:stone', index: 7 }).reason, 'bad-index');
  assert.equal(resolve({ id: 'minecraft:stone', index: 1 }).reason, 'file-not-found');
  assert.throws(() => resolve({ id: 'test:apple', icon: 'textures/../pack_icon' }));
  assert.throws(() => namedControl("test:a' or 'x"));
});

test('Menu records distinguish an empty renderer from an absent control and preserve every selection', () => {
  const { runs, screensD, visibleControlsD } = record;
  assert.deepEqual(runs.map(r => [r.rows.length - 1, r.errors]), [[11, 11], [3, 3], [3, 0], [12, 0]]);
  for (const r of runs) {
    assert.deepEqual(r.rows[0].ids.map(s => s[0]), requests);
    assert.deepEqual(r.rows[0].ids.map(s => s[1]), [...Array(7).fill(true), false]);
    for (const event of r.rows.slice(1)) {
      assert.equal(event.op, 'pick');
      assert.equal(event.id, (event.mode === 'reverse' ? [...requests].reverse() : requests)[event.index]);
    }
  }
  const table = runs[3].rows.filter(row => row.mode === 'table');
  assert.deepEqual(table.map(r => r.index).sort(), requests.map((_, i) => i));
  assert.deepEqual(screensD.reverse.fixed, [...screensD.table.fixed].reverse());
  assert.deepEqual(screensD.plain, screensD.table.path);
  assert.deepEqual(screensD.table.bound, Array(8).fill(null));
  assert.deepEqual(screensD.checks.noAux, Array(8).fill(null));
  assert.deepEqual(screensD.checks.seed, Array(8).fill('apple'));
  assert.deepEqual(screensD.checks.readback, requests);
  assert.equal(visibleControlsD.table.fixed_.length, 7);
  assert.deepEqual(visibleControlsD.checks.fixed_, visibleControlsD.table.fixed_);
  for (const k of ['table', 'checks', 'reverse']) assert.equal(visibleControlsD[k].late.length, 8);
  for (const k of ['table', 'checks']) assert.ok(existsSync('static/img/server-ui/menu-icons-' + k + '.jpg'));
});
