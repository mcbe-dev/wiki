import assert from "node:assert/strict";
import {readFileSync,readdirSync} from "node:fs";
import {unzipSync} from "fflate";
import pngjs from "pngjs";
import {dictionary,locales} from "./languages.mjs";
import {consoleBox} from "./scripts/controls.js";
import {cells,palettes,sheets} from "./planet.mjs";
import {crossingMs,flightRange,lanes} from "./scripts/game.js";
import {routes,routeZone} from "./scripts/progress.js";
import {inputs,startSlot,virtualIndex} from "./scripts/layout.js";
import {lite,out,title} from "./profile.mjs";
import {expandUI} from "./ui-pack.mjs";
const get=ext=>readFileSync(new URL(out+"Starwell."+ext,import.meta.url));
const addon=unzipSync(get("mcaddon")),beta=unzipSync(get("mcworld"));
const world=unzipSync(readFileSync(new URL(out+"Starwell-stable.mcworld",import.meta.url)));
const hasBeta=w=>Buffer.from(w["level.dat"]).includes(Buffer.from([1,8,0,...Buffer.from("gametest"),1]));
assert.ok(hasBeta(beta) && !hasBeta(world));
assert.equal(Buffer.from(beta["levelname.txt"]).toString(),title);
assert.equal(Buffer.from(world["levelname.txt"]).toString(),title+" · Stable");
const parse=buf=>JSON.parse(Buffer.from(buf).toString());
const bp=parse(addon["bp/manifest.json"]),rp=parse(addon["rp/manifest.json"]);
const bridge=parse(addon["bridge/manifest.json"]);
assert.equal(bridge.dependencies[0].uuid,bp.header.uuid);
assert.equal(bridge.dependencies[1].version,"2.13.0-beta");
assert.equal(bp.dependencies[1].version,"2.12.0");
assert.deepEqual(parse(beta["world_behavior_packs.json"]),[bp,bridge].map(m=>({pack_id:m.header.uuid,version:m.header.version})));
for(const [key,bytes] of Object.entries(world))
  if(!["level.dat","levelname.txt","world_behavior_packs.json"].includes(key)) assert.deepEqual(beta[key],bytes,key);
for(const [key,bytes] of Object.entries(addon)) if(key.startsWith("bridge/"))
  assert.deepEqual(beta["behavior_packs/StarwellVirtual/"+key.slice(7)],bytes);
