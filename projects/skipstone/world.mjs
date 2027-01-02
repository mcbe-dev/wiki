// A blank flat sea. Reads the STARWELL flat world and swaps its layers and biome.
import {level as flat} from "../starwell/world.mjs";
export const sea={x:0,y:-50,z:0};
const layers=[["bedrock",1],["sandstone",2],["sand",1],["water",10]];
export function level(title) {
  const whole=flat(title),body=whole.subarray(8),find=Buffer.from("FlatWorldLayers"),at=body.indexOf(find)+find.length;
  const size=body.readUInt16LE(at),old=JSON.parse(body.subarray(at+2,at+2+size).toString());
  // Biome 40 is the warm ocean. A preset_id would put the preset's own layers back.
  const next=Buffer.from(JSON.stringify({biome_id:40,encoding_version:old.encoding_version,structure_options:null,world_version:old.world_version,block_layers:layers.map(([id,count])=>({block_name:"minecraft:"+id,count}))}));
  const length=Buffer.alloc(2);
  length.writeUInt16LE(next.length);
  let edited=Buffer.concat([body.subarray(0,at),length,next,body.subarray(at+2+size)]);
  const spawn=Buffer.from("SpawnY"),y=edited.indexOf(spawn)+spawn.length;
  edited.writeInt32LE(sea.y+2,y);
  const head=Buffer.alloc(8);
  head.writeInt32LE(10);
  head.writeInt32LE(edited.length,4);
  return Buffer.concat([head,edited]);
}
