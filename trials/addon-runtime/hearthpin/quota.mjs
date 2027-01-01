import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const out = process.argv[2];
if (!out) throw new Error('Use quota.mjs <new directory>');
const id = 'a8a196d1-c3bc-46d3-bf06-5797415c8cd7';
const version = [1, 0, 0];
const dir = join(out, 'behavior_packs/other');
const manifest = {
  format_version: 2,
  header: {
    name:'Hearthpin C · second pack', description:'Local diagnostic pack only',
    uuid:id, version, min_engine_version:[1,26,70],
  },
  modules: [
    { type:'data', uuid:'93445e25-a55b-413c-bc97-067df69a9c00', version },
    { type:'script', uuid:'80bb3ea5-ad92-4623-b9b8-6ec55d4d11b5', version,
      language:'javascript', entry:'scripts/main.js' },
  ],
  dependencies:[{ module_name:'@minecraft/server', version:'2.12.0' }],
};
mkdirSync(out);
mkdirSync(join(dir,'scripts'),{recursive:true});
writeFileSync(join(out,'world_behavior_packs.json'), JSON.stringify([{pack_id:id,version}],null,2));
writeFileSync(join(dir,'manifest.json'), JSON.stringify(manifest,null,2));
writeFileSync(join(dir,'scripts/main.js'), readFileSync(new URL('quota.js', import.meta.url),'utf8').replaceAll('\r\n','\n'));
