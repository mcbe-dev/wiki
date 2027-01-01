import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { zipSync } from 'fflate';
import { join } from 'node:path';

const [, , mode, dir] = process.argv;
if (!['lab','pair','guide'].includes(mode) || !dir) throw Error('Use lab, pair or guide and a new directory');
const [uuid, data, script] = mode==='guide' ? ['f32b976c-753f-49cf-90ca-d3afcd983922','cc2ba869-c49e-491a-812f-f1d49b0f7234','0706fc9e-24d9-4d92-820a-72e4417b94b9'] : ['465f4554-0b0e-48cd-ba27-42ee9a7dd229','465f931b-7597-4d24-a30f-b8cd88210773','465faa1c-af30-45c7-a9d5-29ec13b9db24'];
const version = [1,0,0];
const json = v => Buffer.from(JSON.stringify(v,null,2));
const files = {
  'manifest.json': json({
    format_version: 2,
    header: { name:'Fresh ' + mode, description:'Item data in transit', uuid, version, min_engine_version:[1,26,70] },
    modules:[{type:'data',uuid:data,version},{type:'script',uuid:script,version,language:'javascript',entry:'scripts/main.js'}],
    dependencies:[{module_name:'@minecraft/server',version:'2.12.0'},...(mode==='pair'?[{module_name:'@minecraft/server-gametest',version:'1.0.0-beta'}]:[])]
  }),
  'scripts/main.js': readFileSync(new URL(mode==='guide'?'guide.js':'lab.js',import.meta.url))
};
if(mode!=='guide')for(const id of ['box','plain']) files['blocks/'+id+'.json']=json({
  format_version:'1.26.70',
  'minecraft:block':{description:{identifier:'fresh:'+id},components:id==='box'?{'minecraft:block_entity':{dynamic_properties:true}}:{}}
});
for(const n of [1,64]) files['items/key'+n+'.json']=json({
  format_version:'1.26.70',
  'minecraft:item':{description:{identifier:'fresh:key'+n},components:{'minecraft:max_stack_size':n,'minecraft:icon':'stick'}}
});
if(mode==='pair') files['scripts/main.js']=Buffer.concat([files['scripts/main.js'],Buffer.from('\n'),readFileSync(new URL('pair.js',import.meta.url))]);
mkdirSync(dir);
for(const folder of ['items','blocks']) mkdirSync(join(dir,'behavior_packs/fresh',folder),{recursive:true});
mkdirSync(join(dir,'behavior_packs/fresh/scripts'),{recursive:true});
for (const [name, bytes] of Object.entries(files)) writeFileSync(join(dir,'behavior_packs/fresh',name),bytes);
writeFileSync(join(dir,'world_behavior_packs.json'),json([{pack_id:uuid,version}]));
writeFileSync(join(dir,'world_resource_packs.json'),'[]');
if(mode==='guide')writeFileSync(join(dir,'Fresh.mcpack'),zipSync(files));
