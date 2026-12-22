import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read = path => JSON.parse(readFileSync(new URL('../addons/clockwork-bird/' + path, import.meta.url)));
const bp = read('bp/entities/bird.json')['minecraft:entity'];
const client = read('rp/entity/bird.json')['minecraft:client_entity'].description;
const clips = read('rp/animations/bird.animation.json').animations;
const rig = read('rp/models/entity/bird.geo.json')['minecraft:geometry'][0];
const flight = clips[client.animations.flight];

test('clockwork bird modes drive the synced gear and leave blinking independent', () => {
  assert.equal(bp.description.identifier, client.identifier);
  assert.equal(rig.description.identifier, client.geometry.default);
  const key = 'bwiki:gear';
  assert.equal(bp.description.properties[key].client_sync, true);
  for (const [i,mode] of ['park','cruise','rush'].entries()) {
    assert.equal(bp.events['bwiki:'+mode].set_property[key], i);
  }
  assert.deepEqual(client.scripts.animate, ['flight','blink']);
  assert.ok(flight.anim_time_update.includes(key));
  assert.ok(flight.blend_weight.includes(key));
  const blink = clips[client.animations.blink];
  assert.equal(blink.anim_time_update, undefined);
  assert.deepEqual(Object.keys(blink.bones), ['eyes']);
  assert.ok(!flight.bones.eyes);
});

test('clockwork bird tracks bind to the rig and close each loop', () => {
  const parents = new Map(rig.bones.map(b => [b.name,b.parent]));
  for (const clip of Object.values(clips)) {
    assert.equal(clip.loop, true);
    for (const [bone,channels] of Object.entries(clip.bones)) {
      assert.ok(parents.has(bone), bone);
      for (const keys of Object.values(channels)) {
        const times = Object.keys(keys).sort((a,b) => a-b);
        assert.equal(Number(times[0]), 0);
        assert.equal(Number(times.at(-1)), clip.animation_length);
        assert.deepEqual(keys[times[0]], keys[times.at(-1)]);
      }
    }
  }
  for (const side of ['left','right']) {
    assert.equal(parents.get(side+'_tip'),side);
    assert.equal(parents.get(side),'body');
  }
  for (const suffix of ['', '_tip']) {
    const left = flight.bones['left'+suffix].rotation;
    const right = flight.bones['right'+suffix].rotation;
    assert.deepEqual(Object.keys(left),Object.keys(right));
    for (const t of Object.keys(left)) assert.equal(left[t][2]+right[t][2],0);
  }
});
