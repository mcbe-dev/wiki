import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {unzipSync} from 'fflate';
import {decode,generate,ui} from '../trials/addon-runtime/twin/build.mjs';
import {inspect} from '../trials/addon-runtime/twin/measure.mjs';

const read=file=>readFileSync(file,'utf8');
const {rows}=JSON.parse(read('trials/addon-runtime/results/twin.json'));
const gallery='static/img/rendering/twin/';
const row=crop=>rows.find(r=>r.crop===crop);
const example=id=>read('src/examples/'+id+'.mdx');
const settings=ui.twin_frame.controls;
const source=Object.fromEntries(decode.map(b=>[b.target_property_name,b.source_property_name]));

test('the standalone Twin resource pack matches all five measured source files',t=>{
  const dir=mkdtempSync(join(tmpdir(),'twin-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const root=join(dir,'example');
  generate(root);
  assert.throws(()=>generate(root),{code:'EEXIST'});
  const files=unzipSync(readFileSync(join(root,'Twin.mcpack')));
  assert.deepEqual(Object.keys(files).sort(),[
    'manifest.json','textures/ui/twin_a.png','textures/ui/twin_b.png',
    'textures/ui/twin_card.png','ui/hud_screen.json'
  ]);
  for(const [file,bytes] of Object.entries(files)){
    assert.deepEqual(Buffer.from(bytes),readFileSync(join(root,'resource_packs/twin',file)));
  }
  const {header,modules}=JSON.parse(Buffer.from(files['manifest.json']));
  assert.deepEqual(header.min_engine_version,[1,26,70]);
  assert.deepEqual(modules.map(v=>v.type),['resources']);
  assert.deepEqual(JSON.parse(read(join(root,'world_resource_packs.json'))),
    [{pack_id:header.uuid,version:header.version}]);
  assert.deepEqual(JSON.parse(read(join(root,'world_behavior_packs.json'))),[]);
  assert.deepEqual(JSON.parse(Buffer.from(files['ui/hud_screen.json'])),ui);
  for(const [key,width,height] of [['a',100,5],['b',100,5],['card',148,32]]){
    const png=Buffer.from(files['textures/ui/twin_'+key+'.png']);
    assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[width,height]);
  }
});

test('documented score components cover every legal unpadded pair in an offline sender check',()=>{
  const commands=id=>example(id).split('\n').filter(line=>line.startsWith('/'));
  const setup=commands('Twin'),[caption]=commands('TwinCaption');
  assert.deepEqual(setup.slice(0,4),[
    '/scoreboard objectives add tw_a dummy','/scoreboard objectives add tw_b dummy',
    '/scoreboard players set @s tw_a 17','/scoreboard players set @s tw_b 83'
  ]);
  const raw=line=>JSON.parse(line.split('/titleraw @s actionbar ')[1]).rawtext;
  const parts=raw(setup[4]);
  assert.deepEqual(parts,[
    {text:'TW:'},{score:{name:'*',objective:'tw_a'}},{text:'|'},{score:{name:'*',objective:'tw_b'}}
  ]);
  assert.deepEqual(raw(caption),[...parts,{text:'~Ready'}]);
  // This checks the message layout and decimal boundaries, not the game parser.
  const seen=new Set();
  for(let tw_a=0;tw_a<=100;tw_a++)for(let tw_b=0;tw_b<=100;tw_b++){
    const scores={tw_a,tw_b};
    const wire=parts.map(c=>c.text??scores[c.score.objective]).join('');
    const a=Number.parseInt(wire.replaceAll('TW:',''),10);
    const b=Number.parseInt(wire.replaceAll('TW:'+a+'|',''),10);
    assert.equal(a,tw_a);
    assert.equal(b,tw_b);
    assert.equal(wire,'TW:'+a+'|'+b);
    seen.add(wire);
  }
  assert.equal(seen.size,10201);
});

test('both score reads start at the original and the last step checks the pair',()=>{
  const area=ui.root_panel.modifications[0].value[0].twin_receiver;
  assert.equal(area.factory.name,'hud_actionbar_text_factory');
  assert.equal(area.factory.control_ids.hud_actionbar_text,'hud_actionbar_text@hud.twin_frame');
  assert.equal(ui.hud_actionbar_text.visible,"(not ('%.3s' * $twin_message = 'TW:'))");
  assert.equal(ui.hud_actionbar_text.$twin_message,'$actionbar_text');
  const data=settings[0].twin_data;
  assert.equal(data.property_bag['#tw_wire'],'$actionbar_text');
  assert.deepEqual(data.bindings,decode);
  assert.deepEqual(JSON.parse(example('TwinParse').split('```')[1].slice(4)),decode.slice(0,3));
  assert.equal(source['#tw_head'],"('TW:' + #tw_a + '|')");
  assert.equal(source['#tw_b'],'(#tw_wire - #tw_head)');
  assert.equal(source['#tw_exact'],'(#tw_wire = #tw_key)');
  assert.equal(source['#tw_fits'],'(#tw_wire = #tw_key + #tw_tail)');
  assert.equal(source['#tw_pair'],'(#tw_ok and #tw_ok_a and #tw_ok_b)');
  const defined=new Set(['#tw_wire']);
  for(const binding of decode){
    for(const key of binding.source_property_name.match(/#tw_\w+/g)??[])assert.ok(defined.has(key),key);
    const output=binding.target_property_name;
    assert.ok(Object.hasOwn(data.property_bag,output)&&!defined.has(output));
    defined.add(output);
  }
});

test('both labeled meters clip independently and the fade removes only the notice',()=>{
  const panel=settings[1].twin_panel,notice=settings[2].twin_announcement;
  assert.equal(panel.bindings[0].source_property_name,'#tw_pair');
  for(const key of ['a','b']){
    const input='#tw_'+key;
    const controls=Object.assign({},...panel.controls);
    const fill=controls['twin_fill_'+key],value=controls['twin_value_'+key];
    assert.deepEqual(fill.size,[100,5]);
    assert.equal(fill.clip_direction,'left');
    assert.equal(fill.clip_pixelperfect,false);
    assert.equal(fill.bindings[0].target_property_name,'#clip_ratio');
    assert.equal(fill.bindings[0].source_property_name,'(1 - ('+input+' * .01))');
    assert.equal(value.bindings[0].source_property_name,"('§r' + "+input+")");
    for(const c of [fill,value])assert.equal(c.bindings[0].source_control_name,'twin_data');
    assert.equal(source['#tw_ok_'+key],'(('+input+' > -1) and ('+input+' < 101))');
  }
  assert.equal(notice.alpha,'@hud.twin_caption_fade');
  assert.equal(ui.twin_caption_fade.destroy_at_end,'twin_announcement');
  assert.equal(ui.twin_caption_fade.duration,3);
  assert.equal(notice.bindings[0].source_property_name,'(#tw_pair and #tw_note)');
  assert.equal(panel.alpha,undefined);
});

test('unscaled crops reproduce all retained meter widths, card visibility and notice counts',()=>{
  const saved=rows.filter(r=>r.crop);
  assert.deepEqual(saved.map(r=>r.crop+'.png').sort(),readdirSync(gallery).sort());
  for(const {crop,labels,pixels,captionPixels} of saved){
    assert.deepEqual(inspect(gallery+crop+'.png'),{
      card:labels!==null,pixels,...(captionPixels===undefined?{}:{captionPixels})
    },crop);
  }
  for(const {labels,pixels,event} of rows){
    if(labels===null)assert.deepEqual(pixels,[0,0],event);
    else for(const [i,value] of labels.entries()){
      // Compare integral pixels. A blended edge is absent from the exact-color count.
      const expected=Math.round(402*value/100);
      assert.ok(pixels[i]===expected||pixels[i]===expected-1,event+' at '+value);
    }
  }
  assert.deepEqual(row('zero').labels,[0,0]);
  assert.deepEqual(row('full').pixels,[401,401]);
  assert.deepEqual(row('equal').pixels,[88,88]);
  assert.equal(row('invalid').labels,null);
});

test('the measured order, invalid messages and display lifecycle stay distinct',()=>{
  assert.deepEqual(row('pair').labels,[17,83]);
  assert.deepEqual(row('before-resend').labels,[17,83]);
  assert.deepEqual(row('after-resend').labels,[92,6]);
  assert.deepEqual(row('halfway').labels,[0,6]);
  assert.deepEqual(row('boundary').labels,[0,100]);
  for(const crop of ['caption-ko','after-caption','still-visible','caption-en','restored'])
    assert.deepEqual(row(crop).labels,[9,74]);
  assert.ok(row('caption-ko').captionPixels>0&&row('caption-en').captionPixels>0);
  assert.equal(row('after-caption').captionPixels,0);
  assert.ok(row('ordinary').captionPixels>0&&row('ordinary').labels===null);
  assert.equal(row('rejoin').labels,null);
  const state=event=>rows.find(r=>r.event===event).labels;
  for(const event of ['TW:7|','TW:7|8|3','TW:000|5','TW:37|x','TW:37|3.5',
    'TW:7|9~bad TW:7|9','TW:7|009','TW:7|-1','TW:off','F1 off','JSON UI reload'])
    assert.equal(state(event),null,event);
  for(const event of ['title @s clear','title @s reset'])assert.deepEqual(state(event),[7,98]);
  assert.deepEqual(state('F1 on'),[9,74]);
});

test('both languages share the measured commands, decoder and trial record',()=>{
  const readme=read('trials/addon-runtime/twin/README.md');
  for(const file of readdirSync(gallery))assert.ok(readme.includes('/'+file+')'),file);
  for(const key of ['Twin','TwinCaption'])assert.ok(readme.includes(example(key).trim()));
  for(const root of ['docs/','i18n/en/docusaurus-plugin-content-docs/current/']){
    const article=read(root+'json-ui/screen-hosts-and-data.mdx');
    assert.ok(article.includes('### Twin')&&article.includes('/results/twin.json'));
    for(const key of ['Twin','TwinCaption','TwinParse'])assert.ok(article.includes('<'+key+' />'));
    assert.ok(read(root+'json-ui/community-reports-hud-and-expressions.mdx')
      .includes('screen-hosts-and-data.mdx#twin'));
  }
});
