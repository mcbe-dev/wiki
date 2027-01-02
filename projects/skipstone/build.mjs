import fs from "node:fs";
import {fileURLToPath} from "node:url";
import {zipSync} from "fflate";
import {drawAll} from "./art.mjs";
import {dotCount,dotStep,geometries} from "./models.mjs";
import {slotCount} from "./scripts/layout.js";
import {laneLimit,skins} from "./scripts/rules.js";
import {waterline} from "./scripts/sea-level.js";
import {writeUI} from "./ui.mjs";
import {level,sea} from "./world.mjs";

process.chdir(fileURLToPath(new URL(".",import.meta.url)));
export const version=[1,0,0];
const base="Skipstone-"+version.join(".");
const uuid={bp:"a0e4c5a1-5d0e-4c55-9e0c-2f2b6a1f7d31",rp:"5b0c7c0e-3a86-4d0b-8a3c-0b1df0f0a6b2",starter:"c9f2a1de-7b57-4a0e-9d2c-6f1f5f2f8c43"};
const script={module_name:"@minecraft/server",version:"2.12.0"};
const write=(name,body)=>{
  fs.mkdirSync("build/"+name.slice(0,name.lastIndexOf("/")),{recursive:true});
  fs.writeFileSync("build/"+name,typeof body==="string" ? body : JSON.stringify(body,null,2)+"\n");
};
const metadata={authors:["PresentKim"],license:"MIT",url:"https://wiki.mcbe.dev/en/showcase/skipstone/"};
const header=id=>({name:"skipstone.pack.name",description:"skipstone.pack.desc",uuid:id,version,min_engine_version:[1,26,70]});

fs.rmSync("build",{recursive:true,force:true});
write("bp/manifest.json",{format_version:2,header:header(uuid.bp),modules:[
  {type:"data",uuid:"1d3f4d4c-7e0b-4c0d-8ed5-0a1f9f6f1b54",version},
  {type:"script",language:"javascript",uuid:"2e7a9b60-94cd-4a7e-bb1c-5e0d4b8e3c65",entry:"scripts/main.js",version}
],dependencies:[{uuid:uuid.rp,version},script],metadata});
write("rp/manifest.json",{format_version:2,header:header(uuid.rp),modules:[{type:"resources",uuid:"3f8bac71-a5de-4b8f-8c2d-6f1e5c9f4d76",version}],metadata});
write("starter/manifest.json",{format_version:2,header:{...header(uuid.starter),name:"Skipstone world",description:"Starts the game in the bundled sea world."},
  modules:[{type:"script",language:"javascript",uuid:"409cbd82-b6ef-4c9a-9d3e-7a2f6daf5e87",entry:"scripts/main.js",version}],dependencies:[{uuid:uuid.bp,version},script]});
write("starter/scripts/main.js",fs.readFileSync("starter.js","utf8"));
write("starter/scripts/sea.js","export const sea="+JSON.stringify(sea)+";\n");
for(const name of fs.readdirSync("scripts")) write("bp/scripts/"+name,fs.readFileSync("scripts/"+name,"utf8"));

const locales=["en_US","ko_KR"],prefix="skipstone.";
const dictionary=Object.fromEntries(locales.map(locale=>[locale,Object.fromEntries(fs.readFileSync("texts/"+locale+".lang","utf8").split(/\r?\n/)
  .filter(line=>line.startsWith(prefix)).map(line=>[line.slice(prefix.length,line.indexOf("=")),line.slice(line.indexOf("=")+1)]))]));
write("bp/scripts/dictionary.js","export default "+JSON.stringify(dictionary,null,2)+";\n");

const range=(min,max,value=0)=>({type:"float",range:[min,max],default:value,client_sync:true}),flagOf=value=>({type:"bool",default:value,client_sync:true});
const still={
  "minecraft:physics":{has_gravity:false,has_collision:false},
  "minecraft:damage_sensor":{triggers:{cause:"all",deals_damage:"no"}},
  "minecraft:health":{value:1,max:1},
  "minecraft:breathable":{breathes_water:true,breathes_air:true},
  "minecraft:fire_immune":{}
};
// The game refuses a float property whose numbers are written without a decimal point.
const decimals=text=>text.replace(/"type": "float",[^}]*/g,part=>part.replace(/-?\d+(?![\d.])/g,"$&.0"));
const entity=(id,{properties,components={},...rest}={})=>write("bp/entities/"+id+".json",decimals(JSON.stringify({format_version:"1.26.10","minecraft:entity":{
  description:{identifier:"skipstone:"+id,is_spawnable:false,is_summonable:true,...(properties ? {properties} : {})},components:{...still,...components},...rest}},null,2)));
