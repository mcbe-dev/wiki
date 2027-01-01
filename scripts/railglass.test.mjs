import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync,mkdtempSync,readFileSync,readdirSync,realpathSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join,dirname } from 'node:path';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { capturePixel } from './capture-pixel.mjs';
import { build,movement,packs } from '../trials/addon-runtime/railglass/build.mjs';
import { rows } from '../trials/addon-runtime/railglass/display.mjs';

const file=path=>new URL('../'+path,import.meta.url);
const read=path=>readFileSync(file(path));
const run=JSON.parse(read('trials/addon-runtime/results/railglass.json'));
const sha=b=>createHash('sha256').update(b).digest('hex');
const entity='entity/minecart.entity.json';
const desc=rp=>rp[entity]['minecraft:client_entity'].description;
const rc=rp=>rp['render_controllers/rg.json'].render_controllers['controller.render.rg_meter'];
const stable=packs();

test('AB and each control rebuild the installed minecart entity and RP-only archives',()=>{
  const temp=realpathSync(tmpdir()),root=mkdtempSync(join(temp,'railglass-'));
  try{
    for(const [mode,data] of Object.entries(run.variants)){
      const out=join(root,mode),path=join(out,'Railglass.mcpack');
      build(out,mode==='AB'?undefined:mode);
      const {rp,bp}=packs(mode);
      const blob=readFileSync(join(out,'resource_packs/railglass',entity));
      assert.equal(sha(blob),data.entitySha256,mode);
      assert.equal(desc(rp).identifier,'minecraft:minecart');
      assert.equal(desc(rp).geometry.default,'geometry.minecart.v1.8');
      assert.equal(desc(rp).render_controllers[0],'controller.render.minecart');
      assert.equal(desc(rp).animations.move,'animation.minecart.move');
      assert.deepEqual(desc(rp).scripts.pre_animation.slice(1,1+movement.length),movement);
      assert.deepEqual(rp['manifest.json'].header.min_engine_version,[1,26,70]);
      assert.equal(rc(rp).part_visibility.length,bp?98:49);
      if(bp){
        assert.ok(['X','Y'].includes(mode));
        assert.equal(existsSync(path),false);
        assert.equal(bp['manifest.json'].dependencies[1].version,'2.12.0');
        assert.match(bp['scripts/meter.js'],/snapshot\('run'\)/);
        continue;
      }
      assert.equal(existsSync(join(out,'world_behavior_packs.json')),false);
      assert.equal(existsSync(join(out,'behavior_packs')),false);
      const bytes=readFileSync(path),files=unzipSync(bytes);
      assert.equal(sha(bytes),data.archiveSha256,mode);
      assert.equal(Object.keys(files).length,7);
      for(const [name,raw] of Object.entries(files)){
        assert.doesNotMatch(name,/scripts|ui\/|player\.entity|\.js$|textures\/entity\/minecart/);
        assert.deepEqual(Buffer.from(raw),readFileSync(join(out,'resource_packs/railglass',name)));
      }
    }
    assert.deepEqual(packs('lab'),packs('Y'));
    assert.throws(()=>build(root),/new output/);
    assert.throws(()=>packs('unknown'),/Unknown/);
  }finally{
    assert.equal(dirname(realpathSync(root)),temp);
    rmSync(root,{recursive:true,force:true});
  }
});

test('The article runs the same XZ arithmetic as AB, including reset, small steps and display bounds',()=>{
  const example=read('src/examples/Railglass.mdx').toString().split('\n').slice(1,-2).join('\n');
  assert.deepEqual(JSON.parse(example).scripts.pre_animation,movement);
  const v={};
  function at(x,y,z,ground_speed,vertical_speed){
    const q={ground_speed,vertical_speed,position:i=>[x,y,z][i]};
    runInNewContext(movement.join('\n'),{v,math:Math,q});
    return [v.rg_speed,v.rg_trip];
  }
  assert.deepEqual(at(-10,4,12,0,0),[0,0]);
  assert.deepEqual(at(-10,11,12,7,7),[0,0]);
  assert.deepEqual(at(-10,4,12,6.999,-7),[0,0]);
  assert.deepEqual(at(-9.4,5,12.8,5,4),[30,10]);
  assert.deepEqual(at(-10,4,12,5,-4),[30,20]);
  assert.deepEqual(at(-10,4,10.5,7,0),[70,35]);
  assert.deepEqual(at(-10,4,12.001,7,0),[70,35]);
  assert.deepEqual(at(-10,4,12.501,0,0),[0,40]);
  v.rg_total=1000;
  assert.deepEqual(at(-10,4,12.501,123,0),[999,9999]);
});

