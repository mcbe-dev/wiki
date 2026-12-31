import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { zipSync } from 'fflate';
const [, , mode, dir] = process.argv;
if (!['lab','guide'].includes(mode) || !dir) throw Error('Use lab|guide and a new directory');
const [uuid, data, script] = mode === 'lab'
  ? ['ef9e4554-0b0e-48cd-ba27-42ee9a7dd229','ef95931b-7597-4d24-a30f-b8cd88210773','ef9baa1c-af30-45c7-a9d5-29ec13b9db24']
  : ['ef984d2b-5cac-4b0a-aa83-223a1bf39aba','ef9a64f0-6a45-4f0e-a6b8-b9a0761d5bc8','ef9bcb70-faee-46ad-bb3b-35f595b8811d'];
const version = [1,0,0];
const json = v => Buffer.from(JSON.stringify(v,null,2));
const files = {
  'manifest.json': json({
    format_version: 2,
    header: { name:'Pindrop ' + mode, description:'Particle audience demo', uuid, version, min_engine_version:[1,26,70] },
    modules:[{type:'data',uuid:data,version},{type:'script',uuid:script,version,language:'javascript',entry:'scripts/main.js'}],
    dependencies:[{module_name:'@minecraft/server',version:'2.12.0'},...(mode==='lab'?[{module_name:'@minecraft/server-gametest',version:'1.0.0-beta'}]:[])]
  }),
  'scripts/main.js': readFileSync(new URL(mode + '.js',import.meta.url))
};
mkdirSync(dir);
mkdirSync(join(dir,'behavior_packs/pindrop/scripts'),{recursive:true});
for (const [name, bytes] of Object.entries(files)) writeFileSync(join(dir,'behavior_packs/pindrop',name),bytes);
writeFileSync(join(dir,'world_behavior_packs.json'),json([{pack_id:uuid,version}]));
writeFileSync(join(dir,'world_resource_packs.json'),'[]');
if (mode==='guide') writeFileSync(join(dir,'Pindrop.mcpack'),zipSync(files));
