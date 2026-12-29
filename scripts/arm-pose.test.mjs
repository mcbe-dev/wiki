import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { runInNewContext } from 'node:vm';
import { durations, generate } from '../trials/addon-runtime/arm-pose.mjs';

const root = new URL('../', import.meta.url);
const data = JSON.parse(readFileSync(new URL('trials/addon-runtime/results/arm-pose.json', root)));
const captures = new URL('static/img/design/addon-runtime/arm-pose/', root);
const sample = readFileSync(new URL('src/examples/ArmPose.mdx', root), 'utf8').replaceAll('\r', '');
const [item, sub, anim] = [...sample.matchAll(/```(?:json|js) title="[^"]+"\n([\s\S]+?)\n```/g)].map(m => m[1]);

test('arm pose controls change only the intended item, expression and clip settings', t => {
  const parent = realpathSync(tmpdir());
  const dir = mkdtempSync(join(parent, 'aw-pose-'));
  t.after(() => {
    const path = realpathSync(dir);
    assert.equal(dirname(path), parent);
    assert.match(basename(path), /^aw-pose-[a-z0-9]+$/i);
    rmSync(path, { recursive: true, force: true });
  });
  const out = join(dir, 'test');
  generate(out);
  assert.throws(() => generate(out), { code: 'EEXIST' });
  const read = file => JSON.parse(readFileSync(join(out, file)));
  const bp = 'behavior_packs/probe/', rp = 'resource_packs/probe/';
  const b = read(bp + 'manifest.json'), r = read(rp + 'manifest.json');
  assert.equal(b.dependencies[0].uuid, r.header.uuid);
  assert.equal(b.dependencies[1].version, data.server);
  for (const [kind, pack] of [['behavior', b], ['resource', r]]) {
    assert.deepEqual(read('world_' + kind + '_packs.json'), [{ pack_id: pack.header.uuid, version: pack.header.version }]);
  }
  for (const folder of [bp + 'entities', rp + 'entity', rp + 'animation_controllers']) {
    assert.ok(!existsSync(join(out, folder)));
  }
  const paths = readdirSync(join(out, rp + 'animations'));
  assert.deepEqual(paths, ['aw_pose.animation.json']);
  const clips = read(rp + 'animations/' + paths[0]).animations;
  assert.ok(Object.keys(clips).every(id => id.startsWith('animation.aw_pose.')));
  assert.deepEqual(clips['animation.aw_pose.lock'], { ...clips['animation.aw_pose.add'], override_previous_animation: true });
  assert.match(JSON.stringify(clips['animation.aw_pose.sweep']), /v\.attack_time/);
  for (const [mode, value] of Object.entries(durations)) {
    const def = read(bp + 'items/' + mode + '.json');
    const attached = read(rp + 'attachables/' + mode + '.json')['minecraft:attachable'].description;
    assert.equal(def.format_version, data.itemFormat);
    assert.equal(def['minecraft:item'].description.identifier, attached.identifier);
    assert.equal(def['minecraft:item'].components['minecraft:swing_duration'].value, value);
    assert.equal(attached.scripts.pre_animation[0].includes('c.owning_entity'), mode !== 'local');
    assert.equal('parent_setup' in attached.scripts, mode === 'parent');
    assert.equal(attached.scripts.pre_animation[1].includes('math.max'), value <= 0.3);
  }
  assert.deepEqual(JSON.parse(item), read(bp + 'items/flick.json'));
  assert.deepEqual(JSON.parse(anim).animations['animation.aw_pose.flick'], clips['animation.aw_pose.flick']);
});

test('the shared one-shot example ignores other items, empty hands and mining', () => {
  let onSwing;
  const world = { afterEvents: { playerSwingStart: { subscribe(fn) { onSwing = fn; } } } };
  runInNewContext(sub.slice(sub.indexOf('\n')), { world, EntitySwingSource: { Attack: 'Attack' } });
  const played = [];
  const player = { playAnimation: (name, options) => played.push([name, options.controller]) };
  for (const [swingSource, typeId] of [['Attack', 'aw:post_lock'], ['Attack'], ['Mine', 'aw:post_flick'], ['Attack', 'aw:post_flick']]) {
    onSwing({ player, swingSource, heldItemStack: typeId && { typeId } });
  }
  assert.deepEqual(played, [['animation.aw_pose.flick', 'aw_pose_flick']]);
});

