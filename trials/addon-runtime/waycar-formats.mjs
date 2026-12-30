// Isolated negative control. This scenario deliberately includes rejected entity layouts.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { actor, files } from './waycar.mjs';

export const versions = ['1.21.120','1.21.130','1.26.0','1.26.10','1.26.20',
  '1.26.30','1.26.40','1.26.50','1.26.60','1.26.70'];
export function formats() {
  const data=files(false),bp='behavior_packs/probe/',rp='resource_packs/probe/';
  const enc=v=>Buffer.from(JSON.stringify(v,null,2)+'\n');
  const bpManifest=JSON.parse(data[bp+'manifest.json']);
  bpManifest.modules[1].entry='scripts/seats.js';
  data[bp+'manifest.json']=enc(bpManifest);
  delete data[bp+'scripts/waycar.js'];
  delete data[bp+'items/waypad.json'];
  const ids=[];
  for(const key of ['single','array'])for(const v of versions){
    const k=key+'_'+v.replaceAll('.',''),id='aw:'+k;
    const entity=actor('waycar');
    entity.format_version=v;
    entity['minecraft:entity'].description.identifier=id;
    if(key==='single')entity['minecraft:entity'].components['minecraft:addrider']={entity_type:'aw:parcel'};
    const visual=JSON.parse(data[rp+'entity/waycar.entity.json']);
    visual['minecraft:client_entity'].description.identifier=id;
    data[bp+'entities/'+k+'.json']=enc(entity);
    data[rp+'entity/'+k+'.entity.json']=enc(visual);
    ids.push([key,v,id]);
  }
  delete data[bp+'entities/waycar.json'];
  delete data[rp+'entity/waycar.entity.json'];
  data[bp+'scripts/seats.js']=Buffer.from(`import { Player,system } from '@minecraft/server';
const layouts=${JSON.stringify(ids)};
let started=false;
system.afterEvents.scriptEventReceive.subscribe(({id,sourceEntity:p})=>{
  if(started||id!=='aw:seats'||!(p instanceof Player))return;
  started=true;
  p.runCommand('fill -11 63 -9 11 63 10 smooth_stone');
  const d=p.dimension;
  for(const [i,[form,v,name]] of layouts.entries()){
    const x=-7.5+i%5*4,z=-5.5+Math.floor(i/5)*4;
    const log=(...r)=>console.warn('[seats] '+JSON.stringify([form,v,...r]));
    try{
      const car=d.spawnEntity(name,{x,y:64,z});
      car.setRotation({x:0,y:0});
      system.runTimeout(()=>{
        const ride=car.getComponent('minecraft:rideable');
        log('loaded',ride?.getRiders().map(e=>e.typeId)??null);
      },10);
    }catch(e){log('failed',String(e).split(':')[0]);}
  }
});\n`);
  return data;
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const out=process.argv[2];
  mkdirSync(out);
  for(const [path,bytes] of Object.entries(formats())) {
    const dest=join(out,path);
    mkdirSync(dirname(dest),{recursive:true});
    writeFileSync(dest,bytes,{flag:'wx'});
  }
}
