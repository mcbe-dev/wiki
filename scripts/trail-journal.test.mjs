import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

test('journal counts independently, caps progress and handles form cancellation and reset',async()=>{
  const listeners={};
  function event(key){return {subscribe:fn=>{listeners[key]=fn;}};}
  const world={afterEvents:{itemUse:event('use'),playerBreakBlock:event('break')}};
  const system={afterEvents:{scriptEventReceive:event('command')}};
  let response;
  class ActionFormData {
    title(){return this;}
    button(){return this;}
    body(){return this;}
    show(){return Promise.resolve(response);}
  }
  const script=fs.readFileSync('addons/trail-journal/bp/scripts/main.js','utf8');
  vm.runInNewContext(script.replace(/^import .*;$/gm,''),{world,system,ActionFormData});
  const itemStack={typeId:'bwiki:trail_journal'};
  function player(id){
    const p={id,isValid:true,typeId:'minecraft:player',getDynamicProperty:()=>p.count,
      setDynamicProperty:(_,v)=>{p.count=v;},onScreenDisplay:{setTitle:v=>{p.text=v;}}};
    return p;
  }
  const a=player('a'),b=player('b');
  const click=async(source,r)=>{response=r;listeners.use({source,itemStack});await new Promise(setImmediate);};
  await click(a,{canceled:true});
  listeners.break({player:a});
  assert.equal(a.count,undefined);
  await click(a,{selection:0});
  listeners.command({id:itemStack.typeId,sourceEntity:b,message:'start'});
  for(let i=0;i<5;i++)listeners.break({player:a});
  assert.equal(a.text,'trail_journal:Trail complete!');
  assert.equal(a.count,3);
  assert.equal(b.count,0);
  listeners.break({player:b});
  await click(a,{selection:1});
  assert.equal(a.count,undefined);
  assert.equal(b.count,1);
  assert.ok(b.text.endsWith('1 / 3'));
});