test('The public display faces both axes and retains its last angle at rest',()=>{
  const d=desc(stable.rp),v={};
  const math={clamp:(x,a,b)=>Math.max(a,Math.min(b,x)),mod:(x,y)=>x%y};
  for(const k of ['sqrt','min','max','abs','round','floor'])math[k]=Math[k];
  function step(x,z,dist,rider){
    const q={position:i=>[x,-59.85,z][i],has_rider:rider,distance_from_camera:dist,ground_speed:0,vertical_speed:0,
      camera_rotation:()=>15,rotation_to_camera:()=>35};
    runInNewContext(d.scripts.pre_animation.slice(1).join('\n'),{v,q,math});
    return [!!runInNewContext(d.render_controllers[1]['controller.render.rg_meter'],{v,q}),v.rg_cab,v.rg_yaw];
  }
  assert.deepEqual(step(0,0,1,true),[false,true,105]);
  assert.deepEqual(step(0,0.01,1,true),[false,true,105]);
  assert.deepEqual(step(0,1,1,true),[true,true,105]);
  assert.deepEqual(step(1,1,1.75,true),[true,false,395]);
  assert.deepEqual(step(0,1,12,false),[true,false,395]);
  assert.deepEqual(step(0,1,12.01,false),[false,false,395]);
  assert.deepEqual(step(0,0,1,false),[true,false,305]);
  assert.equal(v.rg_trip,40);
  const bones=stable.rp['models/entity/rg_board.geo.json']['minecraft:geometry'][0].bones;
  const hidden=rc(stable.rp).part_visibility;
  assert.deepEqual(bones.slice(2).map(b=>b.name),hidden.flatMap(x=>Object.keys(x)));
});

test('Lab tick rows reproduce four signed intervals, stop distances and a vertical-only fall',()=>{
  const sample=(mode,t)=>run.traces[mode].find(r=>r[0]===t);
  for(const [mode,a,b,speed] of run.intervals){
    const span=run.traces[mode].filter(r=>r[0]>=a&&r[0]<=b);
    assert.equal(span.length,31);
    assert.ok(span.every(r=>r[8]*20===speed));
    assert.ok(Math.abs((sample(mode,b)[5]-sample(mode,a)[5])*20/(b-a)-speed)<1e-6);
  }
  for(const [mode,a,b,z0,z1,distance,displayed] of run.distances){
    assert.equal(sample(mode,a)[5],z0);
    assert.equal(sample(mode,b)[5],z1);
    assert.equal(+Math.abs(z1-z0).toFixed(4),distance);
    assert.equal(+distance.toFixed(1),displayed);
    const tag=mode==='X'?(z1>z0?'xEnd':'xBack3'):(z1>z0?'yGo4':'yJump');
    assert.deepEqual(run.visible[tag],[0,displayed,0,0]);
  }
  const lift=run.traces.Y.filter(r=>r[0]>=25786&&r[0]<=25805);
  assert.ok(lift.every(r=>r[3]===.5&&r[5]===40.9213));
  assert.equal(Math.max(...lift.map(r=>r[4]))-Math.min(...lift.map(r=>r[4])),6.5);
  assert.deepEqual(run.visible.yTwoEnd,run.visible.yUp1);
  assert.deepEqual(run.visible.yUp1,run.visible.yEndFall);
});

const colors=[[84,232,211],[237,178,67],[89,130,237],[179,127,237]];
const bits=[[0,2],[-1,1],[-1,-1],[0,-2],[1,-1],[1,1],[0,0]];
const digits=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
const capture=k=>capturePixel(read(run.base+k+'.png'),960,531);
function decode(pixel,i,point){
  const {centers,size}=rows[i];
  const text=centers.map(center=>{
    const code=bits.map(([a,b],j)=>{
      const [x,y]=point(center+a*size,b*size).map(Math.round);
      return pixel(x,y).every((v,k)=>Math.abs(v-colors[i][k])<44)?'abcdefg'[j]:'';
    }).join('');
    const n=digits.indexOf(code);
    assert.notEqual(n,-1,'unreadable digit '+code+' in row '+i+' at '+center);
    return n;
  }).join('');
  return Number(text)/10;
}

