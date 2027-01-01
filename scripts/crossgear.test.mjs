import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync,mkdtempSync,readFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { capturePixel } from './capture-pixel.mjs';
import { build,files } from '../trials/addon-runtime/crossgear/build.mjs';

const read=file=>readFileSync(new URL('../'+file,import.meta.url));
const run=JSON.parse(read('trials/addon-runtime/results/crossgear.json'));
const telemetry=JSON.parse(read('trials/addon-runtime/results/tachplate.json'));
const pixel=(record,stem)=>capturePixel(read(record.base+stem+'.png'),960,531);

test('Only the two playable packs ship, with the tested driver and a synced gear',()=>{
  const root=mkdtempSync(join(tmpdir(),'crossgear-'));
  try{
    const out=join(root,'release'),lab=join(root,'lab');
    build(out);
    build(lab,true);
    assert.throws(()=>build(out),/new output directory/);
    const addon=unzipSync(readFileSync(join(out,run.releasePackage)));
    assert.deepEqual(Object.keys(addon).sort(),['CrossgearBP.mcpack','CrossgearRP.mcpack']);
    assert.equal(existsSync(join(lab,run.releasePackage)),false);
    const pair=files();
    for(const side of ['bp','rp']){
      const source=pair[side],deployed=unzipSync(addon['Crossgear'+side.toUpperCase()+'.mcpack']);
      assert.deepEqual(Object.keys(deployed).sort(),Object.keys(source).sort());
      assert.equal(Object.keys(deployed).length,run.release.files[side]);
      for(const [file,data] of Object.entries(source)){
        assert.doesNotMatch(file,/probe|tachplate|player\.entity|^ui\//);
        const bytes=Buffer.from(deployed[file]);
        if(data instanceof Uint8Array)assert.deepEqual(bytes,Buffer.from(data));
        else if(typeof data==='string')assert.equal(bytes.toString(),data);
        else assert.deepEqual(JSON.parse(bytes),data);
      }
    }
    const {bp,rp}=pair;
    assert.equal(createHash('sha256').update(bp['scripts/drive.js']).digest('hex'),run.driveSha256.w);
    assert.doesNotMatch(bp['scripts/drive.js'],/teleport|applyImpulse|runCommand/);
    assert.equal(bp['manifest.json'].modules[1].entry,'scripts/drive.js');
    assert.deepEqual(bp['manifest.json'].dependencies,[{uuid:rp['manifest.json'].header.uuid,version:[1,0,0]},
      {module_name:'@minecraft/server',version:'2.12.0'}]);
    assert.deepEqual(bp['items/ratchet.json']['minecraft:item'].components['aw:ratchet'],{});
    const {description,components}=bp['entities/crossgear.json']['minecraft:entity'];
    assert.equal(description.identifier,'aw:crossgear');
    assert.deepEqual(description.properties['aw:gear'],{type:'int',range:[1,3],default:1,client_sync:true});
    assert.deepEqual(components['minecraft:movement'],{value:.11,max:.45});
    assert.deepEqual(components['minecraft:input_ground_controlled'],{});
    assert.equal(components['minecraft:rideable'].seat_count,1);
    assert.ok(!('minecraft:pushable' in components));
    const rc=rp['render_controllers/crossgear.json'].render_controllers['controller.render.aw_crossgear'];
    assert.deepEqual(rc.part_visibility,[1,2,3].map(i=>({['gear'+i]:"q.property('aw:gear') == "+i})));
    for(const locale of ['ko_KR','en_US'])assert.match(rp['texts/'+locale+'.lang'],/^action\.crossgear\.out=.+/m);
  }finally{
    rmSync(root,{recursive:true,force:true});
  }
});

// Mimic delayed entity-property reads while keeping the movement field current.
function driver(){
  let refresh,press,latched=1,requested=1,vehicle;
  const hud=[];
  const motor={currentValue:.11,setCurrentValue(n){this.currentValue=n;return true}};
  const cart={id:'one',typeId:'aw:crossgear',isValid:true,location:{x:0,y:0,z:0},
    getProperty:()=>latched,setProperty:(_,n)=>{requested=n},getComponent:k=>k==='minecraft:movement'?motor:undefined};
  const player={id:'pilot',getComponent:k=>k==='minecraft:riding'?{entityRidingOn:vehicle}:undefined,
    onScreenDisplay:{setActionBar:m=>hud.push(m)}};
  const system={currentTick:0,runInterval(fn,period){assert.equal(period,4);refresh=fn},
    beforeEvents:{startup:{subscribe(fn){fn({itemComponentRegistry:{
      registerCustomComponent(id,c){assert.equal(id,'aw:ratchet');press=()=>c.onUse({source:player})}
    }})}}}};
  const context={system,world:{getAllPlayers:()=>[player]}};
  runInNewContext(files().bp['scripts/drive.js'].replace(/^import .*$/m,'').replaceAll('export ',''),context);
  function step(next,z=0){
    vehicle=next;
    latched=requested;
    cart.location={x:0,y:0,z};
    system.currentTick+=4;
    refresh();
  }
  return {cart,motor,hud,press,step,context};
}

test('Speed and cooldown gates include equality, Down requires a sustained low speed',()=>{
  const {horizontalSpeed:v,requestGear:g}=driver().context;
  const origin={x:0,y:0,z:0};
  assert.equal(v(origin,{x:0,y:12,z:0},4),0);
  assert.equal(v(origin,{x:.6,y:12,z:.8},4),5);
  for(const dt of [0,1,11])assert.equal(v(origin,{x:1,y:0,z:0},dt),0);
  for(const [gear,up] of [[1,1.7],[2,3.4]]){
    assert.equal(g(gear,up,7,0,true),gear);
    assert.equal(g(gear,up-.001,8,0,true),gear);
    assert.equal(g(gear,up,8,0,true),gear+1);
  }
  assert.equal(g(3,17,8,0,true),3);
  for(const [gear,down] of [[3,2.7],[2,1.1]]){
    assert.equal(g(gear,down,8,8,false),gear);
    assert.equal(g(gear,0,8,7,false),gear);
    assert.equal(g(gear,0,7,8,false),gear);
    assert.equal(g(gear,down-.001,8,8,false),gear-1);
  }
});

test('Only a mounted Crossgear rider shifts, and the HUD updates before property readback',()=>{
  const {cart:c,motor:m,hud,press,step}=driver();
  step(undefined);press();
  step({...c,typeId:'minecraft:pig'});press();
  assert.deepEqual(hud,[]);
  step(c);step(c);step(c);press();
  assert.equal(m.currentValue,.11);
  step(c,1);press();press();
  assert.equal(m.currentValue,.2);
  assert.equal(c.getProperty(),1);
  assert.match(hud.at(-1),/G§f2.*§7↑/);
  step(c,2);press();
  assert.equal(m.currentValue,.2);
  assert.equal(c.getProperty(),2);
  step(c,3);press();
  assert.equal(m.currentValue,.34);
  assert.match(hud.at(-1),/G§f3.*MAX/);
  step(c,3);step(c,3);
  assert.equal(m.currentValue,.2);
  step(undefined);press();
  assert.equal(m.currentValue,.11);
  assert.equal(hud.at(-1).translate,'action.crossgear.out');
  step(c,4);
  assert.equal(c.getProperty(),1);
  assert.match(hud.at(-1),/G§f1.*0\.0/);
});

test('Five local drives reproduce fifteen speed intervals and ten delayed property updates',()=>{
  let shifts=0,plateaus=0;
  for(const [name,rows] of Object.entries(run.drives)){
    assert.deepEqual(rows[0].slice(1),['init',.11,.11,0,.45]);
    assert.deepEqual(rows[1].slice(1),['mount',true]);
    const drive=rows.filter(r=>r[1]==='drive');
    for(const [i,row] of drive.entries())if(i)assert.equal(row[0]-drive[i-1][0],2);
    const motor=[0,.11,.2,.34];
    for(const [from,to,g,current,delta,v] of run.segments[name]){
      const full=drive.filter(r=>r[3]===g&&r[12]===1&&r[7]<60);
      assert.equal(from,full[0][0]+12);
      assert.equal(to,full.at(-1)[0]);
      assert.equal(current,motor[g]);
      const a=full.find(row=>row[0]===from),b=full.at(-1);
      const displacement=Math.hypot(a[5]-b[5],a[7]-b[7]);
      assert.ok(Math.abs(displacement-delta)<.0001);
      assert.ok(Math.abs(20*displacement/(to-from)-v)<.0001);
      assert.ok(Math.abs(v-[0,4.8458,8.8105,14.9778][g])<.0002);
      plateaus++;
    }
    for(const [tick,,aboard,g,movement] of rows.filter(r=>r[1]==='use')){
      assert.equal(aboard,1);
      if(movement===motor[g])continue;
      assert.equal(movement,motor[g+1]);
      const next=drive.find(r=>r[0]>tick);
      assert.ok(next[0]-tick<=2);
      assert.deepEqual(next.slice(3,5),[g+1,movement]);
      shifts++;
    }
  }
  assert.deepEqual([plateaus,shifts],[15,10]);
  const {uWall,uCoast,uThird}=run.drives;
  const blocked=uWall.filter(r=>[26328,26336,26383].includes(r[0]));
  assert.deepEqual(blocked.map(r=>[r[1],r[3],r[7],r[12]]),[
    ['drive',2,61.175,1],['drive',1,61.175,1],['use',1,61.175,1]]);
  assert.deepEqual(uCoast.filter(r=>r[1]==='use').map(r=>r[4]),[.11,.2,.34,.34,.11]);
  assert.deepEqual(uThird.filter(r=>[27263,27265].includes(r[0])).map(r=>r.slice(2,5)),[[0,3,.11],[0,1,.11]]);
});

test('The final release shows all three rear indicators and the blocked wall',()=>{
  const colors=[null,[491,434,([r,g,b])=>r<50&&g>160&&b>100],
    [480,428,([r,g,b])=>r>170&&g>120&&b<75],[480,428,([r,g,b])=>r<110&&g>120&&b>175]];
  for(const [stem,gear] of run.release.forward){
    const [x,y,check]=colors[gear];
    assert.ok(check(pixel(run,stem)(x,y)),stem);
  }
  for(const [stem] of run.release.wallRun.slice(-2)){
    const [r,g,b]=pixel(run,stem)(250,180);
    assert.ok(r>80&&g<60&&b<60);
  }
  for(const stem of Object.values(run.frames).flat())assert.ok(read(run.base+stem+'.png').length>1024);
});

test('The RP evaluates all three quantities in one pass, before rounding to tenths',()=>{
  const {bp,rp}=files(true);
  assert.equal(bp['manifest.json'].modules[1].entry,'scripts/probe.js');
  const entity=bp['entities/tachplate.json']['minecraft:entity'];
  assert.equal(entity.components['minecraft:physics'].has_gravity,false);
  const client=rp['entity/tachplate.entity.json']['minecraft:client_entity'].description;
  const example=read('src/examples/Tachplate.mdx').toString().split('```json')[1].split('```')[0];
  assert.deepEqual(client.scripts.pre_animation.slice(0,3),JSON.parse(example).scripts.pre_animation);
  const rc=rp['render_controllers/tachplate.json'].render_controllers['controller.render.aw_tachplate'];
  assert.equal(rc.part_visibility.length,91);
  for(const trial of telemetry.runs){
    assert.deepEqual(trial.samples[1].slice(-3),trial.impulse);
    for(const name of trial.capture)assert.ok(name in telemetry.readings||name in telemetry.excluded);
  }
});

// Reconstruct the displayed numbers independently from the colored seven-segment geometry.
function color([r,g,b]){
  if(r>140&&g>100&&b<85)return 0;
  if(r>140&&g<100&&b<130)return 1;
  if(r<70&&g>135&&b>80)return 2;
}
function decode(stem,markers){
  const p=pixel(telemetry,stem),unit=(markers[2][1]-markers[0][1])/32;
  const codes=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
  const segments=[[0,2],[-1,1],[-1,-1],[0,-2],[1,-1],[1,1],[0,0]];
  return markers.map(([x,y],index)=>{
    assert.equal(color(p(x,y)),index);
    let value=0;
    for(const place of [11,0,-11]){
      let active='';
      for(const [i,[a,b]] of segments.entries()){
        const rgb=p(Math.round(x+(21.2-place-a*2.4)*unit),Math.round(y-b*2.4*unit));
        if(color(rgb)===index)active+='abcdefg'[i];
      }
      assert.ok(codes.includes(active),stem+' '+active);
      value=value*10+codes.indexOf(active);
    }
    const sign=index===1&&color(p(Math.round(x+3.7*unit),y))===1?-1:1;
    return sign*value/10;
  });
}
test('Sixteen complete boards include vertical-only and diagonal motion, with one cropped frame held out',()=>{
  assert.equal(Object.keys(telemetry.readings).length,16);
  assert.deepEqual(Object.keys(telemetry.excluded),['tachOblique3']);
  for(const [stem,[markers,values]] of Object.entries(telemetry.readings)){
    assert.deepEqual(decode(stem,markers),values,stem);
    const [g,y,h]=values;
    // Each independently rounded component lies within ±0.05 of the unrounded value.
    assert.ok(Math.abs(g*g-y*y-h*h)<=.1*(g+Math.abs(y)+h)+.0075,stem);
  }
  assert.deepEqual(telemetry.readings.tachAgain0[1],[4,4,0]);
  assert.deepEqual(telemetry.readings.tachMinus[1],[4,-4,0]);
  assert.deepEqual(telemetry.readings.tachDiag[1],[5,4,3]);
  assert.deepEqual(telemetry.readings.tachS[1],[6,5.3,2.7]);
});
