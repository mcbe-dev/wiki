import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { pick, blocked, keys, screen } from '../trials/addon-runtime/tideboard/surface.js';
import { generate } from '../trials/addon-runtime/tideboard/build.mjs';

const target = {x:-2, y:-60, z:-2};
const direction = (src,dst) => {
  const x = dst.x-src.x, y = dst.y-src.y, z = dst.z-src.z;
  const len = Math.hypot(x,y,z);
  return {x:x/len, y:y/len, z:z/len};
};
const result = () => JSON.parse(readFileSync(new URL('../trials/addon-runtime/results/tideboard.json', import.meta.url)));

test('the article returns the same index for all integer pixels on a frontal panel', () => {
  const body = readFileSync(new URL('../src/examples/Tideboard.mdx',import.meta.url),'utf8');
  const code = body.split('\n').slice(1,-2).join('\n');
  const panelKey = Function(code + '\nreturn panelKey;')();
  const board = {location:target,getRotation:()=>({x:0,y:0})};
  const feet = {x:-2,y:-60,z:1}, eye = {...feet,y:-58.38};
  for (let u=0;u<160;u++) for(let v=0;v<104;v++) {
    const dir = direction(eye,{x:-2+(u-79.5)/64,y:-60+1.875-(v+0.5)/64,z:-1.875});
    const actual = panelKey({location:feet,getViewDirection:()=>dir},board);
    assert.equal(actual,pick(eye,dir,target,0).index);
  }
});

test('buttons use front-facing pixel coordinates with seven-pixel gutters', () => {
  const classify = (u,v) => {
    const eye = {x:target.x+(u-80)/64, y:target.y+1.875-v/64, z:1};
    return pick(eye,{x:0,y:0,z:-1},target,0)?.index;
  };
  for(const [lo,hi,index] of [[10,52,0],[59,101,1],[108,150,2]]) {
    assert.equal(classify(lo,28),index);
    assert.equal(classify(lo-1,28),-1);
    assert.equal(classify(hi-1,87),index);
    assert.equal(classify(hi,87),-1);
    assert.equal(classify(lo,27),-1);
    assert.equal(classify(lo,88),-1);
  }
});

test('a yaw-only plane works off axis and rejects the back, grazes and distant eyes', () => {
  for(let yaw=-180;yaw<=180;yaw+=3) {
    const s = Math.sin(yaw*Math.PI/180), c = Math.cos(yaw*Math.PI/180);
    for(const side of [-1.2,0,1.2]) {
      const eye = {x:-2+side*c-2.8*s,y:-58.38,z:-2+side*s+2.8*c};
      for(const [k,u] of [31,80,129].entries()) {
        const x=(u-80)/64;
        const dst={x:-2+x*c-s/8,y:-60+1.875-58/64,z:-2+x*s+c/8};
        const hit=pick(eye,direction(eye,dst),target,yaw);
        assert.equal(hit?.index,k);
        assert.ok(Math.abs(hit.u-u)<1e-8 && Math.abs(hit.v-58)<1e-8);
      }
    }
  }
  const face={x:-2,y:-59,z:-1.875};
  for(const eye of [{x:-2,y:-59,z:-4},{x:0,y:-59,z:-1.8},{x:-2,y:-59,z:3}]) {
    assert.equal(pick(eye,direction(eye,face),target,0),undefined);
  }
});

test('a stone wall between eye and screen blocks a hit, a wall behind it does not', () => {
  const eye={x:-2,y:-58.38,z:1};
  const face = z => ({block:{location:{x:-2,y:-59,z}},face:'South',faceLocation:{x:0,y:0.5,z:0}});
  assert.equal(blocked(eye,face(-2),2.95),true);
  assert.equal(blocked(eye,face(-4),2.95),false);
  assert.equal(blocked(eye,undefined,2.95),false);
});

