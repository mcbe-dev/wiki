import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build, rows, samples, tests } from '../trials/addon-runtime/hand-lens/build.mjs';
import { queries } from '../trials/addon-runtime/hand-lens/card.mjs';
import { interactions } from '../trials/addon-runtime/hand-lens/gate.mjs';

const result = JSON.parse(readFileSync('trials/addon-runtime/results/hand-lens.json'));
const example = name => readFileSync('src/examples/HandLens' + name + '.mdx', 'utf8').split('```')[1].replace(/^\w+\s*/, '');
const root = t => {
  const dir = mkdtempSync(join(tmpdir(), 'hand-lens-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};
function pack(t, stage) {
  const dir = join(root(t), stage);
  build(stage, dir);
  assert.throws(() => build(stage, dir), /EEXIST/);
  const demo = stage === 'demo', gate = stage === 'gate';
  const archive = join(dir, gate ? 'hand-lens-lamp.mcaddon' : 'hand-lens.mcaddon');
  assert.equal(existsSync(archive), demo || gate);
  const full = path => join(dir, path.replace(/^BP\//, 'behavior_packs/lens/').replace(/^RP\//, 'resource_packs/lens/'));
  if (demo || gate) {
    const entries = unzipSync(readFileSync(archive));
    assert.equal(Object.keys(entries).length, gate ? 14 : 34);
    for (const [name, bytes] of Object.entries(entries)) assert.deepEqual(Buffer.from(bytes), readFileSync(full(name)));
  }
  return path => JSON.parse(readFileSync(full(path)));
}

test('Client ID and tag queries share the demo geometry but invalid queries are isolated', t => {
  const demo = pack(t, 'demo'), invalid = pack(t, 'invalid');
  const bp = demo('BP/manifest.json');
  assert.equal(bp.header.uuid, result.entities.demobp);
  assert.equal(bp.dependencies[0].uuid, result.entities.demorp);
  assert.deepEqual(bp.dependencies[1], { module_name: '@minecraft/server', version: '2.12.0' });
  const rc = demo('RP/render_controllers/card.json').render_controllers['controller.render.lens.card'];
  assert.equal(rc.part_visibility.length, 9);
  assert.deepEqual(rc.part_visibility.slice(0, 3), JSON.parse(example('Queries')).part_visibility);
  assert.deepEqual(rc.part_visibility.map(entry => Object.values(entry)[0]), queries);
  const client = run => run('RP/entity/card.entity.json')['minecraft:client_entity'].description;
  assert.equal(client(demo).scripts, undefined);
  const failures = client(invalid).scripts.initialize.map(s => s.match(/q\.(\w+)/)[1]);
  assert.deepEqual(failures.map(name => 'query.' + name), result.invalidQueries);
  assert.deepEqual(invalid('BP/entities/card.json'), demo('BP/entities/card.json'));
  assert.deepEqual(samples.mark['minecraft:tags'], samples.field['minecraft:tags']);
  assert.equal(samples.mark['minecraft:durability'], undefined);
  assert.equal(samples.tool['minecraft:tags'], undefined);
});

test('Each first-use card checks itself and the older variant only changes its entity format', t => {
  const demo = pack(t, 'demo')('BP/entities/card.json');
  const older = pack(t, 'older')('BP/entities/card.json');
  assert.equal(demo.format_version, '1.21.130');
  assert.deepEqual(older, { ...demo, format_version: '1.21.120' });
  const event = demo['minecraft:entity'].events['lens:check'].sequence;
  assert.deepEqual(event.slice(0, -1).map(step => step.filters), Object.values(tests).map(value =>
    ({ test: 'has_item_with_component', subject: 'self', value })));
  assert.deepEqual(Object.keys(tests), result.keys);
});

test('All nine observed lights on eleven rows match independent equipment and script checks', () => {
  const stacks = new Map(result.playerStacks.map(stack => [stack[0], stack]));
  assert.equal(result.rows.length, 11);
  for (const [index, [label, main, off, seen, matches]] of result.rows.entries()) {
    const [name, hand = null, other = null] = rows[index + 2];
    assert.deepEqual([name, hand, other], [label, main, off]);
    assert.ok(result.playerRead.some(([a, b]) => a === main && b === off));
    const active = stacks.get(main), spare = stacks.get(off);
    const lights = [active?.[1], main === 'lens:field', spare?.[1],
      ...['dur', 'dmg', 'mod'].map(k => matches.includes(k)),
      ...['dur', 'dmg', 'mod'].map(k => active?.[3][k] === tests[k])];
    assert.equal(lights.map(on => on ? 1 : 0).join(''), seen, label);
  }
  for (const [, , has, get, list] of stacks.values()) {
    assert.deepEqual(Object.keys(get), has);
    for (const id of Object.values(get)) assert.ok(list.includes(id));
  }
  assert.equal(stacks.get('lens:field')[6], 3);
  assert.equal(stacks.get('minecraft:iron_sword')[5], 250);
  assert.equal(stacks.get('lens:blade')[3].dmg, undefined);
  assert.equal(stacks.get('minecraft:apple')[3].food, tests.food);
  const board = readFileSync('static/img/content/hand-lens/board.png');
  assert.deepEqual([board.readUInt32BE(16), board.readUInt32BE(20)], result.boardCropXYWH.slice(2));
});

test('The lamp uses the other actor on both branches and has no script dependency', t => {
  const read = pack(t, 'gate'), bp = read('BP/manifest.json');
  assert.deepEqual(bp.modules.map(m => m.type), ['data']);
  assert.equal(bp.header.uuid, result.entities.gatebp);
  assert.equal(bp.dependencies.length, 1);
  assert.equal(bp.dependencies[0].uuid, result.entities.gaterp);
  const actor = read('BP/entities/lamp.json')['minecraft:entity'];
  assert.deepEqual(actor.components['minecraft:interact'].interactions, interactions);
  assert.deepEqual(interactions[0], JSON.parse(example('Filter')));
  for (const [i, { on_interact: action }] of interactions.entries()) {
    assert.equal(action.target, 'self');
    assert.equal(action.filters.subject, 'other');
    assert.equal(action.filters.operator, i === 0 ? 'equals' : '!=');
    assert.equal(actor.events[action.event].set_property['latch:result'], i + 1);
  }
  assert.equal(read('BP/items/mark.json')['minecraft:item'].components['minecraft:damage'], undefined);
  assert.equal(read('BP/items/blade.json')['minecraft:item'].components['minecraft:damage'], 7);
  for (const [main, , displayed, file] of result.gate) {
    assert.equal(displayed, main === 'latch:blade' ? 'green check' : 'red X');
    const folder = file.endsWith('.png') ? 'static/img/content/hand-lens' : 'trials/addon-runtime/results/screens/hand-lens';
    assert.ok(readFileSync(join(folder, file)).length > 1000);
  }
});
