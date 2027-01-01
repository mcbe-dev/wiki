import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {unzipSync} from 'fflate';
import {formUI,generate} from '../trials/addon-runtime/camp-list/build.mjs';
import {decode as pixels} from '../trials/addon-runtime/emberclock/measure.mjs';

const text=file=>readFileSync(file,'utf8');
const base='trials/addon-runtime/camp-list/';
const gallery='static/img/rendering/camp-list/';
const script=text(base+'main.js');
const record=JSON.parse(text('trials/addon-runtime/results/camp-list.json'));
const get=key=>record.observations.find(r=>r.key===key);
// Only the pure decoder. The form and event handlers require a live game.
const code=script.slice(script.indexOf('export function decode'),script.indexOf('function receipt'));
const {decode}=await import('data:text/javascript,'+encodeURIComponent(code));

test('rules for the normal and stock pack pair and stable dependencies',t=>{
  const root=mkdtempSync(join(tmpdir(),'camp-list-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  for(const mode of ['release','stock']){
    const dir=join(root,mode);
    generate(dir,mode);
    const zip=unzipSync(readFileSync(join(dir,'CampList.mcaddon')));
    const pack=kind=>unzipSync(zip['CampList-'+kind+'.mcpack']);
    const bp=pack('behavior'),rp=pack('resource');
    const manifest=files=>JSON.parse(Buffer.from(files['manifest.json']));
    assert.deepEqual(manifest(bp).dependencies,[
      {uuid:manifest(rp).header.uuid,version:[1,0,0]},
      {module_name:'@minecraft/server',version:'2.12.0'},
      {module_name:'@minecraft/server-ui',version:'2.4.0'}
    ]);
    assert.deepEqual(manifest(bp).header.min_engine_version,[1,26,70]);
    for(const [kind,files] of [['behavior',bp],['resource',rp]]){
      const [{pack_id}]=JSON.parse(text(join(dir,'world_'+kind+'_packs.json')));
      assert.equal(pack_id,manifest(files).header.uuid);
      for(const key of Object.keys(files))assert.deepEqual(Buffer.from(files[key]),
        readFileSync(join(dir,kind+'_packs','camplist',key)));
    }
    const main=Buffer.from(bp['scripts/main.js']).toString();
    if(mode==='release'){
      assert.equal(main,script);
      assert.deepEqual(JSON.parse(Buffer.from(rp['ui/server_form.json'])),formUI());
    }else{
      assert.deepEqual(Object.keys(rp),['manifest.json']);
      assert.match(main,/Camp types/);
    }
  }
});

test('the marker chooses an image for every original state without adding another input',()=>{
  const ui=formUI();
  assert.deepEqual(ui.custom_toggle,{$control_name:'server_form.camp_control'});
  assert.equal(JSON.stringify(ui).includes('"type":"toggle"'),false);
  const control=ui['camp_control@settings_common.option_toggle_control'];
  assert.equal(Object.keys(control).length,8);
  for(const path of Object.values(control)){
    const state=ui[path.split('.')[1]];
    const [stock,marked]=state.controls;
    assert.ok(Object.keys(stock)[0].startsWith('camp_switch@settings_common.option_toggle_'));
    const bindings=marked.camp_box.bindings;
    assert.equal(bindings[1].binding_collection_name,'custom_form');
    assert.equal(bindings[1].binding_name,'#custom_text');
    const condition=bindings[2].source_property_name;
    assert.match(condition,/#title_text = 'Camp List'/);
    assert.match(condition,/'%.6s' \* #custom_text = '§r§r'/);
    assert.equal(Object.values(stock)[0].bindings[2].source_property_name,'(not '+condition+')');
  }
});

test('real packet bodies and stock replays preserve boolean indices and the slider',()=>{
  for(const {body,values} of record.observations){
    const data=Buffer.from(body,'hex');
    if(values===null){assert.equal(data[1],0);continue}
    assert.equal(data[1],1);
    assert.deepEqual(JSON.parse(data.subarray(3,3+data[2])),values);
    const [,lantern,watch,map,meals,count]=values;
    assert.deepEqual(decode([undefined,...values.slice(1)]),{lantern,watch,map,meals,count});
  }
  for(const [a,b] of [['stock','default'],['stockEdit','edit'],['stockDrag','drag']])
    assert.equal(get(a).body,get(b).body);
  assert.deepEqual(get('drag').values,[null,false,true,true,false,4]);
  assert.deepEqual(record.stockTypes,['undefined','boolean','boolean','boolean','boolean','number']);
  for(const bad of [null,[],[null,false,false,1,true,2],[false,true,true,true,true,3],
    [null,false,false,true,true,6],[null,false,false,true,true,1.5]])assert.equal(decode(bad),undefined);
});

test('scope, Escape and the footprint of a tooltip do not shift any response slots',()=>{
  for(const key of ['plain','other','afterCancel'])assert.deepEqual(get(key).values,get('drag').values);
  assert.equal(get('cancel').values,null);
  assert.match(get('cancel').receipt,/unchanged/);
  assert.deepEqual(get('pocket').values,[null,true,false,false,true,5]);
  assert.deepEqual(get('pocketLabel').values,get('pocket').values);
  assert.deepEqual(get('tipClick').values,get('wide').values);
  assert.notEqual(get('mealEdge').values[4],get('tipClick').values[4]);
  assert.deepEqual(record.layout.classic.toggleWidths,record.layout.stock.toggleWidths);
  assert.deepEqual(record.layout.classic.rowY,record.layout.stock.rowY);
  assert.deepEqual(record.reopenedRequest.content.slice(1).map(r=>r.tooltip??null),record.tooltips);
});

test('the captured checkbox changes with the label click and the later Meals click',()=>{
  const count=(name,y)=>{
    const pixel=pixels(gallery+name+'.png');
    let n=0;
    for(let i=54;i<111;i++)for(let j=y;j<y+55;j++)if(pixel(i,j)===0xffffff)n++;
    return n;
  };
  assert.ok(count('edited',189)>1000);
  assert.ok(count('edited',270)>1000);
  assert.equal(count('mixed',270),0);
  assert.equal(count('edited',22),0);
});

test('both wiki languages use the same editor and each retained screenshot is linked',()=>{
  const sample=text('src/examples/CampList.mdx');
  assert.ok(sample.includes(script.slice(script.indexOf('export function editor'),script.indexOf('/** @param {unknown}')).trim()));
  const trial=text(base+'README.md');
  for(const file of readdirSync(gallery))assert.ok(trial.includes('/'+file+')'),file);
  for(const root of ['docs/','i18n/en/docusaurus-plugin-content-docs/current/']){
    assert.ok(text(root+'server-ui/modal-forms.mdx').includes('<CampList />'));
    assert.ok(text(root+'server-ui/multiselect.mdx').includes('modal-forms.mdx#camp-list'));
  }
});
