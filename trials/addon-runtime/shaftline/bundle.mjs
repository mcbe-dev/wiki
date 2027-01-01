import { randomUUID } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

export function png(width,height,pixel) {
  const word = n => {const b=Buffer.alloc(4); b.writeUInt32BE(n); return b;};
  const chunk = (tag, value) => {
    const data=Buffer.concat([Buffer.from(tag),value]);
    return Buffer.concat([word(value.length),data,word(crc32(data))]);
  };
  const line=4*width+1, pixels=Buffer.alloc(line*height);
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const color=pixel(x,y);
    if (color!==undefined) pixels.writeUInt32BE(color*256+255,y*line+1+4*x);
  }
  const header=Buffer.concat([word(width),word(height),Buffer.from([8,6,0,0,0])]);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
    chunk('IDAT',deflateSync(pixels)),chunk('IEND',Buffer.alloc(0))]);
}

export function bundle({name,description,bp,rp,lab,out}) {
  const version=[1,0,0];
  const manifest=suffix=>({format_version:2,header:{name:name+' '+suffix,
    description,uuid:randomUUID(),version,min_engine_version:[1,26,70]}});
  const resource=manifest('RP');
  rp['manifest.json']={...resource,modules:[{type:'resources',uuid:randomUUID(),version}]};
  bp['manifest.json']={...manifest('BP'),modules:[
    {type:'data',uuid:randomUUID(),version},
    {type:'script',language:'javascript',entry:lab?'scripts/lab.js':'scripts/main.js',uuid:randomUUID(),version}
  ],dependencies:[{uuid:resource.header.uuid,version},{module_name:'@minecraft/server',version:'2.12.0'}]};
  mkdirSync(out);
  const packs={};
  for(const [kind,data] of Object.entries({behavior:bp,resource:rp})){
    const {uuid,version}=data['manifest.json'].header;
    writeFileSync(join(out,'world_'+kind+'_packs.json'),JSON.stringify([{pack_id:uuid,version}]));
    const entries={};
    for(const [file,value] of Object.entries(data)){
      const dest=join(out,kind+'_packs',name.toLowerCase(),file);
      mkdirSync(dirname(dest),{recursive:true});
      entries[file]=Buffer.isBuffer(value)?value:Buffer.from(JSON.stringify(value,null,2)+'\n');
      writeFileSync(dest,entries[file]);
    }
    packs[name+'-'+kind+'.mcpack']=zipSync(entries);
  }
  if(!lab) writeFileSync(join(out,name+'.mcaddon'),zipSync(packs));
}
