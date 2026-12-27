import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {zipSync,strToU8,zlibSync} from 'fflate';
import {ui} from './ui.mjs';
import {entities} from './entities.mjs';

process.chdir(fileURLToPath(new URL('.',import.meta.url)));
const out='../../build-preview/runtime';
mkdirSync(out,{recursive:true});
const read=p=>readFileSync(p,'utf8').replaceAll('\r','');
const digest=b=>createHash('sha256').update(b).digest('hex');
const uuid=s=>digest('mcbe-runtime-v1/'+s).slice(0,32).replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12})$/,'$1-$2-4$3-8$4-$5');
const json=x=>JSON.stringify(x,null,2)+'\n';
const base=(pack,p)=>JSON.parse(read('../../addons/'+pack+'/'+p));
const rows=read('cases.txt').trim().split('\n').map(l=>l.split('|'));
const groups=Object.groupBy(rows,r=>r[1]);
const sha=[],costVariants=[];
const add=(name,b)=>{if(name.includes('/'))mkdirSync(out+'/'+name.split('/')[0],{recursive:true});writeFileSync(out+'/'+name,b);sha.push(digest(b)+'  '+name)};

// Original four-swatch RGBA artwork. PNG chunks use network byte order.
function png(colors){
  const int=v=>{const b=Buffer.alloc(4);b.writeUInt32BE(v>>>0);return b};
  const chunk=(name,bytes)=>{
    const b=Buffer.concat([Buffer.from(name),bytes]);let c=-1;
    for(const x of b){c^=x;for(let i=0;i<8;i++)c=c&1?(c>>>1)^0xedb88320:c>>>1}
    return Buffer.concat([int(bytes.length),b,int(~c)]);
  };
  const line=[0,...colors.flatMap(c=>Array(16).fill([...c,255]).flat())];
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.from([...int(colors.length*16),...int(16),8,6,0,0,0])),
    chunk('IDAT',zlibSync(Uint8Array.from(Array(16).fill(line).flat()))),chunk('IEND',Buffer.alloc(0))]);
}
function build(group,tag=group,lock=null){
  const files={}, ids=groups[group].map(r=>+r[0]);
  const put=(path,value)=>files[path]=value instanceof Uint8Array?value:strToU8(typeof value==='string'?value:json(value));
  const ver=group==='pad'?[1,1,0]:[1,0,0],id=k=>uuid(tag+'/'+k);
  for(const side of ['bp','rp']){
    const b=side==='bp';
    const manifest={format_version:2,header:{name:'RT '+tag+' '+side,description:'R101-160 v'+ver.join('.')+' | disposable world only',uuid:id(side),version:ver,min_engine_version:[1,26,70]},
      modules:[{type:b?'data':'resources',uuid:id(side+'module'),version:ver}]};
    if(b){
      manifest.modules.push({type:'script',language:'javascript',entry:'scripts/main.js',uuid:id('script'),version:ver});
      manifest.dependencies=[{uuid:id('rp'),version:ver},{module_name:'@minecraft/server',version:'2.12.0'},{module_name:'@minecraft/server-ui',version:'2.4.0'}];
    }
    if(!b&&tag==='cost-switch')manifest.subpacks=costVariants.map(({name},i)=>({folder_name:name,name,memory_tier:i+1}));
    put(side+'/manifest.json',manifest);
  }
  put('bp/scripts/config.js','export const config='+json({tag,group,ids,lock,variants})+';');
  for(const f of ['main','model',group])put('bp/scripts/'+f+'.js',read('runtime/'+f+'.js').replace('./GROUP.js','./'+group+'.js'));
  const item=base('hud-bus','bp/items/hud_bus_test.json');
  item['minecraft:item'].description.identifier='rt:launcher';
  item['minecraft:item'].components['minecraft:display_name'].value='Runtime '+tag;
  item['minecraft:item'].components['minecraft:icon']='rt_launcher';
  put('bp/items/launcher.json',item);
  put('rp/textures/item_texture.json',{resource_pack_name:'rt',texture_name:'atlas.items',texture_data:{rt_launcher:{textures:'textures/rt/icon0'}}});
  const colors=[[235,65,72],[60,219,127],[66,151,255],[255,213,64]];
  colors.forEach((c,i)=>put('rp/textures/rt/icon'+i+'.png',png([c])));
  put('rp/textures/rt/atlas.png',png(colors));
  const shared=(name,p)=>read('../../addons/'+name+'/'+p);
  if(group==='list')put('bp/scripts/data.js',shared('virtual-list','bp/scripts/data.js'));
  if(group==='hud')put('bp/scripts/bus.js',shared('hud-bus','bp/scripts/bus.js'));
  if(tag==='cost-switch'){
    const first=costVariants[0];
    ui({group,tag:'NO SUBPACK',lock:first.lock,put,base});
    for(const v of costVariants)put('rp/subpacks/'+v.name+'/ui/rt.json',v.bytes);
  }else ui({group,tag,lock,put,base});
  if(group==='cost'&&lock)costVariants.push({name:tag,bytes:files['rp/ui/rt.json'],lock});
  if(group==='pad'||group==='render')entities(group,put);
  add(tag+'.mcaddon',zipSync(files,{level:6,mtime:new Date(2020,0,1)}));
}
const variants={101:'ABC',102:'ABC',103:'ABC',104:'ABC',107:'ABC',110:'ABC',111:'ABCDE',114:'ABC',119:'ABC',126:'ABC',140:'ABCDE',143:'ABC',147:'ABC',150:'ABC',152:'ABC'};
for(const group in groups)if(group!=='cost')build(group);
for(const [n] of groups.cost)for(const mode of variants[n]||'AB'){
  for(const size of (+n===111||+n===112?[10,100,300]:[100]))build('cost','cost-'+n+mode+'-'+size,{n:+n,mode,size});
}
build('cost','cost-switch');
build('pad','pad-stack',{n:133,mode:'B'});
build('overlay','overlay-pass',{n:151,mode:'B'});
build('overlay','overlay-pass-repeat',{n:152,mode:'B'});
build('list','list-click',{n:104,mode:'B'});
build('axes','axes-cross',{n:156,mode:'B'});
build('axes','axes-scroll',{n:157,mode:'B'});
const run=(n,m)=>'/scriptevent rt:go '+n+' '+m;
const kit=(g,n,m)=>g==='cost'?'cost-'+n+m+'-100':({'133B':'pad-stack','104B':'list-click','151B':'overlay-pass','152B':'overlay-pass-repeat','152C':'overlay-pass-repeat','156B':'axes-cross','157B':'axes-scroll'}[n+m]||g);
const csv=['id,kit,command,rep,build,device,input,gui,players,condition,status,metric,value,unit,evidence,notes'];
let book='# R101–R160 실측 카드\n\n[실행 준비와 옵션](README.md) · [네이티브 분기](NATIVE.md) · [인수인계](START.md)\n\n예상은 가설이다. A와 B 모두 아직 미실측이다. 명령 뒤 인수는 실행 안내를 따른다.\n';
for(const [n,g,title,a,b,action,metric,expected,native] of rows){
  const commands=[];
  for(const m of variants[n]||'AB'){
    const k=kit(g,n,m);
    commands.push('- '+k+'.mcaddon · `'+run(n,m)+'`');
    for(let rep=1;rep<=3;rep++)csv.push(['R'+n,k,run(n,m),rep,'','','','','','','pending',metric,'','','',''].join(','));
  }
  book+='\n## R'+n+' · '+title+'\n\n'+commands.join('\n')+'\n\n1. A — '+a+'\n2. B — '+b+'\n3. '+action+'\n4. 기록 — '+metric+'\n\n예상 — '+expected+'\n\n네이티브 확인 — [분기 '+native+'](NATIVE.md#'+native.toLowerCase()+')\n';
}
writeFileSync('CASES.md',book);
add('runs.csv','\ufeff'+csv.join('\r\n')+'\r\n');
for(const f of ['README.md','START.md','CASES.md','NATIVE.md','report.mjs','patch.mjs','mapprobe/go.mod','mapprobe/go.sum','mapprobe/patch.go','mapprobe/patch_test.go'])add(f,read(f).replaceAll('](../../','](https://github.com/mcbe-dev/wiki/blob/main/'));
writeFileSync(out+'/SHA256SUMS',sha.join('\n')+'\n');
const quick=sha.map(x=>x.split('  ')[1]).filter(f=>!/^cost-\d/.test(f));
writeFileSync(out+'/quick-kit.zip',zipSync({...Object.fromEntries(quick.map(f=>[f,readFileSync(out+'/'+f)])),SHA256SUMS:strToU8(sha.filter(line=>quick.includes(line.split('  ')[1])).join('\n')+'\n')},{level:0,mtime:new Date(2020,0,1)}));
writeFileSync(out+'/runtime-kit.zip',zipSync(Object.fromEntries([...sha.map(x=>x.split('  ')[1]),'SHA256SUMS'].map(f=>[f,readFileSync(out+'/'+f)])),{level:0,mtime:new Date(2020,0,1)}));
console.log(out,rows.length,'cases',sha.length,'artifacts');