entity("stone",{
  properties:{"skipstone:skin":{type:"int",range:[0,skins.length-1],default:0,client_sync:true},"skipstone:shown":flagOf(false),"skipstone:held":flagOf(false),
    "skipstone:aim":range(-1,1),"skipstone:pull":range(0,1),"skipstone:sea":range(-512,512,-50)},
  components:{
    "minecraft:inventory":{container_type:"container",inventory_size:slotCount,private:false,can_be_siphoned_from:false},
    "minecraft:collision_box":{width:2,height:2},
    "minecraft:conditional_bandwidth_optimization":{default_values:{max_optimized_distance:0,max_dropped_ticks:0,use_motion_prediction_hints:false}},
    "minecraft:transient":{}
  },
  component_groups:{"skipstone:ride":{"minecraft:rideable":{seat_count:1,family_types:["player"],crouching_skip_interact:false,pull_in_entities:false,
    dismount_mode:"default",seats:{position:[0,-1.1,0]}}}},
  events:{"skipstone:fly":{add:{component_groups:["skipstone:ride"]}}}
});
entity("sling",{
  properties:{"skipstone:aim":range(-1,1),"skipstone:pull":range(0,1),"skipstone:phase":{type:"int",range:[0,3],default:0,client_sync:true}},
  components:{"minecraft:collision_box":{width:1.6,height:3.2},"minecraft:persistent":{}}
});
entity("ring",{components:{"minecraft:collision_box":{width:.1,height:.1},"minecraft:transient":{}}});
entity("flag",{components:{"minecraft:collision_box":{width:.1,height:.1},"minecraft:transient":{}}});

// Values arrive 20 times a second. The client eases toward them every frame.
const ease=(id,rate=22)=>"v."+id+" = v."+id+" + (q.property('skipstone:"+id+"') - v."+id+") * math.min(1, q.delta_time * "+rate+");";
const client=(id,{geometry={default:"geometry.skipstone."+id},animations={},animate=[],pre=[],start=[],controller="plain",material="entity_alphatest"})=>
  write("rp/entity/"+id+".entity.json",{format_version:"1.10.0","minecraft:client_entity":{description:{
    identifier:"skipstone:"+id,materials:{default:material},textures:{default:"textures/skipstone/palette"},geometry,
    animations:Object.fromEntries(Object.entries(animations).map(([k,v])=>[k,"animation.skipstone."+v])),
    scripts:{animate,...(start.length ? {initialize:start} : {}),...(pre.length ? {pre_animation:pre} : {})},
    render_controllers:["controller.render.skipstone."+controller]}}});
const skinName=id=>"Geometry."+id;
write("rp/render_controllers/skipstone.json",{format_version:"1.10.0",render_controllers:{
  "controller.render.skipstone.plain":{geometry:"Geometry.default",materials:[{"*":"Material.default"}],textures:["Texture.default"]},
  "controller.render.skipstone.bright":{geometry:"Geometry.default",materials:[{"*":"Material.default"}],textures:["Texture.default"],ignore_lighting:true},
  "controller.render.skipstone.stone":{arrays:{geometries:{"Array.skins":skins.map(({id})=>skinName(id))}},geometry:"Array.skins[q.property('skipstone:skin')]",
    materials:[{"*":"Material.default"}],textures:["Texture.default"],part_visibility:[{"*":"q.property('skipstone:shown')"},{mark:"q.property('skipstone:shown') && !q.property('skipstone:held')"}]}
}});
client("stone",{geometry:Object.fromEntries(skins.map(({id})=>[id,"geometry.skipstone."+id])),controller:"stone",
  animations:{hold:"stone.hold",fly:"stone.fly"},animate:[{hold:"q.property('skipstone:held')"},{fly:"!q.property('skipstone:held')"}],
  start:["v.aim = 0;","v.pull = 0;","v.roll = 0;"],pre:[ease("aim"),ease("pull"),"v.roll = v.roll + q.delta_time * 620;"]});
