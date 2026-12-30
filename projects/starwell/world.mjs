// A blank, local-only creative flat world. Never read a user's level or database.
export function level(title,beta=false) {
  const cat=(...a)=>Buffer.concat(a);
  const b=n=>Buffer.from([n]);
  const int=n=>{const a=Buffer.alloc(4);a.writeInt32LE(n);return a;};
  const long=n=>{const a=Buffer.alloc(8);a.writeBigInt64LE(BigInt(n));return a;};
  const str=s=>{const a=Buffer.from(s);return cat(b(a.length),b(a.length>>8),a);};
  const tag=(type,k,v)=>cat(b(type),str(k),v);
  const group=(type,encode,values)=>Object.entries(values).map(([k,v])=>tag(type,k,encode(v)));
  const layers=["bedrock","dirt","grass_block"].map((id,i)=>({block_name:"minecraft:"+id,count:i===1?2:1}));
  const body=cat(b(10),str(""),
    ...group(8,str,{LevelName:title,baseGameVersion:"*",FlatWorldLayers:JSON.stringify({
      biome_id:1,block_layers:layers,encoding_version:6,preset_id:"ClassicFlat",world_version:"version.post_1_18"})}),
    ...group(1,b,{LANBroadcast:0,LANBroadcastIntent:0,MultiplayerGame:0,MultiplayerGameIntent:0,
      commandsEnabled:1,hasBeenLoadedInCreative:1,domobspawning:0,dodaylightcycle:0,doweathercycle:0,
      doinsomnia:0,dofiretick:0,doimmediaterespawn:1,keepinventory:1,showdeathmessages:0,
      falldamage:0,firedamage:0,freezedamage:0,drowningdamage:0,pvp:0,mobgriefing:0,tntexplodes:0,
      texturePacksRequired:1}),
    ...group(3,int,{GameType:1,randomtickspeed:0,Generator:2,Difficulty:0,StorageVersion:10,SpawnX:0,SpawnY:32767,SpawnZ:0}),
    ...group(4,long,{LastPlayed:Math.floor(Date.now()/1000),RandomSeed:729160,Time:5000}),
    tag(10,"experiments",cat(tag(1,"experiments_ever_used",b(+beta)),tag(1,"saved_with_toggled_experiments",b(+beta)),
      ...(beta?[tag(1,"gametest",b(1))]:[]),b(0))),
    ...["MinimumCompatibleClientVersion","lastOpenedWithVersion"].map(k=>tag(9,k,cat(b(3),int(5),...[1,26,70,0,0].map(int)))),
    b(0));
  return cat(int(10),int(body.length),body);
}