test('live trial preserves the missing first press, all retries, gaps and per-button effects', () => {
  const { rows, noEventRecorded } = result();
  const seen = id => rows.filter(r => r[0].startsWith(id));
  assert.equal(seen('grid').length,44);
  assert.equal(seen('gap').length,10);
  assert.equal(seen('repeat90_').length,5);
  assert.equal(seen('solid').length,45);
  assert.equal(seen('lane').length,10);
  assert.deepEqual(noEventRecorded,['grid90_-1.2_80','far']);
  for(const yaw of [0,37,90,-135,180]) {
    for(const side of [-1.2,0,1.2]) {
      for(const [i,u] of [31,80,129].entries()) {
        for(const prefix of ['grid','solid']) {
          const id = prefix + [yaw,side,u].join('_');
          const matches = rows.filter(row=>row[0]===id);
          assert.equal(matches.length,noEventRecorded.includes(id)?0:1,id);
          if(!matches.length) continue;
          const [, ,angle,point,cancel,item,last,before,after,effects] = matches[0];
          assert.equal(angle,yaw===180?-180:yaw);
          assert.ok(Math.abs(point[0]-u)<0.1 && Math.abs(point[1]-58)<0.1);
          assert.equal(point[2],i);
          assert.ok(!point[4] && cancel && item===null);
          assert.ok(last>=0 && last<=3);
          assert.equal(after,i+1);
          assert.deepEqual(before,[0,0,0]);
          assert.deepEqual(effects.map(x=>x>590),keys.map((_,j)=>i===j));
        }
      }
    }
  }
  for(const row of [...seen('gap'),...seen('lane')]) {
    assert.equal(row[3][2],-1);
    assert.equal(row[6],row[8]);
    assert.deepEqual(row[9],[0,0,0]);
  }
  for(const r of seen('repeat90_')) assert.ok(r[8]===2 && r[9][1]>590);
});

test('eyeline calibration, occlusion and rapid changes match observed effect ticks', () => {
  const {rows} = result();
  const at = name => rows.find(r=>r[0]===name);
  for(const name of ['raw84','fixed25','back','side','held','wall','farC']) {
    assert.deepEqual(at(name)[9],[0,0,0],name);
  }
  for(const name of ['fixed84','raw25','unwall']) assert.ok(at(name)[9][1]>590,name);
  assert.equal(at('wall')[3][4],true);
  assert.equal(at('unwall')[3][4],false);
  assert.equal(at('held')[5],'minecraft:stick');
  assert.ok(at('again')[9][2] < at('again')[7][2]);
  for(const [id,gap,last] of [['burst300',8,2],['burst850',19,3]]) {
    const [a,b]=rows.filter(r=>r[0]===id);
    assert.equal(b[1]-a[1],gap);
    assert.equal(a[8],2);
    assert.equal(b[8],last);
    assert.equal(b[9][2]>0,last===3);
  }
});

test('the demo embeds one board, matches the plane and omits the lab scripts', t => {
  const tmp = mkdtempSync(join(tmpdir(),'tideboard-'));
  t.after(()=>rmSync(tmp,{recursive:true,force:true}));
  const out=join(tmp,'demo');
  generate(out);
  const packs=unzipSync(readFileSync(join(out,'Tideboard.mcaddon')));
  const bp=unzipSync(packs['Tideboard-behavior.mcpack']);
  const rp=unzipSync(packs['Tideboard-resource.mcpack']);
  const parse=bytes=>JSON.parse(Buffer.from(bytes).toString('utf8'));
  const manifest=parse(bp['manifest.json']);
  assert.equal(manifest.dependencies[0].uuid,parse(rp['manifest.json']).header.uuid);
  assert.equal(manifest.modules[1].entry,'scripts/main.js');
  assert.deepEqual(Object.keys(bp).filter(k=>k.startsWith('scripts/')).sort(),['scripts/main.js','scripts/surface.js']);
  const mesh=parse(rp['models/entity/tideboard.geo.json'])['minecraft:geometry'][0];
  const panel=mesh.bones[0].cubes[0];
  assert.equal(panel.size[0]/16,screen.width/screen.ppu);
  assert.equal(panel.size[1]/16,screen.height/screen.ppu);
  assert.equal(-panel.origin[2]/16,screen.depth);
  assert.equal((panel.origin[1]+panel.size[1])/16,screen.top);
  assert.deepEqual(panel.uv.north.uv_size,[screen.width,screen.height]);
  const images=Object.entries(rp).filter(([name])=>name.endsWith('.png'));
  assert.equal(new Set(images.map(([,data])=>Buffer.from(data).toString('base64'))).size,4);
  for(const lang of ['ko_KR','en_US']) for(const k of keys) {
    assert.ok(Buffer.from(rp['texts/'+lang+'.lang']).toString('utf8').includes('tide.ok.'+k.label+'='));
  }
});
