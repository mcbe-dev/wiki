import fs from "node:fs";
import {fileURLToPath} from "node:url";
process.chdir(fileURLToPath(new URL(".",import.meta.url)));
import {deflateSync,zipSync} from "fflate";
import {build} from "esbuild";
import {lite,out,title} from "./profile.mjs";
import {level} from "./world.mjs";
import {dictionary,locales} from "./languages.mjs";
import {consoleBox} from "./scripts/controls.js";
import {optimizePacks} from "./optimize.mjs";

const version=[2,14,4];
// The two downloads must not replace each other in the pack cache.
const bp=lite?"bc3b00cc-0963-4aa4-9df3-74c9cf7828b9":"5032a854-9091-44a9-a04c-d38c8eedc9c3";
const rp=lite?"a3d9707d-b569-4868-a855-d64a116b87bd":"1f346b0a-4413-4fb5-af3d-9c31f1ea5e8c";
const bridge=lite?"2c73c617-b4a0-45c5-b440-339f1e5c3586":"a919b741-c0d1-4fe6-bc25-d2a88872a6ea";
const write=(name,obj)=>{
  fs.mkdirSync(out+name.slice(0,name.lastIndexOf("/")),{recursive:true});
  fs.writeFileSync(out+name+".json",JSON.stringify(obj));
};
const header=(kind,uuid)=>({name:"starwell.pack."+kind.toLowerCase(),uuid,version,
  description:"starwell.pack.desc",
  min_engine_version:[1,26,70]});
write("bp/manifest",{format_version:2,header:header("BP",bp),modules:[
  {type:"data",uuid:lite?"0219ac36-66d7-47d4-b7d2-549383c0fe61":"880d272a-e8bc-45c7-bb4f-7c69eaf5b3d8",version},
  {type:"script",language:"javascript",uuid:lite?"dc570b09-286d-4deb-8be4-96a021032d64":"84e33f2a-8847-4cc1-b8a0-a3f17c54eb2f",entry:"scripts/main.js",version}
],dependencies:[{uuid:rp,version},{module_name:"@minecraft/server",version:"2.12.0"}]});
write("rp/manifest",{format_version:2,header:header("RP",rp),
  modules:[{type:"resources",uuid:lite?"86b0671f-9e73-4bb3-a916-30cdade62e67":"442db4ac-2bb0-4f20-a5db-dcbaef89208c",version}]});
write("bridge/manifest",{format_version:2,header:{...header("BP",bridge),name:title+" · Virtual Container",description:"Beta APIs · 26.70 / 26.71"},
  modules:[{type:"data",uuid:lite?"e95fd7a9-0627-4751-90cc-c107cb71d388":"2b4b9ffd-36ff-46f8-af8b-8e1a294027f5",version},
    {type:"script",language:"javascript",uuid:lite?"e1e8afa8-16c8-425c-bc76-542963970a2d":"308a844a-57cf-452c-a5dd-0f85715745e9",entry:"scripts/virtual.js",version}],
  dependencies:[{uuid:bp,version},{module_name:"@minecraft/server",version:"2.13.0-beta"}]});
