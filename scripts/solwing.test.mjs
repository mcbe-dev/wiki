import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { inflateSync } from 'node:zlib';
import { runInNewContext } from 'node:vm';
import { unzipSync } from 'fflate';
import { alphas, build, files } from '../trials/addon-runtime/solwing/build.mjs';

const read = path => readFileSync(new URL('../'+path, import.meta.url));
const rows = JSON.parse(read('trials/addon-runtime/results/solwing.json'));
const steps = rows.beforeRestart.filter(([id])=>id.startsWith('step'));

test('Solwing demo exports nested packs with the same core as the lab', () => {
  const path=mkdtempSync(join(tmpdir(), 'solwing-'));
  try {
    build(path,false);
    const z=unzipSync(readFileSync(join(path,'Solwing.mcaddon')));
    assert.deepEqual(Object.keys(z).sort(), ['SolwingBP.mcpack','SolwingRP.mcpack']);
    const demo=files(false), lab=files(true);
    for (const side of ['bp','rp']) {
      const name='Solwing'+side.toUpperCase()+'.mcpack';
      const entries=unzipSync(z[name]);
      assert.deepEqual(Object.keys(entries).sort(),Object.keys(demo[side]).sort());
      assert.equal(Object.keys(entries).length,side==='bp'?4:13);
      for (const [key,source] of Object.entries(demo[side])) {
        const body=Buffer.from(entries[key]);
        if (Buffer.isBuffer(source)) assert.deepEqual(body,source);
        else if (typeof source==='string') assert.equal(body.toString(),source);
        else assert.deepEqual(JSON.parse(body),source);
        if (key!=='manifest.json') assert.deepEqual(source,lab[side][key]);
        assert.doesNotMatch(key,/lab|_bar|_glint|player\.entity/);
      }
    }
    const bp=demo.bp['manifest.json'], rp=demo.rp['manifest.json'];
    assert.equal(bp.dependencies[0].uuid,rp.header.uuid);
    assert.equal(bp.dependencies[1].version,'2.12.0');
    assert.equal(bp.modules[1].entry,'scripts/main.js');
    assert.equal(lab.bp['manifest.json'].modules[1].entry,'scripts/lab.js');
    assert.equal(lab.bp['items/solwing_glint.json']['minecraft:item'].components['minecraft:glint'],true);
    assert.equal(demo.rp['attachables/solwing.json']['minecraft:attachable'].description.materials.default,
      'entity_alphatest_change_color');
    const rc=demo.rp['render_controllers/solwing.json'].render_controllers['controller.render.aw_solwing'];
    assert.equal(rc.part_visibility[0].wings,'v.is_enchanted');
    assert.equal(rc.textures[0],'v.is_enchanted ? Texture.hot : Texture.default');
    const names=Object.keys(demo.bp).filter(k=>k.startsWith('items/'));
    assert.deepEqual(names,['items/solwing.json']);
  } finally {
    rmSync(path,{recursive:true,force:true});
  }
});

test('Stack-only toggle leaves other enchantments and unrelated items untouched',()=>{
  let handler, writes=0, kept=0;
  const type={id:'unbreaking'};
  const api={
    EnchantmentTypes:{get:id=>id==='minecraft:unbreaking'?type:null},
    EquipmentSlot:{Mainhand:'main'},
    system:{beforeEvents:{startup:{subscribe:fn=>fn({itemComponentRegistry:{
      registerCustomComponent:(id,obj)=>{assert.equal(id,'aw:solwing');handler=obj.onUse;}
    }})}}}
  };
  const source=read('trials/addon-runtime/solwing/main.js').toString().replace(/^import .*$/m,'').replaceAll('export function','function');
  runInNewContext(source,api);
  let ench=[],owned;
  const dye={};
  const enchant={getEnchantments:()=>ench,addEnchantment:x=>ench.push(x),removeEnchantment:()=>{ench=[];}};
  const stack={typeId:'aw:solwing',getComponent:key=>key==='minecraft:dyeable'?dye:enchant,
    getDynamicProperty:()=>owned,setDynamicProperty:(_,value)=>{owned=value;}};
  const gear={getEquipment:()=>stack,setEquipment:(slot,s)=>{assert.equal(slot,'main');assert.equal(s,stack);writes++;}};
  const p={isSneaking:false,getComponent:()=>gear,onScreenDisplay:{setActionBar:()=>kept++}};
  const use=()=>handler({source:p});
  for(const step of steps.slice(1,6)) {
    use();
    assert.deepEqual(Object.values(dye.color).map(v=>Math.round(255*v)),step[1][2]);
  }
  p.isSneaking=true;use();
  assert.equal(owned,true);assert.equal(ench[0].type.id,'unbreaking');
  use();assert.equal(ench.length,0);assert.equal(owned,undefined);
  for(const level of [1,2]) {
    ench=[{type,level}];use();
    assert.equal(ench[0].level,level);
  }
  owned=true;ench.push({type:{id:'sharpness'},level:1});use();
  assert.equal(ench.length,2);assert.equal(kept,3);
  stack.typeId='minecraft:stick';use();assert.equal(writes,7);
});