test('Read seven-segment pixels from release and control PNGs independently of the written values',()=>{
  const names=[...Object.keys(run.visible),...Object.keys(run.unscored),...Object.keys(run.simultaneous)];
  assert.deepEqual(readdirSync(file(run.base)).sort(),names.map(k=>k+'.png').sort());
  // Left marker x, row center y, pixels per model unit in each recorded view.
  const cab=[[137.5,259,7.52],[137.5,334,7.495]];
  const stop=[[249,296,5.7],[249,354,5.7]];
  const walk=[[248,244,5.7],[251.5,301,5.7]];
  const reload=[[249,236,5.7],[252.5,293,5.7]];
  const lab=[[251,182,5.55],[253,237,5.525],[254.5,292,5.525],[258,344,5.425]];
  const calibration={
    bEastCab:cab,bBoard:cab,bWestCab:cab,bBackCab:cab,bBackStop:cab,bEastEnd:stop,aReturn:stop,
    bEastRear:[[237,296,6],[237,356,6]],bWestRear:[[272,298,5.14],[272,349,5.14]],
    bBackRear:[[253,296,5.65],[253,353,5.65]],bWestFront:[[240.5,296,5.975],[240.5,356,5.975]],
    bBackFront:[[240,296,5.95],[240,356,5.95]],bEmptyEnd:[[282,227,4.9],[285,276,4.85]],
    bAir:[[300,64,4.45],[300,108,4.45]],bGround:[[300,289,4.45],[300,334,4.45]],
    aAir:[[300,76,4.45],[300,120,4.45]],bOff:walk,bNear:walk,zBeforeClose:reload,zReopen:reload,
    yGo4:lab,yJump:lab,xRun:[[384.5,178,6.025],[384.5,238,6.025],[386,296,5.925],[386.5,355,5.9]],
    yGo2:[[201,174,6.7],[204,240,6.675],[207.5,305,6.55],[210,370,6.55]],
    yBack1:[[294,190,4.475],[296,234,4.45],[297.5,278,4.4],[298.5,322,4.425]],
    yUp1:[[252,192,5.485],[255,246,5.41],[255,300,5.46],[258,354,5.385]]
  };
  for(const [stem,lines] of Object.entries(calibration)){
    const pixel=capture(stem);
    const values=lines.map(([x,y,s],i)=>decode(pixel,i,(u,v)=>[x+(15.7-u)*s,y-v*s]));
    assert.deepEqual(values,run.visible[stem],stem);
  }
});

// Map the four colored corner studs to the screen plane. The two carts face
// the same camera at different distances and angles, so a uniform scale fails.
function perspective(a,b,c,d){
  const sub=(p,q)=>p.map((x,i)=>x-q[i]);
  const det=(p,q)=>p[0]*q[1]-p[1]*q[0];
  const left=sub(b,d),down=sub(c,d),delta=sub(sub(a,b),down);
  const g=det(delta,down)/det(left,down),h=det(left,delta)/det(left,down);
  return (x,y)=>{
    const u=(16.7-x)/33.4,v=(10.15-y)/20.3;
    return a.map((p,i)=>(p+((1+g)*b[i]-p)*u+((1+h)*c[i]-p)*v)/(1+g*u+h*v));
  };
}
test('Two ordinary carts have separate trips in the same AB frame',()=>{
  const pixel=capture('bBoth');
  const planes={
    leftX:perspective([165.5,200.6],[277.71,200.43],[173.27,261.09],[282.5,256.5]),
    rightZ:perspective([617.5,201],[802.5,202],[612.69,288.69],[789,316])
  };
  for(const [key,map] of Object.entries(planes)){
    const values=[0,1].map(i=>decode(pixel,i,(x,y)=>map(x,y+5-10*i)));
    assert.deepEqual(values,run.simultaneous.bBoth[key]);
  }
});
