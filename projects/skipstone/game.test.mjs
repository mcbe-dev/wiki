import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {actions,buttonSlot,fields,fieldSlot,pops,screenTitle,slotCount} from "./scripts/layout.js";
import * as rules from "./scripts/rules.js";
import {drained,files} from "./ui.mjs";

const levels=level=>Object.fromEntries(Object.entries(rules.upgrades).map(([id,{max}])=>[id,Math.min(max,level)]));
function fly(level,{power=1,skilled=false}={}) {
  const flight=rules.launch(levels(level),0,power);
  while(!flight.done) {
    if(skilled && rules.contact(flight)<=3) rules.press(flight);
    rules.step(flight);
    assert.ok(flight.tick<2400,"the flight ends");
  }
  return flight;
}

test("both needles stay in range and reach their ends",()=>{
  const powers=Array.from({length:120},(_,tick)=>rules.powerAt(tick)),aims=Array.from({length:120},(_,tick)=>rules.aimAt(tick));
  assert.ok(powers.every(value=>value>=0 && value<=1) && aims.every(value=>value>=-1 && value<=1));
  assert.ok(Math.max(...powers)>.95 && Math.min(...powers)<.05);
  assert.ok(Math.max(...aims)>.95 && Math.min(...aims)<-.95);
});
test("power, upgrades and timing each carry the stone farther",()=>{
  assert.ok(fly(0,{power:.4}).z<fly(0).z);
  for(const [low,high] of [[0,3],[3,7],[7,12]]) assert.ok(fly(low).z<fly(high).z);
  for(const level of [0,6,12]) assert.ok(fly(level).z*1.3<fly(level,{skilled:true}).z);
});
test("the last stone is out of reach at first and within reach at the end",()=>{
  const boss=rules.skins.at(-1).need;
  assert.ok(fly(0,{skilled:true}).z<rules.skins[1].need);
  assert.ok(fly(12,{skilled:true}).z>boss);
});
// Measured in the game: the container closes when its box moves about 6 blocks in one tick.
test("no flight is fast enough to close its own screen",()=>{
  for(let level=0;level<=12;level++) assert.ok(rules.launch(levels(level),0,1).speed<4);
});
test("a press counts once and only shortly before the water",()=>{
  const flight=rules.launch(levels(0),0,1);
  assert.equal(rules.press(flight),"early");
  assert.equal(rules.press(flight),null);
  while(rules.contact(flight)>3) rules.step(flight);
  assert.equal(rules.press(flight),"perfect");
});
test("coins, records and unlocks add up",()=>{
  const save=rules.fresh(),flight={z:312.7,skips:10,rings:3,bestCombo:4};
  const won=rules.payout(flight,save);
  assert.deepEqual(won.parts,{distance:62,skips:20,rings:12,combo:12});
  assert.equal(won.coins,Math.round(106*1.25));
  assert.deepEqual(won.unlocked,["golf"]);
  assert.equal(save.best,312);
  assert.equal(rules.payout({...flight,z:100},save).record,false);
});
test("buying needs the coins and stops at the top level",()=>{
  const save=rules.fresh();
  assert.equal(rules.buy(save,"power"),false);
  save.coins=1e6;
  for(let i=0;i<rules.upgrades.power.max;i++) assert.ok(rules.buy(save,"power"));
  assert.equal(rules.buy(save,"power"),false);
  assert.equal(save.levels.power,rules.upgrades.power.max);
});
test("a damaged save falls back to safe values",()=>{
  for(const text of [undefined,"","null","[]","{"]) assert.deepEqual(rules.read(text),rules.fresh());
  const save=rules.read(JSON.stringify({coins:-5,best:"far",skin:"boss",levels:{power:99,spin:2.7}}));
  assert.deepEqual([save.coins,save.best,save.skin,save.levels.power,save.levels.spin],[0,0,"pebble",rules.upgrades.power.max,2]);
});
test("every button and text has its own slot",()=>{
  const slots=[...actions.map(buttonSlot),...fields.map(fieldSlot)];
  assert.deepEqual(slots,Array.from({length:slotCount},(_,i)=>i));
});
test("the screen only changes containers with its own title",()=>{
  const text=JSON.stringify(files.skipstone);
  assert.ok(text.includes("(not ($title = '"+screenTitle+"'))"));
  assert.ok(text.includes("($title = '"+screenTitle+"')"));
});
test("the drain takes the closing inputs and leaves the buttons alone",()=>{
  for(const id of ["menu_cancel","menu_exit","menu_inventory_cancel"]) assert.ok(drained.includes(id));
  for(const id of ["menu_select","menu_ok"]) assert.ok(!drained.includes(id));
  assert.ok(files.skipstone.drain.button_mappings.every(({from_button_id,to_button_id})=>from_button_id!==to_button_id));
});
test("both languages have the same keys, and the UI uses no other",()=>{
  const read=locale=>fs.readFileSync(new URL("./texts/"+locale+".lang",import.meta.url),"utf8").split(/\r?\n/).filter(line=>line.includes("=")).map(line=>line.slice(0,line.indexOf("=")));
  const keys=read("ko_KR");
  assert.deepEqual(read("en_US").sort(),[...keys].sort());
  for(const [,key] of JSON.stringify(files.skipstone).matchAll(/"text":"(skipstone\.[^"]+)"/g)) assert.ok(keys.includes(key),key);
  for(const id of pops) assert.ok(keys.includes("skipstone."+id.replace("_",".")),id);
});
