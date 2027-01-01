import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { directions, heading, legs, live, occupied, plan } from '../trials/addon-runtime/stepcast/path.js';
import { generate } from '../trials/addon-runtime/stepcast/build.mjs';

const read = file => readFileSync(new URL('../'+file,import.meta.url),'utf8');
const {cases,noEventRecorded,excludedBadKeyRequest}=JSON.parse(read('trials/addon-runtime/results/stepcast.json'));
const {falls,faces}=JSON.parse(read('trials/addon-runtime/results/stepcast-heights.json'));
const cell = (id,s={}) => ({typeId:'minecraft:'+id,permutation:{getAllStates:()=>s,getState:k=>s[k]}});
const stairs = (i,n='none')=>cell('oak_stairs',{weirdo_direction:i,upside_down_bit:false,'minecraft:corner':n});
const slab = side=>cell('oak_slab',{'minecraft:vertical_half':side});
const pos = r=>({x:r[1],y:r[2],z:r[3]});
const view = yaw=>({x:-Math.sin(yaw*Math.PI/180),z:Math.cos(yaw*Math.PI/180)});

test('the article separates all sixteen ray surface heights from standing heights',()=>{
  const snippet=read('src/examples/Stepcast.mdx').split('\n').slice(1,-2).join('\n');
  const stepY=Function(snippet+'\nreturn stepY')();
  assert.equal(falls.length,20);
  const regular=falls.filter(r=>r.n>=0 && r.b===false);
  assert.equal(regular.length,16);
  for(const r of regular) {
    const block={...stairs(r.n),x:0,y:64,z:0};
    const result=stepY({face:r.ray[1],block,faceLocation:{y:r.ray[2]}},{x:r.x,z:r.z});
    assert.equal(result.pointY,r.along>0.5?65:64.5);
    assert.equal(result.feetY,r.at[1]);
    assert.equal(r.at[3],1);
    const axis=r.n<2?'x':'z';
    assert.equal(occupied(block,axis,true,true),r.n%2===0);
    assert.equal(occupied(block,axis,true,false),r.n%2===1);
  }
  assert.deepEqual(falls.slice(-4).map(r=>r.at[1]),[65,65,64.5,65]);
});

test('up-facing ray offsets match the absolute fractional part for both signs of Y',()=>{
  assert.equal(faces.length,16);
  assert.deepEqual([...new Set(faces.map(r=>r.at.y))],[64,-20]);
  for(const {id,src,states,at,offset,face} of faces) {
    assert.equal(face,'Up');
    const z=src.z-at.z;
    const height=id==='minecraft:oak_stairs'?(z<0.5?0.5:1):
      states['minecraft:vertical_half']==='bottom'?0.5:1;
    assert.equal(offset.y, Math.abs(height-Math.trunc(height)));
    assert.ok(Math.abs(offset.z-z)<0.000001);
  }
});

function sceneBlocks({n,scene,piece},changed=false) {
  const v=directions[n],desc=scene==='slabdown';
  const slope=/^[ud][0-3]$/.test(scene)||['spruce','brick','uproof','corner'].includes(scene);
  return ({x,y,z})=>{
    const i=x*v.x+z*v.z;
    if((scene==='gap' && i===3 || changed && scene==='remove' && i===4) && y===63) return cell('air');
    if(scene==='bridge' && i===3 && y===63) return slab('top');
    if(y<64)return cell('stone');
    if(slope) {
      if(scene==='uproof' && i===1 && y===66) return cell('stone');
      if(i>=2 && i<=4 && y===62+i)return { ...cell('oak_stairs',piece[1]),typeId:piece[0] };
      if(y<Math.min(i+62,67))return cell('stone');
    }
    if(scene==='insert' && changed && i===4 && y<=66)return cell('orange_concrete');
    if(['reverse','flip','side','top','bottom'].includes(scene)||desc) {
      if(i===2 && y===64) return {...cell('oak_stairs',piece[1]),typeId:piece[0]};
      if(i>2 && y===64) return cell('stone');
    }
    if(i===3) {
      if(scene==='lowarch'&&y===65)return slab('top');
      if(scene==='arch'&&y===66)return slab('bottom');
      if(scene==='roof'&&y===65)return cell('stone');
      if(scene==='block'&&y===64||scene==='wall'&&y<=67)return cell('orange_concrete');
      if(scene==='fence'&&y===64)return cell('oak_fence');
      if(scene==='water'&&y===64)return cell('water');
    }
    return cell('air');
  };
}