client("sling",{animations:{pose:"sling.pose"},animate:["pose"],start:["v.aim = 0;","v.pull = 0;"],
  pre:["v.aim = v.aim + (q.property('skipstone:aim') - v.aim) * math.min(1, q.delta_time * 22);",
    "v.pull = v.pull + (q.property('skipstone:pull') - v.pull) * math.min(1, q.delta_time * (q.property('skipstone:phase') == 3 ? 40 : 22));",
    "v.back = 4 + v.pull * 26;"]});
client("ring",{animations:{turn:"ring.turn"},animate:["turn"],controller:"bright"});
client("flag",{animations:{wave:"flag.wave"},animate:["wave"]});

const turn=18,phase="q.property('skipstone:phase')";
// Entity yaw 0 looks along world +Z, and the model's north is that way.
const lane=z=>"(v.aim * "+(laneLimit*16*(1-Math.exp(-z/34))).toFixed(2)+")";
write("rp/animations/skipstone.json",{format_version:"1.8.0",animations:{
  "animation.skipstone.stone.hold":{loop:true,bones:{
    root:{position:["math.sin(v.aim * "+turn+") * (4 + v.pull * 26)","46","math.cos(v.aim * "+turn+") * (4 + v.pull * 26)"],rotation:[0,"v.aim * "+turn,0]}}},
  "animation.skipstone.stone.fly":{loop:true,bones:{
    spin:{rotation:["q.property('skipstone:skin') == 2 ? math.sin(v.roll * 0.4) * 8 : 0","q.property('skipstone:skin') == 2 ? 0 : v.roll","q.property('skipstone:skin') == 2 ? v.roll * 0.5 : 0"],scale:"q.property('skipstone:skin') == 2 ? 1.35 : 1"},
    // A target on the water that closes in as the stone comes down.
    mark:{position:[0,"-(q.position(1) - q.property('skipstone:sea')) * 16",0],scale:["0.55 + math.clamp(q.position(1) - q.property('skipstone:sea'), 0, 6) * 0.42",1,"0.55 + math.clamp(q.position(1) - q.property('skipstone:sea'), 0, 6) * 0.42"]}}},
  "animation.skipstone.sling.pose":{loop:true,bones:{
    turn:{rotation:[0,"v.aim * "+turn,0]},
    pouch:{position:[0,0,"v.back - 4"]},
    band_l:{rotation:[0,"math.atan2(8, v.back)",0],scale:[1,1,"math.sqrt(64 + v.back * v.back) / 16"]},
    band_r:{rotation:[0,"-math.atan2(8, v.back)",0],scale:[1,1,"math.sqrt(64 + v.back * v.back) / 16"]},
    gauge:{scale:phase+" == 2 || "+phase+" == 3 ? 1 : 0"},
    needle:{position:[0,"v.pull * 63",0]},
    dots:{scale:phase+" == 1 || "+phase+" == 2 ? 1 : 0"},
    ...Object.fromEntries(Array.from({length:dotCount},(_,i)=>{
      const z=(i+1)*dotStep;
      return ["dot"+i,{position:[lane(z),-16+waterline*16+2,-z*16],scale:"1 + 0.25 * math.sin(q.life_time * 300 - "+i*40+")"}];
    }))}},
  "animation.skipstone.ring.turn":{loop:true,bones:{turn:{rotation:[0,0,"q.life_time * 50"],scale:"1 + 0.06 * math.sin(q.life_time * 240)"}}},
  "animation.skipstone.flag.wave":{loop:true,bones:Object.fromEntries(Array.from({length:22},(_,i)=>["cloth"+i,{position:[0,"-math.sin("+(i+.5)*180/22+") * 14 + math.sin(q.life_time * 200 + "+i*35+") * 2",0]}]))}
}});
write("rp/models/entity/skipstone.geo.json",{format_version:"1.12.0","minecraft:geometry":Object.values(geometries)});

