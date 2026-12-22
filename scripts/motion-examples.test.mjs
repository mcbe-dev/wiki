import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

function pack(tag) {
  const url = path => new URL('../addons/motion-' + tag + '/' + path, import.meta.url);
  const read = path => readFileSync(url(path), 'utf8');
  const json = path => JSON.parse(read(path));
  return {url,read,json};
}

for (const tag of ['kart','monster','pet','press','blade','spell']) {
  test('motion example links resolve locally: ' + tag, () => {
    const {url,json} = pack(tag);
    const actor = json('bp/entities/'+tag+'.json')['minecraft:entity'];
    const clips = json('rp/animations/'+tag+'.json').animations;
    function check(client, model, controller) {
      const geo = json('rp/models/entity/'+model+'.geo.json')['minecraft:geometry'][0];
      assert.equal(client.geometry.default,geo.description.identifier);
      assert.ok(existsSync(url('rp/'+client.textures.default+'.png')));
      const bones = new Set(geo.bones.map(b=>b.name));
      const locators = new Set(geo.bones.flatMap(b=>Object.keys(b.locators??{})));
      for (const b of geo.bones) if (b.parent) assert.ok(bones.has(b.parent));
      const queue = new Set(client.scripts.animate);
      for (const key of queue) {
        const id = client.animations[key];
        assert.ok(id,key);
        if (id.startsWith('controller.')) {
          const ctrl = json('rp/animation_controllers/'+controller+'.json').animation_controllers[id];
          assert.ok(ctrl.states[ctrl.initial_state]);
          for (const s of Object.values(ctrl.states)) {
            for (const a of s.animations??[]) queue.add(a);
            for (const t of s.transitions) assert.ok(ctrl.states[Object.keys(t)[0]]);
          }
          continue;
        }
        const clip = clips[id];
        for (const name of Object.keys(clip.bones??{})) assert.ok(bones.has(name),name);
        for (const [time,e] of Object.entries(clip.particle_effects??{})) {
          assert.ok(+time <= clip.animation_length && locators.has(e.locator));
          const fx = json('rp/particles/'+e.effect+'.json').particle_effect;
          assert.equal(fx.description.identifier,client.particle_effects[e.effect]);
        }
      }
    }
    const client = json('rp/entity/'+tag+'.json')['minecraft:client_entity'].description;
    assert.equal(client.identifier,actor.description.identifier);
    check(client,tag,tag);
    if (tag==='blade') {
      const held = json('rp/attachables/saber.json')['minecraft:attachable'].description;
      assert.equal(held.identifier,json('bp/items/saber.json')['minecraft:item'].description.identifier);
      check(held,'saber','hand');
    }
    for (const e of Object.values(actor.events)) {
      for (const k of Object.keys(e.set_property)) assert.equal(actor.description.properties[k].client_sync,true);
    }
  });
}

test('kart projects travel, rejects teleports and clears the rider state', () => {
  const {read} = pack('kart');
  const props = {};
  let tick, rider = true, pressed = true;
  const kart = {
    id:'1',typeId:'bwiki:kart',location:{x:0,z:0},isValid:true,
    getRotation:()=>({y:0}),setRotation(r){this.yaw=r.y;},
    getVelocity:()=>({x:0,z:0}),applyImpulse(p){this.impulse=p;},
    getProperty:k=>props[k]??0,setProperty:(k,v)=>{props[k]=v;},
    triggerEvent(e){this.event=e;}
  };
  const player = {
    getComponent:()=>({entityRidingOn:kart}),
    inputInfo:{getMovementVector:()=>({x:1,y:1}),getButtonState:()=>pressed}
  };
  runInNewContext(read('bp/scripts/main.js').replace(/^import .*;$/m,''),{
    world:{getAllPlayers:()=>rider?[player]:[]},system:{runInterval:f=>{tick=f;}},
    InputButton:{Jump:'jump'},ButtonState:{Pressed:true}
  });
  tick();
  kart.location = {x:0.4,z:0.2};
  tick();
  assert.equal(props['bwiki:speed'],4);
  assert.equal(props['bwiki:slip'],1);
  assert.ok(kart.yaw<0 && kart.impulse.x<0);
  pressed=false;
  kart.location.z=0.1;
  tick();
  assert.equal(props['bwiki:speed'],-2);
  assert.equal(props['bwiki:slip'],0);
  kart.location.z=10;
  tick();
  assert.equal(props['bwiki:speed'],0);
  rider=false;
  tick();
  assert.equal(kart.event,'bwiki:park');
});