test('replay all 427 advances, including cardinal stair runs and the four interruptions',()=>{
  let ticks=0,arrived=0;
  for(const r of Object.values(cases)) {
    if(!r.start)continue;
    const n=heading(view(r.yaw));
    assert.equal(n,r.start[0]);
    const {origin,points,axis}=plan(sceneBlocks(r),pos(r.start[1]),n);
    assert.equal(r.count,r.rows.length);
    let prior=origin;
    for(const [i,row] of r.rows.entries()) {
      ticks++;
      assert.deepEqual(pos(row),points[i]);
      assert.equal(row[0],r.start[1][0]+i+1);
      assert.equal(live(sceneBlocks(r,i>=4),prior,points[i],axis),true);
      const [first]=legs(prior,points[i]);
      assert.ok(Math.abs(points[i].y-prior.y)<=0.5);
      if(prior.y<points[i].y) assert.equal(first[axis],prior[axis]);
      if(prior.y>points[i].y) assert.equal(first.y,prior.y);
      prior=points[i];
    }
    if(r.stop[0]==='arrived') {
      arrived++;
      assert.equal(r.count,24);
      for(const key of ['x','y','z']) assert.ok(Math.abs(pos(r.after)[key]-prior[key])<0.02);
    }
    if(['insert','remove'].includes(r.scene)) {
      assert.throws(()=>live(sceneBlocks(r,true),prior,points[r.count],axis),new RegExp(r.stop[0]));
      assert.ok(prior.z<4);
    }
    assert.equal(r.after[5],20);
    assert.equal(r.hurt,undefined);
  }
  assert.equal(ticks,427);
  assert.equal(arrived,16);
  assert.deepEqual([cases.insert.count,cases.remove.count,cases.slot.count,cases.sneak.count],[12,13,8,10]);
});

test('reject fifteen invalid lanes and exclude missing or invalid inputs',()=>{
  const rejected=Object.values(cases).filter(r=>!r.start);
  assert.equal(rejected.length,15);
  for(const r of rejected){
    assert.equal(r.count,0);
    assert.throws(()=>plan(sceneBlocks(r),pos(r.initial),heading(view(r.yaw))),new RegExp(r.stop[0]),r.scene);
  }
  assert.deepEqual(noEventRecorded.map(r=>r.scene),['wall','sneak']);
  assert.ok(noEventRecorded.every(r=>!r.stop && !r.start));
  assert.equal(excludedBadKeyRequest.stop[0],'arrived');
  assert.throws(()=>plan(()=>undefined,{x:0.5,y:64,z:0.5},0),/unloaded/);
});

test('demo contains the playable tool and localized names without destructive fixtures',()=>{
  const temp=mkdtempSync(join(tmpdir(),'stepcast-'));
  try{
    const demo=join(temp,'demo'),lab=join(temp,'lab');
    generate(demo);
    generate(lab,true);
    const pair=unzipSync(readFileSync(join(demo,'Stepcast.mcaddon')));
    const bp=unzipSync(pair['Stepcast-behavior.mcpack']),rp=unzipSync(pair['Stepcast-resource.mcpack']);
    const manifest=p=>JSON.parse(Buffer.from(p['manifest.json']));
    assert.equal(manifest(bp).modules[1].entry,'scripts/main.js');
    assert.equal(manifest(bp).dependencies[0].uuid,manifest(rp).header.uuid);
    assert.deepEqual(manifest(bp).dependencies[1],{module_name:'@minecraft/server',version:'2.12.0'});
    assert.ok(!bp['scripts/calibrate.js']&&!bp['scripts/lab.js']);
    assert.ok(!Object.keys(bp).some(f=>f.endsWith('.mcfunction')));
    assert.equal(existsSync(join(lab,'Stepcast.mcaddon')),false);
    for(const f of ['scripts/main.js','scripts/path.js']) {
      assert.equal(Buffer.compare(bp[f],readFileSync(join(lab,'behavior_packs/stepcast',f))),0);
      assert.doesNotMatch(Buffer.from(bp[f]).toString(),/runCommand|scriptEventReceive/);
    }
    const item=JSON.parse(Buffer.from(bp['items/stride.json']))['minecraft:item'];
    assert.equal(item.description.identifier,'stair:stride');
    for(const lang of ['en_US','ko_KR'])assert.ok(Buffer.from(rp['texts/'+lang+'.lang']).toString()
      .includes(item.components['minecraft:display_name'].value+'='));
    assert.ok(rp['textures/items/stepcast_cleat.png']);
  }finally{rmSync(temp,{recursive:true,force:true});}
});
