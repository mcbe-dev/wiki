import assert from 'node:assert/strict';
import { mkdtempSync,readFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { capturePixel } from './capture-pixel.mjs';
import { build,choice,files } from '../trials/addon-runtime/windspire/build.mjs';

const read=file=>readFileSync(new URL('../'+file,import.meta.url));
const run=JSON.parse(read('trials/addon-runtime/results/windspire.json'));
const image=(name,w,h)=>capturePixel(read(run.base+name+'.png'),w,h);
const renderer=({rp})=>rp['render_controllers/windspire.json'].render_controllers['controller.render.aw_windspire'];
const model=({rp})=>rp['models/entity/windspire.geo.json']['minecraft:geometry'];
const levels=(d,thresholds=[10,20,30])=>{
  for(const [i,v] of thresholds.entries())if(d<=v)return i;
  return thresholds.length;
};
const palette=p=>{
  const distances=run.palette.map(col=>col.reduce((s,c,i)=>s+(p[i]-c)**2,0));
  assert.ok(Math.min(...distances)<51**2,'Missing indicator '+p);
  return distances.indexOf(Math.min(...distances));
};

test('The windmill archive has one scriptless entity and four compatible geometries',()=>{
  const out=mkdtempSync(join(tmpdir(),'windspire-'));
  try {
    build(out);
    const pair=files(),addon=unzipSync(readFileSync(join(out,'Windspire.mcaddon')));
    assert.deepEqual(Object.keys(addon).sort(),['WindspireBP.mcpack','WindspireRP.mcpack']);
    for(const side of ['bp','rp']){
      const source=pair[side],deployed=unzipSync(addon['Windspire'+side.toUpperCase()+'.mcpack']);
      assert.deepEqual(Object.keys(source).sort(),Object.keys(deployed).sort());
      for(const [file,original] of Object.entries(source)){
        assert.doesNotMatch(file,/^(?:scripts|ui)\/|player\.entity/);
        const b=Buffer.from(deployed[file]);
        if(original instanceof Uint8Array)assert.deepEqual(b,Buffer.from(original));
        else if(typeof original==='string')assert.equal(b.toString(),original);
        else assert.deepEqual(JSON.parse(b),original);
      }
    }
    assert.deepEqual(pair.bp['manifest.json'].dependencies,[{uuid:pair.rp['manifest.json'].header.uuid,version:[1,0,0]}]);
    const entity=pair.bp['entities/windspire.json']['minecraft:entity'];
    const client=pair.rp['entity/windspire.entity.json']['minecraft:client_entity'].description;
    assert.equal(entity.description.identifier,'aw:windspire');
    assert.equal(entity.description.identifier,client.identifier);
    const rc=renderer(pair);
    const names=['near','middle','far','outline'];
    assert.equal(choice,'q.lod_index(10,20,30)');
    assert.equal(rc.geometry,'Array.aw_mill['+choice+']');
    assert.deepEqual(rc.arrays.geometries['Array.aw_mill'],names.map(n=>'Geometry.'+n));
    assert.deepEqual(names.map(n=>client.geometry[n]),model(pair).map(g=>g.description.identifier));
    assert.deepEqual(model(pair).map(g=>g.bones.flatMap(b=>b.cubes??[]).length),run.geometryCubes);
    assert.deepEqual(run.geometryCubes,[157,68,29,14]);
    for(const g of model(pair)){
      assert.deepEqual(g.bones.map(b=>b.name),['root','mast','rotor','hub']);
      assert.deepEqual(g.bones.find(b=>b.name==='rotor').pivot,[0,0,0]);
    }
    assert.deepEqual(client.scripts.animate,['spin']);
    const spin=pair.rp['animations/windspire.animation.json'].animations[client.animations.spin];
    assert.equal(spin.bones.rotor.rotation[2],'q.life_time * 22');
    const example=read('src/examples/Windspire.mdx').toString().split('```json')[1].split('```')[0];
    assert.deepEqual(JSON.parse(example),pair.rp['render_controllers/windspire.json']);
  }finally{
    rmSync(out,{recursive:true,force:true});
  }
});

test('The diagnostic variant marks each model and the three independent reference cells',()=>{
  const lab=files(true),rc=renderer(lab);
  assert.equal(lab.bp['manifest.json'].dependencies[1].version,'2.12.0');
  assert.equal(rc.geometry,renderer(files()).geometry);
  assert.equal(rc.part_visibility.length,12);
  const cells=Object.assign({},...rc.part_visibility);
  for(let i=0;i<4;i++){
    const members=model(lab)[i].bones;
    assert.equal(members.find(b=>b.name==='hub').cubes[2].uv.north.uv[0],8*(12+i));
    for(const j of [0,1,2]){
      const c='cell'+j+'_'+i;
      assert.equal(members.find(b=>b.name===c).cubes[0].uv.north.uv[0],8*(12+i));
      assert.ok(cells[c].endsWith(' == '+i));
    }
    assert.match(cells['cell0_'+i],/q\.distance_from_camera <= 10.*<= 20.*<= 30/);
    assert.match(cells['cell1_'+i],/q\.lod_index\(20,10,30\)/);
    assert.match(cells['cell2_'+i],/q\.lod_index\(10,10,30\)/);
  }
});

test('Lab camera follows the entity root with independent pitch and an explicit reset',()=>{
  let handler,camera,cleared=false;
  class Player {}
  const system={afterEvents:{scriptEventReceive:{subscribe:cb=>{handler=cb;}}}};
  const code=files(true).bp['scripts/lab.js'].toString().replace(/^import .*$/m,'');
  runInNewContext(code,{system,Player});
  const p=Object.assign(new Player(),{
    dimension:{getEntities:()=>[{location:{x:17,y:21,z:23}}]},location:{x:-12,y:85,z:99},
    camera:{setCamera:(kind,c)=>{assert.equal(kind,'minecraft:free');camera=c;},clear:()=>{cleared=true;}}
  });
  const emit=message=>handler({sourceEntity:p,id:'windspire:camera',message});
  emit('8 6');
  assert.deepEqual({...camera.location},{x:17,y:27,z:15});
  assert.ok(Math.abs(camera.rotation.x-36.869898)<1e-5);
  emit('10.01');
  assert.equal(camera.location.z,23-10.01);
  assert.equal(camera.rotation.x,0);
  emit('invalid 7');
  assert.equal(camera.location.z,23-10.01);
  emit('clear');
  assert.ok(cleared);
});

test('Recorded hub and cell pixels match all four threshold rules in 42 visible frames',()=>{
  const seen=[];
  for(const [name,[back,up,y,tier,spacing,cy,...cells]] of Object.entries(run.observations)){
    const pixel=image(name,800,431);
    if(y===null){
      assert.ok([80,92].includes(back));
      assert.deepEqual(pixel(400,215),[170,209,254]);
      continue;
    }
    const d=Math.hypot(back,up);
    assert.equal(palette(pixel(400,y)),tier,name);
    assert.equal(tier,levels(d),name);
    assert.deepEqual([-1,0,1].map(side=>palette(pixel(400+side*spacing,cy))),cells,name);
    assert.deepEqual(cells,[levels(d,[10,10,30]),levels(d,[20,10,30]),levels(d)],name);
    seen.push(d);
  }
  assert.equal(seen.length,42);
  assert.equal(Object.keys(run.observations).length,44);
  for(const d of [10,20,30]){
    assert.equal(seen.filter(v=>v===d).length,3);
    assert.ok(seen.includes(d-.01)&&seen.includes(d+.01));
  }
  assert.deepEqual(run.observations.lo3.slice(-3),[2,0,1]);
});

test('Production screenshots cover every transition and moving the player alone',()=>{
  const frames=run.releaseFrames;
  assert.equal(Object.keys(frames).length,9);
  for(const [name,[back,,tier,y,hex]] of Object.entries(frames)){
    const pixel=image(name,960,531);
    assert.equal(Buffer.from(pixel(480,y)).toString('hex'),hex,name);
    assert.equal(levels(back),tier,name);
  }
  for(const name of ['prod10','prod20','prod30']){
    const [d,p,k,y,rgb]=frames[name],other=frames[name+'01'];
    assert.deepEqual(other.slice(0,4),[d+.01,p,k+1,y]);
    assert.notEqual(other[4],rgb);
  }
  assert.notDeepEqual(frames.prod8[1],frames.prodMove[1]);
  assert.equal(frames.prod8[0],frames.prodMove[0]);
  assert.deepEqual(frames.prod8.slice(2),frames.prodMove.slice(2));
  assert.equal(frames.prod33[2],3);
});