await build({
  entryPoints:{"bp/scripts/main":"scripts/main.js","bridge/scripts/virtual":"virtual.js"},
  outdir:out,bundle:true,minify:true,charset:"utf8",target:"es2020",format:"esm",platform:"neutral",
  external:["@minecraft/server"],
  plugins:[{name:"dictionary",setup(ctx){
    ctx.onResolve({filter:/^\.\/dictionary\.js$/},()=>({path:"dictionary",namespace:"lang"}));
    ctx.onLoad({filter:/.*/,namespace:"lang"},()=>({loader:"json",contents:JSON.stringify(dictionary)}));
  }}]
});
const identifier="starwell:console", geometry="geometry.starwell.console";
write("bp/entities/console",{format_version:"1.21.90","minecraft:entity":{
  description:{identifier,is_spawnable:false,is_summonable:true},
  components:{
    "minecraft:inventory":{container_type:"container",inventory_size:90,private:false,can_be_siphoned_from:false},
    "minecraft:collision_box":consoleBox,
    "minecraft:physics":{has_gravity:false,has_collision:false},
    "minecraft:pushable":{is_pushable:false,is_pushable_by_piston:false},
    "minecraft:damage_sensor":{triggers:{cause:"all",deals_damage:"no"}},
    "minecraft:health":{value:1,max:1}
  }
}});
write("rp/entity/console.entity",{format_version:"1.10.0","minecraft:client_entity":{description:{
  identifier,materials:{default:"entity_alphatest"},textures:{default:"textures/ui/White"},
  geometry:{default:geometry},render_controllers:["controller.render.default"]
}}});
write("rp/models/entity/console.geo",{format_version:"1.12.0","minecraft:geometry":[{
  description:{identifier:geometry,texture_width:16,texture_height:16,visible_bounds_width:1,
    visible_bounds_height:1,visible_bounds_offset:[0,.5,0]},bones:[{name:"root",pivot:[0,0,0]}]
}]});
fs.copyFileSync("assets/LICENSE.txt",out+"rp/ICON-LICENSE.txt");
fs.copyFileSync("assets/README.md",out+"rp/ICONS.md");
// ItemStack.nameTag is translated by the BP. Only native UI labels and pack
// metadata require .lang entries. Match complete keys, including numbered ones.
const ui=fs.readFileSync(out+"rp/ui/starwell.json","utf8");
for(const kind of ["bp","rp"]) write(kind+"/texts/languages",locales);
for(const locale of locales) {
  const lines=Object.entries(dictionary[locale]).map(([key,text])=>{
    const suffix=lite && ["pack.bp","pack.rp"].includes(key)?" · Lite":"";
    return ["starwell."+key,text+suffix];
  });
  for(const kind of ["bp","rp"]) {
    const entries=lines.filter(([key])=>key.startsWith("starwell.pack.") || kind==="rp" && ui.includes(JSON.stringify(key)));
    fs.writeFileSync(out+kind+"/texts/"+locale+".lang",entries.map(row=>row.join("=")).join("\n")+"\n");
  }
}
optimizePacks();
const addon={}, world={
  "level.dat":level(title),"levelname.txt":Buffer.from(title),"db/":new Uint8Array()
};
for(const [kind,folder,pack_id] of [["bp","behavior_packs",bp],["rp","resource_packs",rp]]) {
  const base=out+kind+"/";
  fs.copyFileSync(out+"rp/textures/starwell/icon.png",base+"pack_icon.png");
  world["world_"+folder+".json"]=Buffer.from(JSON.stringify([{pack_id,version}]));
  for(const rel of fs.readdirSync(base,{recursive:true})) {
    if(!fs.statSync(base+rel).isFile()) continue;
    const key=rel.replaceAll("\\","/");
    if(key==="textures/starwell/icon.png") continue;
    addon[kind+"/"+key]=world[folder+"/Starwell/"+key]=fs.readFileSync(base+rel);
  }
}
const pack=(name,files)=>{
  const entries={};
  for(const [key,bytes] of Object.entries(files)) {
    // Some indexed sheets still compress in ZIP. Other PNGs grow if deflated.
    const store=key.endsWith(".png") && deflateSync(bytes,{level:9}).length>=bytes.length;
    entries[key]=store?[bytes,{level:0}]:bytes;
  }
  const data=zipSync(entries,{level:9});
  fs.writeFileSync(out+name,data);
  console.log(name,data.length,"bytes");
};
const stableTitle=title+" · Stable";
pack("Starwell-stable.mcworld",{...world,"level.dat":level(stableTitle),"levelname.txt":Buffer.from(stableTitle)});
const beta={...world,"level.dat":level(title,true),
  "world_behavior_packs.json":Buffer.from(JSON.stringify([bp,bridge].map(pack_id=>({pack_id,version}))))};
for(const name of ["manifest.json","scripts/virtual.js"]) {
  addon["bridge/"+name]=beta["behavior_packs/StarwellVirtual/"+name]=fs.readFileSync(out+"bridge/"+name);
}
pack("Starwell.mcworld",beta);
pack("Starwell.mcaddon",addon);
// Separate world only. Pointer capture also changes the way Windows delivers motion.
const testTitle="STARWELL  •  Cursor Test";
const sample={...world,"level.dat":level(testTitle),"levelname.txt":Buffer.from(testTitle)};
const chest="resource_packs/Starwell/ui/chest_screen.json";
const screen=JSON.parse(sample[chest]);
screen.small_chest_screen.should_steal_mouse=true;
sample[chest]=Buffer.from(JSON.stringify(screen));
const trialBP="33bf4dfa-8791-49da-813a-16423bc26019", trialRP="9d9d5785-dbe3-4202-97a2-7ed559fd22b3";
for(const folder of ["behavior_packs","resource_packs"]) {
  for(const path of ["world_"+folder+".json",folder+"/Starwell/manifest.json"]) {
    sample[path]=Buffer.from(sample[path].toString().replaceAll(bp,trialBP).replaceAll(rp,trialRP));
  }
}
if(!lite) pack("Starwell-cursor-test.mcworld",sample);