const particle=(id,{amount,life,components,size,uv=[0,0],uvSize=[32,32],texture="ripple",sheet=32,facing="lookat_xyz",tint})=>write("rp/particles/"+id+".json",{format_version:"1.10.0",particle_effect:{
  description:{identifier:"skipstone:"+id,basic_render_parameters:{material:"particles_blend",texture:"textures/skipstone/"+texture}},
  components:{"minecraft:emitter_rate_instant":{num_particles:amount},"minecraft:emitter_lifetime_once":{active_time:.1},
    "minecraft:particle_lifetime_expression":{max_lifetime:life},
    "minecraft:particle_appearance_billboard":{size,facing_camera_mode:facing,uv:{texture_width:sheet,texture_height:sheet,uv,uv_size:uvSize}},
    "minecraft:particle_appearance_tinting":{color:tint},...components}}});
const fading=rgb=>[...rgb,"1 - v.particle_age / v.particle_lifetime"];
particle("ripple",{amount:2,life:"0.55 + v.particle_random_1 * 0.5",size:["0.5 + v.particle_age * 5","0.5 + v.particle_age * 5"],facing:"emitter_transform_xz",tint:fading([1,1,1]),
  components:{"minecraft:emitter_shape_point":{},"minecraft:particle_initial_speed":0}});
for(const [id,rgb,amount] of [["burst",[.85,.97,1],22],["burst_gold",[1,.85,.3],34]]) particle(id,{amount,life:"0.45 + v.particle_random_1 * 0.45",texture:"White",
  size:["0.05 + v.particle_random_2 * 0.09","0.05 + v.particle_random_2 * 0.09"],tint:fading(rgb),
  components:{"minecraft:emitter_shape_disc":{radius:.5,plane_normal:"y",direction:["math.random(-1, 1)","math.random(1.6, 3.2)","math.random(-0.3, 1.4)"]},
    "minecraft:particle_initial_speed":"5 + v.particle_random_3 * 3","minecraft:particle_motion_dynamic":{linear_acceleration:[0,-14,0]}}});

// It follows on the client, every frame. The first use after joining starts from starting_rot, with 90 degrees added to the yaw.
// Later uses keep the rotation of the player.
write("bp/cameras/presets/chase.json",{format_version:"1.26.70","minecraft:camera_preset":{identifier:"skipstone:chase",inherit_from:"minecraft:follow_orbit",radius:8,view_offset:[0,0],starting_rot:[14,-90]}});
for(const id of ["key","label"]) write("bp/items/"+id+".json",{format_version:"1.21.90","minecraft:item":{
  description:{identifier:"skipstone:"+id,menu_category:{category:"none"}},components:{"minecraft:icon":"skipstone_blank","minecraft:max_stack_size":64}}});
write("rp/textures/item_texture.json",{resource_pack_name:"skipstone",texture_name:"atlas.items",texture_data:{skipstone_blank:{textures:"textures/skipstone/blank"}}});
for(const kind of ["bp","rp"]) {
  write(kind+"/texts/languages.json",locales);
  for(const locale of locales) write(kind+"/texts/"+locale+".lang",fs.readFileSync("texts/"+locale+".lang","utf8"));
  write(kind+"/LICENSE.txt",fs.readFileSync("../../LICENSE","utf8"));
}
drawAll();
writeUI();

const collect=(dir,to)=>Object.fromEntries(fs.readdirSync("build/"+dir,{recursive:true}).filter(name=>fs.statSync("build/"+dir+"/"+name).isFile())
  .map(name=>[to+name.replaceAll("\\","/"),fs.readFileSync("build/"+dir+"/"+name)]));
const pack=(name,files)=>{
  const bytes=zipSync(files,{level:9});
  fs.writeFileSync("build/"+name,bytes);
  console.log(name,bytes.length,"bytes");
};
const list=ids=>Buffer.from(JSON.stringify(ids.map(pack_id=>({pack_id,version}))));
pack(base+".mcaddon",{...collect("bp","Skipstone_BP/"),...collect("rp","Skipstone_RP/")});
pack(base+".mcworld",{"level.dat":level("Skipstone"),"levelname.txt":Buffer.from("Skipstone"),"db/":new Uint8Array(),
  "world_behavior_packs.json":list([uuid.bp,uuid.starter]),"world_resource_packs.json":list([uuid.rp]),
  ...collect("bp","behavior_packs/Skipstone/"),...collect("starter","behavior_packs/SkipstoneWorld/"),...collect("rp","resource_packs/Skipstone/")});
