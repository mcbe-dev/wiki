import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync,mkdtempSync,readdirSync,readFileSync,realpathSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname,join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { capturePixel } from './capture-pixel.mjs';
import { build,packs,progress } from '../trials/addon-runtime/giltwing/build.mjs';

const path=file=>new URL('../'+file,import.meta.url);
const read=file=>readFileSync(path(file));
const sample=JSON.parse(read('trials/addon-runtime/results/giltwing.json'));
const hash=blob=>createHash('sha256').update(blob).digest('hex');
const main=packs();
const flags=main.bp['entities/giltwing.json']['minecraft:entity'];
const geometry=main.rp['models/entity/giltwing.geo.json']['minecraft:geometry'][0];
const animation=main.rp['animations/giltwing.animation.json'].animations['animation.aw_giltwing.hinge'];

test('Bright brass shading cannot wrap the red channel',()=>{
  const raw=packs().rp['textures/entity/giltwing.png'];
  const sample=capturePixel(Buffer.from(raw),128,64);
  for(let y=32;y<48;y++)for(let x=64;x<96;x++){
    const [r,g,b]=sample(x,y);
    assert.ok(r>=245&&r>=g&&g>b,'brass at '+[x,y]+' = '+[r,g,b]);
  }
});

test('The bilingual example uses the measured handlers and both halves of the animation',()=>{
  const mdx=read('src/examples/Giltwing.mdx').toString().replaceAll('\r\n','\n');
  const [bp,client,hinge]=[...mdx.matchAll(/```json\n([\s\S]*?)\n```/g)].map(m=>JSON.parse(m[1]));
  assert.deepEqual(bp.description,flags.description);
  assert.deepEqual(bp.components['minecraft:inventory'],flags.components['minecraft:inventory']);
  assert.equal(mdx.match(/```js\n([\s\S]*?)\n```/)[1],main.bp['scripts/main.js'].split("import './title.js'")[0].trimEnd());
  const fields=main.rp['entity/giltwing.entity.json']['minecraft:client_entity'].description;
  assert.deepEqual(client,{animations:fields.animations,scripts:fields.scripts});
  assert.deepEqual(hinge,main.rp['animations/giltwing.animation.json']);
});

