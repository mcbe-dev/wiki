import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const title = { binding_name:'#title_text',binding_name_override:'#linen_title',binding_condition:'always' };
const submit = { binding_name:'#submit_text',binding_name_override:'#linen_submit',binding_condition:'always' };
const view = (source_property_name,target_property_name) => ({ binding_type:'view',source_property_name,target_property_name });
const key = "((#linen_title + '|') + #linen_submit)";
const theme = {
  $text_background_default:'server_form.linen_idle',
  $text_background_hover:'server_form.linen_over',
};
function edit(index,extra) {
  return {
    collection_index:index, size:['100%',30], max_length:24,
    $text_box_name:'custom_input', $text_edit_box_grid_collection_name:'custom_form',
    $text_edit_box_content_binding_name:'#custom_input_text',
    $text_edit_box_content_binding_type:'collection', $text_edit_box_binding_condition:'visible',
    $text_edit_box_placeholder_content_binding_name:'#custom_placeholder_text',
    $text_edit_box_placeholder_content_binding_type:'collection',
    $text_edit_box_placeholder_binding_condition:'visible', $place_holder_text:'#custom_placeholder_text',
    $text_edit_box_enabled_binding_type:'none', enabled:true, $focus_id:'linen_' + index,
    ...extra,
  };
}
const heading = text => ({ type:'label',size:['100%',18],text,localize:false,
  color:[0.9,0.95,0.98],shadow:false,text_alignment:'left' });
export function definitions(folder = 'linen') {
  const match = "(" + key + " = 'Linen|Check card')";
  const show = expr => [title,submit,view(expr,'#visible')];
  const split = folder === 'atlas';
  const first = {$text_background_default:theme.$text_background_default};
  const second = {$text_background_hover:theme.$text_background_hover};
  const panel = {
    type:'stack_panel', orientation:'vertical', size:['100%','100%c'],
    collection_name:'custom_form',bindings:show(match),
    controls:!split ? [
      { 'thread_option@server_form.custom_input':{collection_index:0,...(folder === 'trace' ? theme : {})} },
      { 'dye_option@server_form.custom_input':{collection_index:1,$control_name:'server_form.linen_edit'} },
    ] : [
      { a:heading('Thread') },
      { 'thread@common.text_edit_box':edit(0,first) },
      { b:heading('Dye') },
      { 'dye@common.text_edit_box':edit(1,second) },
    ],
  };
  return {
    namespace:'server_form',
    linen_idle:{ type:'image',texture:'textures/aw_linen/idle' },
    linen_over:{ type:'image',texture:'textures/aw_linen/over' },
    ...(!split ? {'linen_edit@settings_common.option_text_edit_control':theme} : {}),
    custom_form_scrolling_content:{modifications:[{
      array_name:'controls',operation:'insert_after',control_name:'generated_form',value:[{linen_entry:panel}],
    }]},
    generated_contents:{modifications:[{
      array_name:'bindings',operation:'insert_back',value:show('(not ' + match + ')'),
    }]},
  };
}

function fabric(active) {
  return png(200,30,(x,y) => {
    const edge = Math.min(x,y,199-x,29-y);
    if (edge === 0) return active ? [249,208,112] : [47,211,194];
    if (edge === 1) return active ? [116,75,53] : [22,90,96];
    if (x >= 185 && x <= 194 && y >= 10 && y <= 20) {
      const r = Math.abs(x-190) + Math.abs(y-15);
      if (r === 4 || r === 1) return active ? [252,221,145] : [69,196,192];
    }
    if (y === 3 || y === 26) return x%6 < 3 ? active ? [123,74,49] : [37,82,88] : [32,38,48];
    return active ? [68,42,39] : [19,49,58];
  });
}

const version = [1,0,0];
const uuid = n => '3564fe5a-f2c9-491f-9fb2-556cae7a29' + String(n).padStart(2,'0');
const encode = value => Buffer.isBuffer(value) ? value : Buffer.from(
  typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n'
);
function packFiles(folder) {
  const lab = folder !== 'linen';
  const base = {linen:0,trace:10,atlas:20}[folder];
  const icon = png(96,96,(x,y) => {
    x = Math.floor(x/4);
    y = Math.floor(y/4);
    const a = Math.abs(x - 12) + Math.abs(y - 12);
    if (a === 8 || a === 9) return [66,208,189];
    if (a < 4 || a === 5) return [255,200,113];
    return [25,47,57];
  });
  const header = n => ({
    name:'Linen' + (lab ? ' lab' : ''), description:'Try /scriptevent aw:linen card',
    version, uuid:uuid(base + n), min_engine_version:[1,26,70],
  });
  const behavior = {
    'manifest.json':{
      format_version:2, header:header(0),
      modules:[{ type:'data',uuid:uuid(base+1), version },
        { type:'script', language:'javascript', entry:'scripts/main.js', uuid:uuid(base+2), version }],
      dependencies:[{ module_name:'@minecraft/server', version:'2.12.0' },
        { module_name:'@minecraft/server-ui', version:'2.4.0' }, { uuid:uuid(base+3),version }],
    },
    'scripts/main.js': readFileSync(new URL('./linen.js', import.meta.url),'utf8')
      .replaceAll('\r\n','\n').replace('const lab = false;', 'const lab = ' + lab + ';'),
    'pack_icon.png':icon,
  };
  const resources = {
    'manifest.json':{
      format_version:2, header:header(3), capabilities:['pbr'],
      modules:[{type:'resources',uuid:uuid(base+4),version}],
    },
    'pack_icon.png':icon,
    'ui/server_form.json':definitions(folder),
    'textures/aw_linen/idle.png':fabric(false),
    'textures/aw_linen/over.png':fabric(true),
  };
  return { behavior_packs:behavior, resource_packs:resources };
}

export function build(out) {
  mkdirSync(out);
  for(const folder of ['linen','trace','atlas']) {
    const kit = {};
    for (const [type, files] of Object.entries(packFiles(folder))) {
      for (const [path, value] of Object.entries(files)) {
        const dest = join(out, folder, type, folder, path);
        mkdirSync(dirname(dest), { recursive:true });
        const bytes = encode(value);
        writeFileSync(dest, bytes, { flag:'wx' });
        kit[(type === 'behavior_packs' ? 'LinenBP/' : 'LinenRP/') + path] = bytes;
      }
      const list = [{ pack_id:files['manifest.json'].header.uuid, version }];
      writeFileSync(join(out, folder, 'world_' + type + '.json'), encode(list), { flag:'wx' });
    }
    if (folder === 'linen') writeFileSync(join(out,'Linen.mcaddon'),zipSync(kit),{flag:'wx'});
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 3) throw Error('Usage: node linen.mjs <new-folder>');
  build(process.argv[2]);
}