test('Reload and the manual inventory swap preserve the two original stacks',()=>{
  const before=rows.beforeRestart, after=rows.afterRestart;
  assert.deepEqual(before.at(-1).slice(1),after[0].slice(1));
  assert.deepEqual(after[1].slice(1),after[2].slice(1).reverse());
  assert.equal(after[1][1][4],'Copper');
  assert.deepEqual(after[1][1][1],[]);
  assert.deepEqual(before.find(r=>r[0]==='protected').slice(1),before.find(r=>r[0]==='swap').slice(1));
  assert.equal(steps.length,10);
  for (const [i,[label,main,off]] of steps.entries()) {
    assert.equal(label,'step'+i);
    assert.equal(main[0],'aw:solwing');assert.equal(off[0],main[0]);
    assert.equal(main[4],'Copper');
    assert.equal(main[1].length,i<5?0:1);
    assert.deepEqual(off,steps[0][2]);
    assert.deepEqual(main[2],steps[i%5][1][2]);
  }
});

// Only decode the fixed RGBA8, non-interlaced captures committed alongside this experiment.
function pixel(name,w,h) {
  const b=read('static/img/rendering/solwing/'+name+'.png');
  assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a');
  assert.equal(b.toString('hex',24,29),'0806000000');
  assert.deepEqual([b.readUInt32BE(16),b.readUInt32BE(20)],[w,h]);
  const chunks=[];
  for(let p=8;p<b.length;) {
    const n=b.readUInt32BE(p);
    if(b.toString('ascii',p+4,p+8)==='IDAT')chunks.push(b.subarray(p+8,p+8+n));
    p+=12+n;
  }
  const stride=4*w+1;
  const d=inflateSync(Buffer.concat(chunks),{maxOutputLength:stride*h});
  assert.equal(d.length,stride*h);
  for(let row=0;row<h;row++) {
    const start=row*stride,filter=d[start];
    assert.ok(filter<=4);
    for(let j=1;j<stride;j++) {
      const pos=start+j;
      const a=j>4?d[pos-4]:0, b=row?d[pos-stride]:0, c=row&&j>4?d[pos-stride-4]:0;
      const da=Math.abs(b-c),db=Math.abs(a-c),dc=Math.abs(a+b-c-c);
      const p=da<=db&&da<=dc?a:db<=dc?b:c;
      d[pos]+=filter===0?0:filter===1?a:filter===2?b:filter===3?(a+b)>>1:p;
    }
  }
  return (x,y)=>Array.from(d.subarray(y*stride+1+x*4,y*stride+4+x*4));
}
test('Measured white texture samples follow the PNG mask in the red-dye control',()=>{
  const at=pixel('alpha',1110,598), {x,y,mask,measured}=rows.alpha;
  assert.deepEqual([...alphas].reverse(),mask);
  assert.deepEqual(x.map(u=>at(u,y)),measured);
  assert.deepEqual(measured[0],[237,0,0]);
  assert.deepEqual(measured.at(-2),[237,237,237]);
  assert.ok(measured.at(-1)[1]>measured.at(-1)[0]); // grass through the missing bar
});
test('One crystal and wing sample in each of the ten captured states',()=>{
  const points=rows.stepPixels;
  for(const [i,[name,main]] of steps.entries()) {
    const at=pixel(name,800,431);
    for(const key of ['crystal','wing','hotbar']) assert.deepEqual(at(...points[key]),points[key+'RGB'][i]);
    assert.equal(at(...points.wing)[0]>200,i>=5);
    if (i<5) assert.deepEqual(at(...points.hotbar),main[2]);
  }
});
