import fs from "node:fs";
import {fileURLToPath} from "node:url";
import {zipSync} from "fflate";
import {drawAll} from "./art.mjs";
import {dictionary,locales} from "./languages.mjs";
import {screenBox} from "./scripts/layout.js";
import {writeUI} from "./ui.mjs";
import {level} from "../starwell/world.mjs";

process.chdir(fileURLToPath(new URL(".",import.meta.url)));
export const version=[1,2,0];
const base="Pocket2048-"+version.join(".");
const uuid={bp:"00b4b9d8-ad2f-4e88-b0a9-737da06cdee1",rp:"372be40a-8641-4d63-8b85-ed2d0055ed43",starter:"22fc22e9-f4cd-4764-949d-be05531a554f",
  bridge:"7c667db3-bfa5-4e1f-b7f0-a98f3cb812c1"};
const script={module_name:"@minecraft/server",version:"2.12.0"},betaScript={module_name:"@minecraft/server",version:"2.13.0-beta"};
const write=(name,body)=>{
  fs.mkdirSync("build/"+name.slice(0,name.lastIndexOf("/")),{recursive:true});
  fs.writeFileSync("build/"+name,typeof body==="string" ? body : JSON.stringify(body,null,2)+"\n");
};
const header=id=>({name:"pocket2048.pack.name",description:"pocket2048.pack.desc",uuid:id,version,min_engine_version:[1,26,70]});

fs.rmSync("build",{recursive:true,force:true});
write("bp/manifest.json",{format_version:2,header:header(uuid.bp),modules:[
  {type:"data",uuid:"ff6fd075-3aed-4c97-a801-32b658bece5a",version},
  {type:"script",language:"javascript",uuid:"631be3f5-ffb6-493d-9fe4-73411b3e897b",entry:"scripts/main.js",version}
],dependencies:[{uuid:uuid.rp,version},script],metadata:{authors:["PresentKim"],license:"MIT",url:"https://wiki.mcbe.dev/en/projects/pocket-2048/"}});
write("rp/manifest.json",{format_version:2,header:header(uuid.rp),
  modules:[{type:"resources",uuid:"513a5881-ed3b-4c03-b72d-bca477ac154b",version}],
  metadata:{authors:["PresentKim"],license:"MIT",url:"https://wiki.mcbe.dev/en/projects/pocket-2048/"}});
write("starter/manifest.json",{format_version:2,header:{...header(uuid.starter),name:"Pocket 2048 starter item",description:"Gives one console on the first visit."},
  modules:[{type:"script",language:"javascript",uuid:"ae8fb8a6-e912-414c-b42e-f4ea4affce07",entry:"scripts/main.js",version}],
  dependencies:[{uuid:uuid.bp,version},script]});
write("starter/scripts/main.js",fs.readFileSync("starter.js","utf8"));
for(const name of fs.readdirSync("scripts")) write("bp/scripts/"+name,fs.readFileSync("scripts/"+name,"utf8"));
write("bp/scripts/dictionary.js","export default "+JSON.stringify(dictionary,null,2)+";\n");
write("bridge/manifest.json",{format_version:2,header:{...header(uuid.bridge),name:"Pocket 2048 · Virtual Container",
  description:"Opens the screen without an entity. Needs the Beta APIs experiment."},
  modules:[{type:"data",uuid:"cb71ef34-7aeb-4956-bf06-9f947553ce88",version},
    {type:"script",language:"javascript",uuid:"95532e5d-0c2c-49cd-a48a-b518ec8a44f5",entry:"scripts/main.js",version}],
  dependencies:[{uuid:uuid.bp,version},betaScript],metadata:{authors:["PresentKim"],license:"MIT",url:"https://wiki.mcbe.dev/en/projects/pocket-2048/"}});
write("bridge/scripts/main.js",fs.readFileSync("virtual.js","utf8"));
write("bridge/scripts/deck.js",fs.readFileSync("scripts/deck.js","utf8"));