assert.ok(!Object.keys(world).some(k=>k.includes("StarwellVirtual")));
assert.ok(addon["rp/ui/virtual_container_screen.json"]);
assert.equal(bp.dependencies[0].uuid,rp.header.uuid);
assert.deepEqual(bp.dependencies[0].version,rp.header.version);
assert.ok(addon["bp/"+bp.modules[1].entry]);
for(const [prefix,folder,m] of [["bp","behavior_packs",bp],["rp","resource_packs",rp]]) {
  assert.deepEqual(parse(world["world_"+folder+".json"]),[{pack_id:m.header.uuid,version:m.header.version}]);
  for(const [k,bytes] of Object.entries(addon)) if(k.startsWith(prefix+"/")) {
    assert.deepEqual(world[folder+"/Starwell/"+k.slice(3)],bytes);
    if(k.endsWith(".json")) assert.equal(Buffer.from(bytes).toString(),JSON.stringify(parse(bytes)),k);
  }
}
assert.deepEqual(Object.keys(world).filter(k=>k.startsWith("db/")),["db/"]);
assert.equal(Buffer.from(world["level.dat"]).readUInt32LE(4),world["level.dat"].length-8);
for(const f of parse(addon["rp/ui/_ui_defs.json"]).ui_defs) assert.ok(addon["rp/"+f]);
const packedUI=addon["rp/ui/starwell.json"];
assert.ok(packedUI.length<600000,"UI exceeds 600 KB");
const ui=expandUI(parse(packedUI));
for(const [n,profile] of ["desktop","touch"].entries()) {
  const start=ui.launch.controls[3+n]["n"+(3+n)].controls[0].n0;
  assert.deepEqual(ui[profile+"Orbit"].from,start.offset);
  assert.deepEqual(ui[profile+"Settle"].from,start.size);
  assert.deepEqual(ui[profile+"Orbit"].to,[-94,-2]);
}
assert.deepEqual(parse(addon["bp/entities/console.json"])["minecraft:entity"].components["minecraft:collision_box"],consoleBox);
function titleLabels(node,isTouch) {
  if(!node || typeof node!=="object" || node.ignored===(isTouch?"$touch":"(not $touch)")) return [];
  assert.ok(!["button","input_panel"].includes(node.type),"Title must pass taps to the console");
  return node.type==="label"?[node.text]:Object.values(node).flatMap(child=>titleLabels(child,isTouch));
}
for(const touch of [true,false]) {
  const labels=titleLabels(ui.launch,touch);
  assert.equal(labels.includes("starwell.touchopen"),touch);
  assert.ok(!labels.includes("starwell.tap"));
  assert.equal(labels.includes("starwell.start"),!touch);
  assert.equal(labels.includes("starwell.settingshint"),!touch);
}
for(const prefix of ["bp","rp"]) assert.deepEqual(parse(addon[prefix+"/texts/languages.json"]),locales);
const labels=new Set(["pack.bp","pack.rp","pack.desc"]);
(function visit(node){
  if(!node || typeof node!=="object") return;
  if(node.type==="label" && node.localize) labels.add(node.text.slice(9));
  Object.values(node).forEach(visit);
})(ui);
const script=Buffer.from(addon["bp/scripts/main.js"]).toString();
for(const locale of locales) {
  const lang=Buffer.from(addon["rp/texts/"+locale+".lang"]).toString().trimEnd().split("\n");
  assert.equal(lang.length,labels.size);
  for(const key of labels) {
    const suffix=lite && ["pack.bp","pack.rp"].includes(key)?" · Lite":"";
    assert.ok(lang.includes("starwell."+key+"="+dictionary[locale][key]+suffix),locale+" "+key);
  }
  for(const value of Object.values(dictionary[locale])) assert.ok(script.includes(value),locale+" "+value);
}
assert.deepEqual(Object.keys(addon).filter(k=>k.endsWith(".js")).sort(),["bp/scripts/main.js","bridge/scripts/virtual.js"]);
assert.ok(!addon["rp/textures/starwell/icon.png"]);
assert.deepEqual(addon["rp/pack_icon.png"],addon["bp/pack_icon.png"]);
if(!lite) {
  const sample=unzipSync(readFileSync(new URL(out+"Starwell-cursor-test.mcworld",import.meta.url)));
  const sampleBP=parse(sample["behavior_packs/Starwell/manifest.json"]);
  const sampleRP=parse(sample["resource_packs/Starwell/manifest.json"]);
  assert.notEqual(sampleBP.header.uuid,bp.header.uuid);
  assert.notEqual(sampleRP.header.uuid,rp.header.uuid);
  assert.equal(sampleBP.dependencies[0].uuid,sampleRP.header.uuid);
  assert.equal(parse(sample["resource_packs/Starwell/ui/chest_screen.json"]).small_chest_screen.should_steal_mouse,true);
}
assert.ok(!parse(addon["rp/ui/chest_screen.json"]).small_chest_screen.should_steal_mouse);
const count=new Set();
const deposits=Array.from({length:5},()=>[]);
function walk(o) {
  if(!o || typeof o!=="object") return;
  assert.ok(!o.source_property_name?.includes(")))"),"EXP-59: "+o.source_property_name);
  if(o.type==="label"&& o.text.startsWith("starwell.")) {
    assert.ok(o.localize && dictionary.en_US[o.text.slice(9)],o.text);
  }
  if(o.texture?.startsWith("textures/starwell/")) assert.ok(addon["rp/"+o.texture+".png"],o.texture);
  const token=o.collection_index===virtualIndex.get(85) && o.bindings?.map(b=>b.source_property_name?.match(/^\(#all - '([bglp])(\d)'\)$/)).find(Boolean);
  if(token) {
    const layers=(o.controls??[]).flatMap(Object.values);
    assert.ok(!layers.some(c=>c.texture==="textures/ui/White"),"Solid backdrop behind a crystal");
    assert.ok(layers.some(c=>c.texture==="textures/starwell/"+{b:"shard",g:"ore",l:"alarm",p:"prism"}[token[1]]));
    deposits[token[2]].push(token[1]);
  }
  if(o.type==="button" && o.collection_index!==undefined) count.add(o.collection_index);
  if(o.collection_index!==undefined) assert.ok(o.collection_index<54);
  for(const child of Object.values(o)) walk(child);
}
const isVirtual=k=>k==="virtual" || k.startsWith("v_");
const stable=Object.fromEntries(Object.entries(ui).filter(([k])=>!isVirtual(k)));
const virtual=Object.fromEntries(Object.entries(ui).filter(([k])=>isVirtual(k)));
walk(stable);
const indexes=new Set();
function checkVirtual(o) {
  if(!o || typeof o!=="object") return;
  if(o.collection_index!==undefined) {
    assert.ok(o.collection_index>=0 && o.collection_index<54);
    indexes.add(o.collection_index);
  }
  if(o.collection_name) assert.equal(o.collection_name,"virtual_container_items");
  if(o.binding_collection_name) assert.equal(o.binding_collection_name,"virtual_container_items");
  for(const child of Object.values(o)) checkVirtual(child);
}
checkVirtual(virtual);
for(const [tree,prefix] of [[stable,""],[virtual,"v_"]]) {
  for(const ref of JSON.stringify(tree).matchAll(/"@starwell\.([a-zA-Z_0-9]+)"/g))
    assert.ok(ui[ref[1]],"Missing UI reference "+ref[1]);
  assert.ok(JSON.stringify(tree[prefix+"playView"]).includes("@starwell."+prefix+"gearView"));
  const factories=tree[prefix+"playView"].controls.flatMap(Object.values).map(node=>node.controls?.[0]?.v?.factory?.name);
  for(const lane of lanes) assert.ok(factories.includes("sw_impact"+lane));
  for(let i=0;i<8;i++) {
    const fly=ui["fly"+i%4];
    assert.ok(fly.from[0]*fly.to[0]<0 && fly.duration===crossingMs/1000);
    assert.ok(Math.hypot(...fly.from)*2/fly.duration<40);
    const stack=tree[prefix+"cross"+i].controls[0].n0;
    assert.deepEqual(stack.offset,[-94,-2]);
    const spacer=stack.controls[0].n0;
    assert.equal(spacer.collection_index,startSlot);
    assert.equal(spacer.bindings[1].target_property_name,"#size_binding_y_absolute");
    const mover=stack.controls[1].n1.controls[0].n0;
    assert.ok(mover.anims.includes("@starwell.fly"+i%4));
    assert.ok(JSON.stringify(mover).includes("button.container_auto_place"));
    const parts=mover.controls.flatMap(Object.values);
    assert.ok(parts.every(c=>!c.texture || c.texture==="textures/ui/White"));
    assert.deepEqual(parts.at(-1).size,mover.size);
    assert.equal(parts.at(-1).controls[0].v.collection_index,virtualIndex.get(42+i%2));
    for(const [x,y] of [fly.from,fly.to]) for(const item of parts) {
      assert.ok(Math.abs(x+item.offset[0])+item.size[0]/2<=93,"comet leaves the planet horizontally");
      assert.ok(Math.abs(y+item.offset[1])+item.size[1]/2+flightRange<=55,"comet overlaps the title or status");
    }
  }
}
for(let i=0;i<4;i++) for(let k=0;k<routes.length;k++) for(const letter of "ocu") {
  const token=letter+(k+(letter==="u" ? 3 : 2)),shown=JSON.stringify(ui["sector"+i]).includes("(#all - '"+token+"')");
  assert.equal(shown,i>=routeZone && !(letter==="u" && routes[k]==="chips"),token);
}
assert.ok(!JSON.stringify(ui).includes("textures/starwell/tail"));
assert.deepEqual(indexes,new Set(virtualIndex.values()));
for(const key of ["ui/joystick_frame","ui/joystick_knob","ui/sprint","gui/controls/flyingascend","gui/controls/flyingdescend","gui/controls/large_button","gui/controls/large_button_pressed"]) {
  const {data}=pngjs.PNG.sync.read(Buffer.from(addon["rp/textures/"+key+".png"]));
  assert.equal(data.some((v,i)=>i%4===3 && v>0),key.includes("large_button"),key);
}
for(const states of deposits) assert.deepEqual(states.sort(),["b","g","l","p"]);
const credits=Buffer.from(addon["rp/ICONS.md"]).toString();
const sources=[...credits.matchAll(/^\| (\w+) \| \[main · [^\]]+\]\(https:\/\/github\.com\/PresentKim\/ai-generated-pixelart\/blob\/[a-f0-9]{40}\/[^)]+\.png\) \|$/gm)];
const sprites=readdirSync(new URL("./assets",import.meta.url)).filter(s=>s.endsWith(".png")).sort();
assert.ok(sprites.length>0);
assert.deepEqual(sources.map(m=>m[1]+".png").sort(),sprites);
for(const name of sprites) {
  const path="textures/starwell/"+name.slice(0,-4);
  const bytes=Buffer.from(addon["rp/"+path+".png"]);
  assert.ok(JSON.stringify(ui).includes('"'+path+'"'),"Unused sprite "+name);
  const original=pngjs.PNG.sync.read(readFileSync(new URL("./assets/"+name,import.meta.url)));
  const packed=pngjs.PNG.sync.read(bytes);
  assert.equal(packed.width,original.width);
  assert.equal(packed.height,original.height);
  assert.ok(original.data.equals(packed.data),"Pixel change in "+name);
  assert.equal(bytes.readUInt32BE(16),16);
  assert.equal(bytes.readUInt32BE(20),16);
}
for(const id of inputs) assert.ok(count.has(virtualIndex.get(id)),"Missing button "+id);
assert.ok(JSON.stringify(ui.pause).includes("button.menu_quit"));
assert.ok(addon["rp/ui/pause_screen.json"]);
const spun=new Map();
(function collect(o) {
  if(!o || typeof o!=="object") return;
  if(typeof o.uv==="string") {
    const chain=o.uv.slice(10).replace(/\d+$/,""),used=spun.get(o.texture);
    spun.set(o.texture,(used??new Set()).add(chain));
    assert.deepEqual(o.uv_size,sheets[chain].size,o.texture);
  }
  Object.values(o).forEach(collect);
})(ui);
assert.equal(spun.size,palettes.length+4);
for(const [texture,chains] of spun) {
  const {width,height}=pngjs.PNG.sync.read(Buffer.from(addon["rp/"+texture+".png"]));
  assert.ok(Math.max(width,height)<=2048,texture);
  for(const name of chains) {
    const steps=cells(sheets[name]),seen=[];
    for(let key=name+0;!seen.includes(key);key=ui[key].next.slice(10)) seen.push(key);
    assert.deepEqual(seen,steps.map((_,i)=>name+i));
    for(const [i,[x,y]] of steps.entries()) {
      assert.equal(ui[name+i].duration,sheets[name].seconds/steps.length,texture);
      assert.deepEqual(ui[name+i].from,[x,y]);
      assert.deepEqual(ui[name+i].to,[x,y]);
      assert.ok(x+sheets[name].size[0]<=width && y+sheets[name].size[1]<=height,texture);
    }
  }
}
const covers=(o,x=0,y=0)=>{
  const cx=x+(o.offset?.[0]??0),cy=y+(o.offset?.[1]??0),[w,h]=o.size??[0,0];
  return (o.type==="image" && w>=640 && Math.abs(cx)<w/2 && Math.abs(cy)<h/2 ? 1 : 0)+
    (o.controls??[]).reduce((n,c)=>n+covers(Object.values(c)[0],cx,cy),0);
};
assert.deepEqual([0,1,2,3].map(k=>covers(ui["backdrop"+k])),[2,4,4,3]);
assert.equal(covers(ui.pause),1);
const limit=lite?600000:925000;
assert.ok(get("mcaddon").length<limit,"Add-on exceeds "+limit+" bytes");
assert.ok(Object.values(addon).reduce((sum,data)=>sum+data.length,0)<(lite?1200000:1550000),"Extracted size");
console.log("Pack dependencies, textures, touch title, "+inputs.length+" inputs, world and size OK");
