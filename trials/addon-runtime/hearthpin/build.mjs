import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { zipSync } from 'fflate';

const [target, mode = 'ko'] = process.argv.slice(2);
if (!target || !['ko','en','probe'].includes(mode)) throw new Error('Use build.mjs <new directory> [ko|en|probe]');
const probe = mode === 'probe';
const header = probe ? '7096df6b-eb91-46d3-bf3b-97fd6048f48c' : 'd91bf24e-b45f-4d77-b3e9-2bbf94f896e0';
const dataId = probe ? '7096df6b-eb91-46d3-bf3b-97fd6048f48d' : '383c9669-ccf7-49cb-9ac6-0adf7df67901';
const scriptId = probe ? '7096df6b-eb91-46d3-bf3b-97fd6048f48e' : 'aadad719-5233-4312-af18-673f5edb3e70';
const version = probe ? [1,0,0] : [1,0,1];
const manifest = {
  format_version: 2,
  header: {
    name: probe ? 'Hearthpin A · Locator controls' : 'Hearthpin · ' + mode.toUpperCase(),
    uuid: header, version,
    description: probe ? 'Waypoint diagnostics for a dedicated test world' : 'Three personal waypoints · /hp:pin 1 10 20 · /hp:seek 1',
    min_engine_version: [1,26,70],
  },
  modules: [
    { type:'data', uuid:dataId, version },
    { type:'script', entry:'scripts/main.js', language:'javascript', uuid:scriptId, version },
  ],
  dependencies: [{ module_name:'@minecraft/server', version:'2.12.0' }],
};
const read = n => readFileSync(new URL(n, import.meta.url), 'utf8').replaceAll('\r\n','\n');
const files = {
  'manifest.json': JSON.stringify(manifest,null,2),
  'scripts/main.js': probe ? read('probe.js') : read('main.js').replace("const lang = 'ko';", "const lang = '" + mode + "';"),
};
if (!probe) files['scripts/point.js'] = read('point.js');
mkdirSync(target);
const root = join(target,'behavior_packs/hearthpin');
mkdirSync(join(root,'scripts'),{recursive:true});
const zipped = {};
for (const [name, text] of Object.entries(files)) {
  writeFileSync(join(root,name),text);
  zipped[name] = Buffer.from(text,'utf8');
}
writeFileSync(join(target,'world_behavior_packs.json'), JSON.stringify([{pack_id:header,version}],null,2));
writeFileSync(join(target,'world_resource_packs.json'),'[]');
if (!probe) {
  writeFileSync(join(target,mode === 'ko' ? 'Hearthpin.mcpack' : 'HearthpinEN.mcpack'),
    zipSync(zipped,{level:9,mtime:new Date(2026,0,1)}));
}