const stages = [];
for (const [tick, kind, ...args] of data.events) {
  if (kind === 'stage') {
    const [item, view, target] = args;
    stages.push({ tick, item, view, target, events: [] });
  } else if (kind !== 'ready' && kind !== 'end') stages.at(-1).events.push([tick, kind, ...args]);
}
test('swing, hit and damage in the local log stay separate from clip playback', () => {
  const cows = stages.filter(s => s.target === 'cow');
  assert.deepEqual(cows.map(s => s.item), ['zero', 'short', 'normal', 'flick', 'lock']);
  const ticks = (s, event) => s.events.filter(e => e[1] === event).map(e => e[0]);
  for (const s of cows) {
    assert.deepEqual(s.events.filter(e => e[1] === 'hurt').map(e => e.slice(2)), [['minecraft:cow', 4]]);
    assert.deepEqual(ticks(s, 'hit'), ticks(s, 'hurt'));
    assert.equal(ticks(s, 'swing').length, 1);
  }
  assert.deepEqual(cows.map(s => ticks(s, 'hit')[0] - ticks(s, 'swing')[0]), [0, 1, 0, 1, 1]);
  const burst = stages.filter(s => [30467, 30562, 30679, 30829].includes(s.tick));
  assert.deepEqual(burst.map(s => [s.item, ticks(s, 'swing').length]), [['short', 8], ['normal', 8], ['hand', 2], ['flick', 8]]);
  for (const s of stages.filter(s => s.item === 'flick')) assert.deepEqual(ticks(s, 'swing'), ticks(s, 'play'));
  for (const s of stages.filter(s => ['lock', 'add', 'sweep'].includes(s.item))) {
    assert.deepEqual(ticks(s, 'play'), [s.tick + 12]);
    assert.ok(ticks(s, 'swing')[0] > s.tick + 12);
    if (s.target === 'fatigue') assert.deepEqual(s.events.filter(e => e[1] === 'swing').map(e => e[2]), ['aw:post_lock', 'aw:post_hand']);
  }
});

test('pre-lit control remains excluded and the short swing responds to fatigue', () => {
  const pixels = data.phaseOrangePixels;
  assert.equal(data.held.stageTick, stages.find(s => s.item === 'zero' && s.view === 'tp').tick);
  assert.ok(pixels['zero-tp-air'][0] > 1000);
  assert.deepEqual(pixels['repeat-zero-tp'], [0, 0]);
  assert.deepEqual(pixels['zero-fp-air'], [0, 0]);
  for (const view of ['fp', 'tp']) {
    assert.deepEqual(pixels['short-' + view + '-air'], [0, 0]);
    for (const pair of ['two-@-air', 'normal-@-air', 'short-@-fatigue', 'zero-@-fatigue']) {
      const [initial, final] = pixels[pair.replace('@', view)];
      assert.ok(final > initial + 1000);
    }
  }
  assert.equal(data.cleanRunErrorsBeforeLocal, 0);
  assert.ok(data.localErrors.attack_time > 0);
});

test('published crops match the recorded dimensions and third-person collar offsets', () => {
  assert.deepEqual(readdirSync(captures).sort(), data.frames.map(([name]) => name + '.png').sort());
  const points = {};
  for (const [name, count, xy] of data.frames) {
    const image = readFileSync(new URL(name + '.png', captures));
    assert.equal(image.readUInt32BE(0), 0x89504e47);
    assert.deepEqual([image.readUInt32BE(16), image.readUInt32BE(20)], data.crops[name.split('-')[1]].slice(-2));
    const [pair, time] = [name.slice(0, name.lastIndexOf('-')), name.endsWith('-hit') ? 1 : 0];
    if (data.phaseOrangePixels[pair]) assert.equal(count, data.phaseOrangePixels[pair][time]);
    points[name] = xy;
  }
  const shift = name => {
    const [x, y] = points[name + '-tp-air-idle'];
    const [a, b] = points[name + '-tp-air-hit'];
    return Math.round(Math.hypot(a - x, b - y));
  };
  assert.deepEqual(['add', 'lock', 'sweep', 'flick'].map(shift), [119, 9, 98, 131]);
});