test('The default build packages only the tested pair with one real inventory',()=>{
  const tmp=realpathSync(tmpdir()),dir=mkdtempSync(join(tmp,'giltwing-'));
  try{
    const root=join(dir,'public'),lab=join(dir,'lab');
    build(root);
    build(lab,true);
    assert.throws(()=>build(root),/new output/);
    const bytes=readFileSync(join(root,'Giltwing.mcaddon'));
    assert.equal(hash(bytes),sample.release.archiveSha256);
    const archive=unzipSync(bytes);
    assert.deepEqual(Object.keys(archive).sort(),['GiltwingBP.mcpack','GiltwingRP.mcpack']);
    assert.equal(existsSync(join(lab,'Giltwing.mcaddon')),false);
    for(const [group,kind] of [['behavior_packs','BP'],['resource_packs','RP']]){
      const embedded=unzipSync(archive['Giltwing'+kind+'.mcpack']);
      assert.deepEqual(Object.keys(embedded).sort(),Object.keys(main[kind.toLowerCase()]).sort());
      assert.equal(Object.keys(embedded).length,sample.release.files[kind]);
      for(const [name,data] of Object.entries(embedded)){
        assert.doesNotMatch(name,/lab|giltwing_lock|^ui\//);
        assert.deepEqual(Buffer.from(data),readFileSync(join(root,group,'giltwing',name)));
      }
    }
    for(const [target,record] of [[root,sample.release],[lab,sample.lab]]){
      assert.equal(hash(readFileSync(join(target,'behavior_packs/giltwing/scripts/main.js'))),record.mainSha256);
      assert.equal(hash(readFileSync(join(target,'resource_packs/giltwing/models/entity/giltwing.geo.json'))),record.modelSha256);
    }
  }finally{
    assert.equal(dirname(realpathSync(dir)),tmp);
    rmSync(dir,{recursive:true,force:true});
  }
  assert.deepEqual(flags.components['minecraft:inventory'],{
    inventory_size:27,container_type:'container',can_be_siphoned_from:false,private:false
  });
  assert.deepEqual(flags.description.properties['aw:lid_open'],{type:'bool',default:false,client_sync:true});
  assert.ok(!flags.components['minecraft:interact']&&!flags.components['minecraft:is_chested']);
  assert.equal(main.bp['manifest.json'].dependencies[0].uuid,main.rp['manifest.json'].header.uuid);
  assert.equal(main.bp['manifest.json'].dependencies[1].version,'2.12.0');
  for(const name of ['main','title']){
    assert.doesNotMatch(main.bp['scripts/'+name+'.js'],/camera|runCommand|teleport|setItem|scriptEventReceive|setGameMode|system\.run|playerInteract/);
  }
});

function handlers(){
  const events={};
  const afterEvents={};
  for(const name of ['entityContainerOpened','entityContainerClosed','entityRemove','playerLeave','entitySpawn']){
    afterEvents[name]={subscribe:f=>{events[name]=f;}};
  }
  for(const file of ['main','title']){
    const code=main.bp['scripts/'+file+'.js'].replace(/^import .*$/gm,'');
    runInNewContext(code,{world:{afterEvents}});
  }
  return events;
}

test('The handlers track viewers per chest without changing the inventory or consulting a stale property',()=>{
  const writes=[],e=handlers();
  const box=id=>({typeId:'aw:giltwing',isValid:true,id,setProperty:(key,value)=>writes.push([id,key,value])});
  const a=box('a'),b=box('b');
  const p={typeId:'minecraft:player',id:'p'},q={...p,id:'q'};
  const open=(entity,viewer)=>e.entityContainerOpened({entity,openSource:{entity:viewer}});
  const close=(entity,viewer)=>e.entityContainerClosed({entity,closeSource:{entity:viewer}});
  open(a,undefined);
  open(a,{typeId:'minecraft:hopper'});
  open({...a,typeId:'minecraft:donkey'},p);
  open({...b,isValid:false},p);
  close(a,p);
  assert.deepEqual(writes,[]);
  open(a,p);
  open(a,p);
  open(a,q);
  open(b,p);
  close(a,p);
  close(a,p);
  close(b,q);
  assert.deepEqual(writes,[['a','aw:lid_open',true],['b','aw:lid_open',true]]);
  e.playerLeave({playerId:'p'});
  close(a,q);
  assert.deepEqual(writes.slice(2),[['b','aw:lid_open',false],['a','aw:lid_open',false]]);
  open(a,p);
  close(a,p);
  open(a,p);
  e.entityRemove({removedEntityId:a.id});
  e.playerLeave({playerId:p.id});
  assert.deepEqual(writes.slice(4).map(v=>v[2]),[true,false,true]);
  e.entitySpawn({entity:a});
  b.nameTag='Provisions';
  e.entitySpawn({entity:b});
  assert.deepEqual([a.nameTag,b.nameTag],['Giltwing','Provisions']);
});

test('The lid, clasp and frame step remain continuous when an opening reverses',()=>{
  const [base,lid,clasp]=geometry.bones;
  assert.deepEqual(geometry.bones.map(b=>b.name),['case','lid','clasp']);
  assert.deepEqual([lid.parent,clasp.parent],[base.name,lid.name]);
  assert.deepEqual(lid.pivot,[0,10.94,7.77]);
  assert.deepEqual(clasp.pivot,[0,12.96,-8.28]);
  assert.equal(animation.bones.lid.rotation[0],'-102 * v.gw_e');
  assert.equal(animation.bones.clasp.rotation[0],'-24 * math.clamp(v.gw_p * 4, 0, 1)');
  const client=main.rp['entity/giltwing.entity.json']['minecraft:client_entity'].description;
  assert.deepEqual(client.scripts,{pre_animation:progress,animate:['hinge']});
  const lab=packs(true);
  const controller=lab.rp['render_controllers/giltwing.json'].render_controllers['controller.render.aw_giltwing'];
  assert.deepEqual(controller.part_visibility,[{mark:'q.is_chested'},{event:"q.property('aw:lid_open')"}]);
  const v={},math={min:Math.min,clamp:(n,lo,hi)=>Math.max(lo,Math.min(n,hi))};
  const frame=(open,dt=.05)=>{
    const q={property:key=>{assert.equal(key,'aw:lid_open');return open;},delta_time:dt};
    runInNewContext(progress.join('\n'),{v,math,q});
    return v.gw_e;
  };
  assert.equal(frame(false),0);
  frame(true,.9);
  assert.equal(v.gw_p,.125);
  frame(true);
  frame(true);
  assert.equal(frame(true),.5);
  const partial=frame(false);
  assert.ok(partial>0&&partial<.5);
  assert.ok(frame(true)>partial&&v.gw_e<.5);
  for(let i=0;i<6;i++)frame(true);
  assert.equal(v.gw_e,1);
  for(let i=0;i<7;i++)frame(false);
  assert.equal(v.gw_e,0);
});

test('The six observed lab sessions changed the property by the next scheduled server read',()=>{
  const samples=[...sample.lab.samples,...sample.lab.rejoin.samples];
  const events=samples.filter(([,kind])=>kind==='open'||kind==='close');
  assert.equal(events.length,12);
  for(const [i,[tick,kind,target,player,previous]] of events.entries()){
    assert.equal(kind,i%2?'close':'open');
    assert.equal(target,'public');
    assert.equal(player,'minecraft:player');
    assert.equal(previous,kind==='close');
    for(const offset of [1,2]){
      const row=samples.find(([t,k])=>t===tick+offset&&k===kind+'+'+offset);
      assert.equal(row[4],!previous);
    }
  }
  assert.deepEqual(samples.filter(row=>row[2]==='private').map(r=>r[1]),['lock','before']);
  assert.deepEqual(samples.find(r=>r[1]==='denied').slice(0,6),[26365,'denied','public','minecraft:player',false,true]);
  assert.deepEqual(sample.controls.shortTurn.map(t=>samples.find(r=>r[0]===t&&r[1]!=='before'))
    .map(r=>[r[1],r[4]]),[['close',true],['close+1',false],['open',false],['open+1',true],['close+12',true]]);
  assert.deepEqual(sample.lab.rejoin.samples[0].slice(4),[false,false,[[13,'emerald',3]],[]]);
  assert.deepEqual(sample.lab.rejoin.samples.at(-1).slice(4),[false,false,[],[[4,'emerald',3]]]);
});

test('One open packet per observed session and accepted moves in both builds across rejoin',()=>{
  for(const [source,count] of [[sample.lab,5],[sample.release,3]]){
    for(const [run,isReturn] of [[source,false],[source.rejoin,true]]){
      const {ContainerOpen:opens,ContainerClose:closes,ItemStackRequest:out,ItemStackResponse:responses}=run.packets;
      assert.equal(opens.length,isReturn?1:count);
      assert.equal(new Set(opens.map(r=>r[2])).size,opens.length);
      for(const [n,,id,type,pos] of opens){
        assert.deepEqual([type,pos],[0,[0,-60,3]]);
        assert.equal(closes.filter(r=>r[2]===id&&r[0]>n).length,2);
      }
      assert.deepEqual(out.map(r=>r.slice(3)),isReturn?
        [[3,7,13,59,0],[3,59,0,28,4]]:[[3,28,4,59,0],[3,59,0,7,13]]);
      assert.deepEqual(responses.map(r=>r.slice(2)),out.map(r=>[r[2],0]));
    }
  }
});

test('Unedited frames distinguish event and marker lamps, inventory transfer and the moving clasp',()=>{
  const files=[...sample.lab.captures,...sample.release.captures];
  assert.deepEqual(readdirSync(path(sample.base)).sort(),files.map(n=>n+'.png').sort());
  for(const name of files){
    const pixel=capturePixel(read(sample.base+name+'.png'),960,517);
    if(sample.frames[name]){
      const front=['hLock','hDenied'].includes(name);
      for(const [x,y] of front?[[440,295],[516,295]]:[[83,311],[155,318]]){
        const [r,g,b]=pixel(x,y);
        assert.equal(r<20&&g>120&&b>130,sample.frames[name][0],name+' cyan');
      }
      for(const [x,y] of front?[[440,331],[516,331]]:[[92,340],[162,347]]){
        const [r,g,b]=pixel(x,y);
        assert.equal(r>115&&g<90&&b>78&&r>b&&b>g,sample.frames[name][1],name+' pink');
      }
    }
    const emerald=y0=>{
      let count=0;
      for(let y=y0;y<y0+25;y++)for(let x=464;x<496;x++){
        const [r,g,b]=pixel(x,y);
        if(g>105&&g>r*1.5&&g>b*1.1)count++;
      }
      return count>250;
    };
    if(['hStore','hHeld','hReopen','rStoredNear','rShow','rReopen'].includes(name)){
      assert.deepEqual([emerald(175),emerald(382)],[true,false],name);
    }
    if(['hTaken','rTaken','rOpenNear'].includes(name)){
      assert.deepEqual([emerald(175),emerald(382)],[false,true],name);
    }
    const index=['rUnlatched','rGap','rShut'].indexOf(name);
    if(index>=0){
      const inlay=[[525,173],[423,171],[415,300]].map(([x,y])=>{
        const [r,g,b]=pixel(x,y);
        return g>145&&b>120&&r<80;
      });
      assert.deepEqual(inlay,[0,1,2].map(i=>i===index),name);
      const [r,g,b]=pixel(411,351);
      assert.ok(r>125&&g<90&&b<55,name+' fixed wood');
    }
  }
});
