import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const {pictures,actorIds,observations:o}=JSON.parse(readFileSync('trials/addon-runtime/results/bag.json'));
const row=k=>o.find(r=>r[0]===k).slice(1);
test('integer expression narrowing and separate decimal parts',()=>{
  for(const [i,k] of ['text','increment'].entries()){
    assert.deepEqual(row(k),row('ints').map(n=>Number(BigInt.asIntN(32,BigInt(n)+BigInt(i)))));
  }
  for(const [,a,b] of o.filter(r=>r[0]==='split'))assert.equal(BigInt(b),BigInt(a)+1n);
});
test('live selection agrees with controls across reload',()=>{
  for(const [id,map,animal] of [['0','A','cow'],['1','B','pig']]){
    assert.deepEqual(row('region'+id),['A','B','B',map,map,'B']);
    assert.deepEqual(o.find(r=>r[0]==='cold'&&r[1]===id).slice(2),[map,animal]);
  }
  for(const [,v,,a,b] of o.filter(r=>r[0]==='offset')){
    assert.equal(a[0],b[0]);assert.equal(a[0],[531,740,893][v]);
  }
  for(const name of pictures)assert.ok(existsSync('static/img/rendering/bag/'+name+'.png'));
});
test('generated renderer inputs keep their literal JSON types',()=>{
  const tmp=mkdtempSync(join(tmpdir(),'bag-test-'));
  try{
    for(const mode of ['sample','numbers','factory','vectors','split']){
      const dir=join(tmp,mode);
      execFileSync(process.execPath,['trials/addon-runtime/bag/build.mjs',dir,mode,actorIds[0],'create',actorIds[1]]);
      const raw=readFileSync(join(dir,'resource_packs/bag/ui/bag.json'),'utf8');
      const controls=Object.assign({},...JSON.parse(raw).board.controls);
      if(mode==='numbers')assert.ok(raw.includes('"#v": 9007199254740993'));
      if(mode!=='sample')continue;
      for(const [i,id] of actorIds.entries())assert.equal(controls['sample_portrait'+i].property_bag.actor_id,Number(id));
      assert.deepEqual(controls.sample_region.property_bag['#hi_1'],[11,-56,6]);
      assert.equal(controls.sample_region.bindings[1].target_property_name,'#bottom_left_block');
    }
  }finally{rmSync(tmp,{force:true,recursive:true});}
});
