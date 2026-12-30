import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const origin = { anchor_from: 'top_left', anchor_to: 'top_left' };
const visible = source_property_name => ({
  binding_type: 'view', source_property_name, target_property_name: '#visible',
});
const title = { binding_name: '#title_text', binding_condition: 'always' };
const count = { binding_name: '#form_button_length', binding_condition: 'always' };
const ink = [0.12,0.20,0.25], gold = [1,0.81,0.46], foam = [0.91,0.98,0.96];
function label(text, color, size, offset, bindings = []) {
  return { type:'label', localize:false, shadow:false, text_alignment:'center', text, color,
    layer:5, ...origin, size, offset, bindings };
}
const fill = (size, color, offset = [0,0]) => ({
  type:'image', texture:'textures/ui/White', color, layer:1, size, offset, ...origin,
});
const row = {
  size:[156,20], $focus_enabled:false, $pressed_button_name:'button.form_button_click',
  bindings:[{ binding_type:'collection_details', binding_collection_name:'form_buttons', binding_condition:'always' }],
  controls: ['default','hover','pressed'].map((name,i) => ({
    [name]: { type:'panel', controls:[
      { sheet: fill([156,19], [[0.16,0.31,0.36],[0.06,0.47,0.45],[0.49,0.32,0.20]][i]) },
      { marker: fill([2,11], i ? gold : [0.25,0.73,0.64], [6,4]) },
      { route_name: { ...label('#text', foam, [138,10], [14,5], [{
        binding_type:'collection', binding_collection_name:'form_buttons',
        binding_name:'#form_button_text', binding_name_override:'#text', binding_condition:'always',
      }]), text_alignment:'left' } },
    ] },
  })),
};
export function list(mode) {
  if (['stack','tower','pier'].includes(mode)) return {
    type:'stack_panel', orientation:'vertical', size:[156,'100%c'], ...origin,
    factory:{ name:'buttons', control_ids:{ button:'@server_form.quay_row' } },
    collection_name:'form_buttons',
    bindings:[{ binding_name:'#form_button_contents', binding_name_override:'#collection_length', binding_condition:'always' }],
  };
  return {
    type:'grid', size:[156,'100%c'], ...origin, grid_rescaling_type:'horizontal',
    grid_item_template:'server_form.quay_row', collection_name:'form_buttons',
    bindings: [{ ...count, binding_name_override:'#maximum_grid_items' }],
  };
}
export function content(mode) {
  const height = ({ fixed:160, tower:160, exact:80, step:81, blank:160 })[mode] ?? '100%c';
  return {
    type:'stack_panel', orientation:'vertical', size:[156,height], ...origin,
    controls:[
      ...(mode === 'pad' ? [{ reserve: { type:'panel', size:[156,8] } }] : []),
      ...(mode === 'blank' ? [] : [{ quay_list: list(mode) }]),
    ],
  };
}
const viewHeight = mode => ['bay','pier'].includes(mode) ? 12 : 80;
export function scroll(mode) {
  return {
    layer:3, size:[170,viewHeight(mode)], offset:[10,31], ...origin,
    $show_background:false, $scrolling_content:'server_form.quay_content_' + mode,
    $scroll_size:[5,'100%'], $scrolling_pane_size:['100%','100%'], $scrolling_pane_offset:[0,0],
    $scroll_bar_right_padding_size:[0,0],
  };
}
function frame(mode, demo, closed) {
  return {
    type:'panel', size:[190,131], layer:40,
    controls:[
      { edge:fill([190,131], [0.06,0.11,0.16]) },
      { border:fill([188,129], ink, [1,1]) },
      { tide:fill([166,1], [0.34,0.55,0.56], [10,25]) },
      { bed:fill([170,viewHeight(mode)], [0.08,0.15,0.19], [10,31]) },
      { icon:{ type:'image',texture:'textures/aw_quays/mooring',size:[17,17],offset:[10,5],layer:3,...origin } },
      { name:{...label(demo ? 'QUAYSIDE' : mode, gold, [74,10], [31,9]),text_alignment:'left'} },
      { 'exit@common.close_button': { layer:9 } },
      { 'quay_scroll@common.scrolling_panel':scroll(mode) },
      ...(closed ? [{ empty:label('No departures',gold,[156,10],[10,65]) }] : []),
      { caption:label(demo ? 'Ferry schedule' : 'Wheel test',[0.62,0.80,0.84],[170,10],[10,116]) },
    ],
  };
}
export function definitions(lab) {
  const tests = lab ? ['grid','stack','blank','pad','exact','step','fixed','tower','bay','pier'] : [];
  const identifiers = ['show', 'empty', ...tests];
  const contentDefs = {};
  for (const id of identifiers) {
    const demo = id === 'show' || id === 'empty';
    const mode = demo ? 'stack' : id;
    contentDefs['quay_content_' + mode] = content(mode);
    contentDefs['quay_window_' + id] = frame(mode, demo, id === 'empty');
  }
  const ui = {
    namespace:'server_form', ...contentDefs, 'quay_row@common.button':row,
    quay_router:{
      type:'collection_panel', size:['100%','100%'],
      factory:{ name:'quay_route', control_ids:Object.fromEntries(identifiers.map(id => [id,'@server_form.quay_window_'+id])) },
      property_bag:Object.fromEntries(identifiers.map(id => ['#Quayside'+(id === 'show' ? '' : ' '+id),[id]])),
      bindings:[title,{ binding_type:'view', source_property_name:"('#' + #title_text)", target_property_name:'#collection_length' }],
    },
    main_screen_content:{ size:['100%','100%'], modifications:[{
      array_name:'controls',operation:'insert_back',value:[{ 'quay_router@server_form.quay_router':{} }],
    }] },
    long_form:{ modifications:[{
      array_name:'bindings',operation:'insert_back',value:[
        title,visible(lab ? "(not (('%.8s' * #title_text) = 'Quayside'))" : "(not ((#title_text = 'Quayside') or (#title_text = 'Quayside empty')))"),
      ],
    }] },
  };
  return ui;
}