const consoleItem=extra=>({format_version:"1.21.90","minecraft:item":{
  description:{identifier:"pocket2048:console",menu_category:{category:"items"}},
  components:{"minecraft:icon":"pocket2048_console","minecraft:display_name":{value:"pocket2048.item"},"minecraft:max_stack_size":64,...extra}
}});
write("bp/items/console.json",consoleItem());
write("bridge/items/console.json",consoleItem({"minecraft:interact_button":"action.interact.opencontainer"}));
write("bp/items/label.json",{format_version:"1.21.90","minecraft:item":{
  description:{identifier:"pocket2048:label",menu_category:{category:"none"}},
  components:{"minecraft:icon":"pocket2048_console","minecraft:max_stack_size":1}
}});
write("bp/recipes/console.json",{format_version:"1.20.10","minecraft:recipe_shaped":{
  description:{identifier:"pocket2048:console"},tags:["crafting_table"],
  pattern:["III","IGI","IRI"],key:{I:{item:"minecraft:iron_nugget"},G:{item:"minecraft:glass_pane"},R:{item:"minecraft:redstone"}},
  unlock:[{item:"minecraft:redstone"}],result:{item:"pocket2048:console"}
}});
write("bp/entities/screen.json",{format_version:"1.21.90","minecraft:entity":{
  description:{identifier:"pocket2048:screen",is_spawnable:false,is_summonable:true},
  components:{
    "minecraft:inventory":{container_type:"container",inventory_size:90,private:false,can_be_siphoned_from:false},
    "minecraft:collision_box":{width:screenBox,height:screenBox},
    "minecraft:physics":{has_gravity:false,has_collision:false},
    "minecraft:pushable":{is_pushable:false,is_pushable_by_piston:false},
    "minecraft:damage_sensor":{triggers:{cause:"all",deals_damage:"no"}},
    "minecraft:health":{value:1,max:1},
    "minecraft:transient":{}
  }
}});
write("rp/entity/screen.entity.json",{format_version:"1.10.0","minecraft:client_entity":{description:{
  identifier:"pocket2048:screen",materials:{default:"entity_alphatest"},textures:{default:"textures/ui/White"},
  geometry:{default:"geometry.pocket2048.screen"},render_controllers:["controller.render.default"]
}}});
write("rp/models/entity/screen.geo.json",{format_version:"1.12.0","minecraft:geometry":[{
  description:{identifier:"geometry.pocket2048.screen",texture_width:16,texture_height:16,visible_bounds_width:1,visible_bounds_height:1,visible_bounds_offset:[0,.5,0]},
  bones:[{name:"root",pivot:[0,0,0]}]
}]});
write("rp/textures/item_texture.json",{resource_pack_name:"pocket2048",texture_name:"atlas.items",
  texture_data:{pocket2048_console:{textures:"textures/pocket2048/console"}}});
for(const kind of ["bp","rp"]) {
  write(kind+"/texts/languages.json",locales);
  for(const locale of locales) write(kind+"/texts/"+locale+".lang",fs.readFileSync("texts/"+locale+".lang","utf8"));
  write(kind+"/LICENSE.txt",fs.readFileSync("../../LICENSE","utf8"));
}
drawAll();
writeUI();

const collect=(dir,prefix)=>Object.fromEntries(fs.readdirSync("build/"+dir,{recursive:true})
  .filter(name=>fs.statSync("build/"+dir+"/"+name).isFile())
  .map(name=>[prefix+name.replaceAll("\\","/"),fs.readFileSync("build/"+dir+"/"+name)]));
const pack=(name,files)=>{
  const bytes=zipSync(files,{level:9});
  fs.writeFileSync("build/"+name,bytes);
  console.log(name,bytes.length,"bytes");
};
pack(base+".mcaddon",{...collect("bp","Pocket2048_BP/"),...collect("rp","Pocket2048_RP/"),...collect("bridge","Pocket2048_Virtual_BP/")});
const list=ids=>Buffer.from(JSON.stringify(ids.map(pack_id=>({pack_id,version}))));
const world=(title,beta)=>({
  "level.dat":level(title,beta),"levelname.txt":Buffer.from(title),"db/":new Uint8Array(),
  "world_behavior_packs.json":list([...(beta ? [uuid.bridge] : []),uuid.bp,uuid.starter]),"world_resource_packs.json":list([uuid.rp]),
  ...collect("bp","behavior_packs/Pocket2048/"),...collect("starter","behavior_packs/Pocket2048Starter/"),...collect("rp","resource_packs/Pocket2048/"),
  ...(beta ? collect("bridge","behavior_packs/Pocket2048Virtual/") : {})
});
pack(base+"-beta.mcworld",world("Pocket 2048",true));
pack(base+"-stable.mcworld",world("Pocket 2048 · Stable",false));
