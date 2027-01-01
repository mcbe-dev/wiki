import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {test} from 'node:test';
import {unzipSync} from 'fflate';
import {badge,chat,chatPath,generate,longPrefix,quiet} from '../trials/addon-runtime/veil/build.mjs';
import {shirtPixels} from '../trials/addon-runtime/veil/measure.mjs';

const data=JSON.parse(readFileSync('trials/addon-runtime/results/veil.json'));
const gallery='static/img/rendering/veil/';
const row=(rows,id)=>rows.find(([name])=>name===id);

test('each standalone archive has the two measured UI patches, two translations and no BP',t=>{
  const dir=mkdtempSync(join(tmpdir(),'veil-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  for(const [mode,name,ui] of [['quiet','Veil',quiet],['badge','VeilBadge',badge]]){
    const folder=join(dir,mode);
    generate(folder,mode);
    const files=unzipSync(readFileSync(join(folder,name+'.mcpack')));
    assert.deepEqual(Object.keys(files).sort(),['manifest.json','texts/en_US.lang','texts/ko_KR.lang',
      'texts/languages.json','ui/chat_screen.json','ui/hud_screen.json']);
    for(const [file,bytes] of Object.entries(files)){
      assert.deepEqual(Buffer.from(bytes),readFileSync(join(folder,'resource_packs/veil',file)));
    }
    const asText=name=>Buffer.from(files[name]).toString('utf8');
    const {header,modules}=JSON.parse(asText('manifest.json'));
    assert.deepEqual(header.min_engine_version,[1,26,70]);
    assert.deepEqual(modules.map(r=>r.type),['resources']);
    assert.deepEqual(JSON.parse(readFileSync(join(folder,'world_behavior_packs.json'))),[]);
    assert.deepEqual(JSON.parse(readFileSync(join(folder,'world_resource_packs.json'))),
      [{pack_id:header.uuid,version:header.version}]);
    assert.deepEqual(JSON.parse(asText('ui/hud_screen.json')),ui);
    assert.deepEqual(JSON.parse(asText('ui/chat_screen.json')),chat);
    assert.deepEqual(JSON.parse(asText('texts/languages.json')),['en_US','ko_KR']);
    assert.equal(asText('texts/en_US.lang'),'veil.hidden=Coordinates hidden\n');
    assert.equal(asText('texts/ko_KR.lang'),'veil.hidden=좌표 숨김\n');
  }
  for(const mode of ['stress','stress-badge']){
    const folder=join(dir,mode);
    generate(folder,mode);
    assert.ok(!readdirSync(folder).some(n=>n.endsWith('.mcpack')));
    const pack=join(folder,'resource_packs/veil');
    assert.equal(readdirSync(pack).includes('ui'),mode==='stress-badge');
    assert.ok(readFileSync(join(pack,'texts/en_US.lang'),'utf8').includes('map.position='+longPrefix+' %s, %s, %s'));
  }
  assert.equal(longPrefix.length,60);
});

test('the shared example matches the two HUD variants and the independent chat label',()=>{
  const source=readFileSync('src/examples/Veil.mdx','utf8').replaceAll('\r','');
  const examples=[...source.matchAll(/^```json title="([^"]+)"\n([\s\S]*?)\n```$/gm)];
  assert.deepEqual(examples.map(m=>m[1]),[
    'Veil.mcpack · ui/hud_screen.json',
    'VeilBadge.mcpack · ui/hud_screen.json',
    'Veil.mcpack · VeilBadge.mcpack · ui/chat_screen.json',
  ]);
  assert.deepEqual(examples.map(m=>JSON.parse(m[2])),[quiet,badge,chat]);
  assert.equal(quiet['root_panel/chat_stack/player_position'].ignored,true);
  assert.deepEqual(Object.keys(badge.player_position),['controls']);
  assert.equal(badge.player_position.controls[0].veil_badge.text,'veil.hidden');
  assert.equal(chat[chatPath].controls[0].veil_chat.text,'veil.hidden');
  assert.doesNotMatch(JSON.stringify([quiet,badge,chat]),/#player_position_text|#coordinates_text|"offset"|"size"/);
});

test('in all four layouts the retained row follows the native position, and omission closes the gap',()=>{
  const {A,B,C}=data.matrix;
  assert.deepEqual([A.length,B.length,C.length],[11,11,11]);
  for(const [suffix,y] of [['Long',206],['01',0],['10',337],['11',132]]){
    const stock=row(A,'A'+suffix),quiet=row(B,'B'+suffix),badge=row(C,'C'+suffix);
    assert.equal(stock[3],y);
    assert.equal(quiet[3],null);
    assert.equal(quiet[7],y);
    assert.equal(badge[3],y);
    assert.equal(badge[4],410);
    assert.equal(badge[5],null);
    assert.equal(badge[6],386);
    assert.deepEqual(stock.slice(7),badge.slice(7));
  }
  for(const suffix of ['Off','10Off']){
    for(const key of ['A','B','C'])assert.deepEqual(row(data.matrix[key],key+suffix).slice(3,7),[null,null,null,null]);
  }
  for(const suffix of ['On','10On'])assert.equal(row(C,'C'+suffix)[4],410);
  assert.ok(B.every(r=>r.slice(3,7).every(x=>x===null)));
  assert.deepEqual(data.commands.map(r=>r[3]),[0,206,null,206]);
});

test('negative, seven-digit, long translation and disabled-pack controls have distinct measurements',()=>{
  assert.deepEqual(data.matrix.A.slice(0,3).map(r=>r[4]),[370,418,684]);
  assert.deepEqual(data.matrix.C.slice(0,3).map(r=>r[4]),[410,410,410]);
  assert.equal(row(data.stress.records,'DLong')[4],1970);
  assert.ok(row(data.stress.records,'DLong')[4]>data.client[0]);
  assert.equal(row(data.stress.records,'ELong')[4],410);
  assert.equal(row(data.korean.rows,'KLong')[4],153);
  assert.equal(row(data.korean.rows,'KSmall')[4],115);
  assert.ok(row(data.korean.rows,'KDisabledLong')[5]>0);
  assert.equal(row(data.korean.rows,'KDisabledLong')[6],null);
  assert.equal(row(data.korean.rows,'KDisabledOff')[3],null);
  assert.deepEqual(row(data.korean.rows,'KRestoredLong').slice(1),row(data.korean.rows,'KLong').slice(1));
});

test('chat has a separate coordinate control even with showcoordinates off',()=>{
  const records=data.chat.records;
  assert.deepEqual(row(records,'AChatOff').slice(1),[null,null,false,false,false]);
  assert.deepEqual(row(records,'ACopyWhileHidden').slice(1),[322,null,true,true,true]);
  assert.equal(row(records,'AChat')[1],635);
  for(const id of ['BChat','CChat','COffChat','EChat']){
    assert.deepEqual(row(records,id).slice(1),[null,386,true,true,true]);
  }
  assert.equal(row(data.korean.chat,'KChat')[1],null);
  assert.ok(row(data.korean.chat,'KDisabledChat')[1]>0);
  assert.deepEqual(row(data.korean.chat,'KRestoredChat').slice(1),row(data.korean.chat,'KChat').slice(1));
});

test('the rendered doll fades while the control and badge remain in place',()=>{
  for(const [active,idle] of [[0,1],[2,3]]){
    const a=data.paperDoll.observations[active],b=data.paperDoll.observations[idle];
    for(const r of [a,b]) assert.equal(shirtPixels(gallery+r.image+'.png',r.box),r.pixels);
    assert.ok(a.pixels>1000);
    assert.equal(b.pixels,0);
    assert.deepEqual(a.actorControl,b.actorControl);
    assert.deepEqual(a.marker,b.marker);
    assert.deepEqual(a.day,b.day);
  }
});

test('the two wiki editions share the code and the record links every retained crop',()=>{
  const readme=readFileSync('trials/addon-runtime/veil/README.md','utf8');
  for(const img of readdirSync(gallery))assert.ok(readme.includes('/'+img+')'),img);
  for(const root of ['docs/','i18n/en/docusaurus-plugin-content-docs/current/']){
    const article=readFileSync(root+'json-ui/screen-hosts-and-data.mdx','utf8');
    assert.ok(article.includes('### Veil')&&article.includes('<Veil />'));
    for(const other of ['community-reports-hud-and-expressions','community-reports-screens']){
      assert.ok(readFileSync(root+'json-ui/'+other+'.mdx','utf8').includes('screen-hosts-and-data.mdx#veil'));
    }
  }
});
