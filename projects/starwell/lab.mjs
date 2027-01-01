import fs from "node:fs";
import assert from "node:assert/strict";
import {fileURLToPath} from "node:url";
import {zipSync,unzipSync} from "fflate";
import pngjs from "pngjs";
import {createCanvas} from "@napi-rs/canvas";
import {level} from "./world.mjs";
import {optimizePng} from "./optimize.mjs";

process.chdir(fileURLToPath(new URL(".",import.meta.url)));
const source=unzipSync(fs.readFileSync("build/Starwell.mcaddon"));
const output="build/touch-lab/";
fs.mkdirSync(output,{recursive:true});
const json=value=>Buffer.from(JSON.stringify(value));
const markers={
  "action.interact.opencontainer":"A1","hudScreen.tooltip.open":"H1",
  "action.interact.use":"A2","hudScreen.tooltip.use":"H2",
  "item.bundle.empty":"B1","item.bundle.full":"B2","hudScreen.tooltip.empty":"H3",
  "hudScreen.tooltip.dropItem":"H4","action.interact.drop_item":"A3",
  "action.interact.ride.boat":"R1","action.interact.ride.boat.touch":"R2",
  "action.interact.mount":"R3","action.interact.mount.touch":"R4",
  "action.interact.exit.boat":"X1","hudScreen.tooltip.dismount":"X2"
};
fs.writeFileSync(output+"keys.json",json(markers));
function pixel(name,w,h,color) {
  const canvas=createCanvas(w,h);
  if(color) {
    const ctx=canvas.getContext("2d");
    ctx.fillStyle=color;
    ctx.fillRect(0,0,w,h);
    ctx.fillStyle="#ffffff";
    ctx.fillRect(0,0,3,h);
    ctx.fillRect(w-3,0,3,h);
  }
  const file=output+name+".png";
  fs.writeFileSync(file,canvas.toBuffer("image/png"));
  return file;
}
const art={plain:pixel("plain",70,22,null),large:pixel("large",70,22,"#00dbdb"),
  down:pixel("down",70,22,"#ff9a20"),small:pixel("small",22,22,"#c024da"),
  smallDown:pixel("small-down",22,22,"#7cff46")};
optimizePng(Object.values(art));
const hud={namespace:"hud",root_panel:{modifications:[{array_name:"controls",operation:"insert_back",value:[
  {lab_flag:{type:"label",anchor_from:"top_left",anchor_to:"top_left",offset:[9,22],layer:99,
    size:[95,14],color:[1,1,.25],shadow:true,localize:false,text:"I   INTERACT",
    bindings:[{binding_name:"#interact_visible",binding_name_override:"#visible",binding_condition:"always"}]}}
]}]}};
const ids=i=>"0218de29-4cf7-45a9-9141-05263a6324"+i;
for(const clear of [false,true]) {
  const id=n=>ids((clear?20:10)+n);
  const name="Touch Lab "+(clear?"B":"A");
  const bp=JSON.parse(Buffer.from(source["bp/manifest.json"]).toString());
  const rp=JSON.parse(Buffer.from(source["rp/manifest.json"]).toString());
  for(const [i,m] of [bp,rp].entries()) {
    Object.assign(m.header,{uuid:id(i),name,description:"STARWELL mobile input experiment"});
    m.modules.forEach((module,k)=>module.uuid=id(2+i*2+k));
  }
  bp.dependencies[0].uuid=rp.header.uuid;
  const behavior={"manifest.json":json(bp),"scripts/main.js":fs.readFileSync("lab.js"),
    "scripts/controls.js":fs.readFileSync("scripts/controls.js"),"entities/console.json":source["bp/entities/console.json"]};
  const resources={"manifest.json":json(rp),"ui/hud_screen.json":json(hud),
    "texts/languages.json":json(["en_US","ko_KR"]),
    "textures/gui/controls/large_button.png":fs.readFileSync(clear?art.plain:art.large),
    "textures/gui/controls/large_button_pressed.png":fs.readFileSync(clear?art.plain:art.down),
    "textures/ui/interact.png":fs.readFileSync(art.small),
    "textures/ui/interact_pressed.png":fs.readFileSync(art.smallDown)};
  for(const file of ["entity/console.entity.json","models/entity/console.geo.json"]) resources[file]=source["rp/"+file];
  const lang=Object.entries(markers).map(([k,v])=>k+"="+v).join("\n")+"\n";
  for(const locale of ["en_US","ko_KR"]) resources["texts/"+locale+".lang"]=Buffer.from(lang);
  const files={"level.dat":level(name),"levelname.txt":Buffer.from(name),"db/":new Uint8Array()};
  for(const [manifest,tree,folder] of [[bp,behavior,"behavior_packs"],[rp,resources,"resource_packs"]]) {
    files["world_"+folder+".json"]=json([{pack_id:manifest.header.uuid,version:manifest.header.version}]);
    for(const [key,value] of Object.entries(tree)) {
      assert.ok(value?.length,key);
      if(key.endsWith(".json")) JSON.parse(Buffer.from(value).toString());
      files[folder+"/TouchLab/"+key]=value;
    }
  }
  const zip=zipSync(files,{level:9});
  const check=unzipSync(zip);
  for(const [key,bytes] of Object.entries(files)) assert.ok(Buffer.from(bytes).equals(check[key]));
  for(const state of ["","_pressed"]) {
    const pixels=pngjs.PNG.sync.read(Buffer.from(check["resource_packs/TouchLab/textures/gui/controls/large_button"+state+".png"]));
    assert.equal(pixels.width,70);
    assert.equal(pixels.height,22);
    for(let i=3;i<pixels.data.length;i+=4) assert.equal(pixels.data[i],clear?0:255);
  }
  fs.writeFileSync("build/TouchLab-"+(clear?"B":"A")+".mcworld",zip);
  console.log(name,zip.length,"bytes");
}
assert.ok(!Object.keys(source).some(k=>k.includes("lab.js")));