const version = [1,0,0];
const uuid = n => '743924c7-8a05-4fc1-a5a0-ca0955d827' + String(n).padStart(2,'0');
const encode = value => Buffer.isBuffer(value) ? value : Buffer.from(
  typeof value === 'string' ? value : JSON.stringify(value, null, 2) + '\n'
);
function packFiles(lab) {
  const base = lab ? 10 : 0;
  const icon = png(96,96,(x,y) => {
    x = Math.floor(x/4);
    y = Math.floor(y/4);
    if (x === 11 && y >= 3 && y <= 15 || y === 17 && x > 5 && x < 19) return [254,203,102];
    if (x >= 4 && x <= 20 && y >= 16 && y <= 19 && y-16 <= x-4 && y-16 <= 20-x) return [35,175,176];
    if (x >= 3 && x <= 9 && y >= 6 && y <= 14 && x + y >= 15) return [217,249,243];
    if (x >= 13 && x <= 19 && y >= 4 && y <= 14 && (x-13)*3 <= (y-4)*2) return [246,180,75];
    return [24,42,62];
  });
  const header = n => ({
    name:'Quayside' + (lab ? ' lab' : ''), description:'Try /scriptevent aw:quays all',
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
    'scripts/main.js': readFileSync(new URL('./quayside.js', import.meta.url),'utf8')
      .replaceAll('\r\n','\n').replace('const lab = false;', 'const lab = ' + lab + ';'),
    'pack_icon.png':icon,
  };
  const resources = {
    'manifest.json':{
      format_version:2, header:header(3), capabilities:['pbr'],
      modules:[{type:'resources',uuid:uuid(base+4),version}],
    },
    'pack_icon.png':icon,
    'ui/server_form.json':definitions(lab),
    'textures/aw_quays/mooring.png':icon,
  };
  return { behavior_packs:behavior, resource_packs:resources };
}

export function build(out) {
  mkdirSync(out);
  for(const folder of ['quays','trace']) {
    const kit = {};
    for (const [type, files] of Object.entries(packFiles(folder === 'trace'))) {
      for (const [path, value] of Object.entries(files)) {
        const dest = join(out, folder, type, folder, path);
        mkdirSync(dirname(dest), { recursive:true });
        const bytes = encode(value);
        writeFileSync(dest, bytes, { flag:'wx' });
        kit[(type === 'behavior_packs' ? 'QuaysideBP/' : 'QuaysideRP/') + path] = bytes;
      }
      const list = [{ pack_id:files['manifest.json'].header.uuid, version }];
      writeFileSync(join(out, folder, 'world_' + type + '.json'), encode(list), { flag:'wx' });
    }
    if (folder !== 'trace') writeFileSync(join(out,'Quayside.mcaddon'),zipSync(kit),{flag:'wx'});
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 3) throw Error('Usage: node quayside.mjs <new-folder>');
  build(process.argv[2]);
}
