import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {unzipSync} from 'fflate';
import {generate,hud,icon,frames} from '../trials/addon-runtime/emberclock/build.mjs';
import {strip} from '../trials/addon-runtime/emberclock/flame.mjs';
import {diagnostic,inspect} from '../trials/addon-runtime/emberclock/measure.mjs';

const trial='trials/addon-runtime/emberclock';
const results=JSON.parse(readFileSync(trial+'/../results/emberclock.json'));
const gallery='static/img/rendering/emberclock/';
const path=n=>gallery+n+'.png';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex').toUpperCase();
const range=Array.from({length:8},(_,i)=>i);
const parent='exp_progress_bar_and_hotbar/resizing_xp_bar_with_hotbar';

test('both user editions reproduce the measured UI and strip, with no behavior pack or diagnostics',t=>{
  const root=mkdtempSync(join(tmpdir(),'emberclock-'));
  t.after(()=>rmSync(root,{force:true,recursive:true}));
  for(const [mode,name,run] of [['edge','EmberclockEdge',results.edge],['release','Emberclock',results.center]]) {
    const dir=join(root,name);
    generate(dir,mode);
    const files=unzipSync(readFileSync(join(dir,name+'.mcpack')));
    const json=key=>JSON.parse(Buffer.from(files[key]).toString('utf8'));
    assert.deepEqual(Object.keys(files).sort(),['manifest.json','textures/ui/emberclock.png','ui/hud_screen.json']);
    const {header,modules}=json('manifest.json');
    assert.deepEqual(header.min_engine_version,[1,26,70]);
    assert.deepEqual(modules.map(m=>m.type),['resources']);
    assert.deepEqual(JSON.parse(readFileSync(join(dir,'world_behavior_packs.json'))),[]);
    assert.deepEqual(JSON.parse(readFileSync(join(dir,'world_resource_packs.json'))),
      [{pack_id:header.uuid,version:header.version}]);
    for(const [key,bytes] of Object.entries(files)){
      assert.deepEqual(readFileSync(join(dir,'resource_packs/emberclock',key)),Buffer.from(bytes));
    }
    assert.equal(hash(files['ui/hud_screen.json']),run.ui);
    assert.equal(hash(files['textures/ui/emberclock.png']),run.strip);
    assert.deepEqual(json('ui/hud_screen.json'),hud(mode));
  }
  for(const mode of ['lab','overlap']){
    const dir=join(root,mode);
    generate(dir,mode);
    assert.ok(readdirSync(dir).every(f=>!f.endsWith('.mcpack')));
    const ui=JSON.parse(readFileSync(join(dir,'resource_packs/emberclock/ui/hud_screen.json')));
    assert.equal(ui.emberclock_count4_frames.frame_count,4);
    assert.equal('orientation' in ui.emberclock_default_frames,false);
    assert.deepEqual([1,16,37].map(i=>ui['emberclock_step'+i+'_frames'].frame_step),results.lab.steps);
    assert.equal('hud_actionbar_text' in ui,mode==='lab');
  }
});

test('the shared article excerpt uses the bar edge, and the center edition adjusts popup spacing',()=>{
  const snippet=JSON.parse(readFileSync('src/examples/Emberclock.mdx','utf8').split('```')[1].slice(4));
  const edge=hud('edge'),center=hud();
  assert.deepEqual(snippet,{namespace:'hud',emberclock_frames:frames,[parent+'/empty_progress_bar']:edge[parent+'/empty_progress_bar']});
  const mount=control=>control.modifications[0].value[0].emberclock_mount;
  for(const key of [parent,parent.replace('/','_pocket/')]){
    const side=mount(edge[key+'/empty_progress_bar']);
    const middle=mount(center[key]);
    assert.deepEqual(side.offset,[-12,-9]);
    assert.deepEqual(middle.offset,[0,-20]);
    for(const node of [side,middle]){
      assert.deepEqual(node.size,[0,0]);
      assert.deepEqual(node.controls,[{emberclock_icon:icon}]);
    }
  }
  assert.ok(!edge.hud_actionbar_text && !edge['item_name_text_root/item_text_aligner']);
  assert.deepEqual(center.hud_actionbar_text.offset,[0,'50% - 100px']);
  const gap=center['item_name_text_root/item_text_aligner'].modifications[0].value[0].emberclock_gap;
  assert.deepEqual(gap.size,[0,20]);
  assert.equal(gap.bindings[0].binding_name,'#hotbar_with_xp_bar');
  assert.equal(icon.uv,'@hud.emberclock_frames');
  assert.deepEqual(icon.uv_size,[16,16]);
  assert.equal(frames.orientation,'vertical');
  assert.equal(frames.frame_count,8);
  for(const horizontal of [true,false]){
    const bytes=strip(horizontal);
    assert.deepEqual([bytes.readUInt32BE(16),bytes.readUInt32BE(20)],horizontal?[128,16]:[16,128]);
  }
});

test('all eight saved diagnostic poses match the three step settings and horizontal sheet',()=>{
  const {lab}=results;
  assert.equal(lab.observations.length,29);
  assert.deepEqual(lab.exceptions,[]);
  assert.deepEqual([...new Set(lab.observations)].sort(),range);
  assert.deepEqual(lab.control.before,lab.control.after);
  for(const [i,{image,...expected}] of lab.samples.entries()){
    const actual=diagnostic(path(image));
    assert.deepEqual(actual,expected);
    assert.deepEqual(actual.steps,[i,i,i]);
    assert.equal(actual.horizontal,i);
    assert.equal(actual.stripBands,8);
    assert.equal(actual.count4Bands,2);
    assert.equal(actual.noSizePixels,0);
    assert.equal(actual.defaultPixels>0,i!==0 && i!==7);
  }
});

test('the standalone packs each display the eight source poses in the game',()=>{
  for(const run of [results.center.afterRestart,results.edge.frames]){
    assert.deepEqual([...new Set(run.observations)].sort(),range);
    assert.equal(run.samples.length,8);
    for(const [i,{image,frame,paint}] of run.samples.entries()){
      assert.equal(frame,i);
      assert.deepEqual(inspect(path(image),run.sampleRect),{frame,paint});
    }
  }
});

test('the flame follows XP visibility, including levels 0 and 123, F1, Creative and HUD commands',()=>{
  const {center}=results;
  for(const {image,frame,paint} of center.visibility) {
    assert.deepEqual(inspect(path(image),center.sampleRect),{frame,paint});
    assert.equal(paint===0,['creative','hide-xp','f1-hide'].includes(image));
    assert.equal(frame===-1,paint===0);
  }
  const find=name=>center.visibility.find(v=>v.image===name);
  assert.ok(!find('hide-xp').icon && find('hide-xp').hotbar);
  assert.ok(find('hide-bar').icon && !find('hide-bar').hotbar);
  for(const show of ['reset-xp','reset-bar','f1-show'])assert.deepEqual(find(show).icon,center.tree);
});

test('anchoring to the bar keeps X fixed and the documented three-line popup still overlaps',()=>{
  const {edge,center}=results;
  assert.equal(edge.parent[0].icon[0]-edge.parent[1].icon[0],36);
  assert.deepEqual(edge.direct[0].icon,edge.direct[1].icon);
  assert.deepEqual(edge.direct[0].bar,edge.direct[1].bar);
  assert.deepEqual(edge.direct[0].bar,center.popups.control.bar);
  const bottom=rect=>rect[1]+rect[3];
  for(const {bar,icon} of [...edge.direct,edge.small]){
    assert.ok(icon[0]+icon[2]<bar[0] && bottom(icon)<bar[1]);
  }
  for(const {action,item,icon,level} of [center.popups.english,center.popups.korean,center.popups.profile1]){
    assert.ok(bottom(action)<item[1] && bottom(item)<icon[1] && bottom(icon)<level[1]);
  }
  const {action,item,icon}=center.popups.limit;
  assert.ok(bottom(item)>action[1] && bottom(action)>item[1] && bottom(item)<icon[1]);
});

test('both articles use the shared excerpt and the README references every original capture',()=>{
  const readme=readFileSync(trial+'/README.md','utf8');
  for(const name of readdirSync(gallery))assert.ok(readme.includes('/'+name+')'),name);
  for(const base of ['docs/','i18n/en/docusaurus-plugin-content-docs/current/']){
    const chapter=readFileSync(base+'json-ui/images-and-animation.mdx','utf8');
    assert.ok(chapter.includes('## Emberclock') && chapter.includes('<Emberclock />'));
    for(const name of ['edge','three-lines','lab-3','hide-xp','hide-bar']){
      assert.ok(chapter.includes('/img/rendering/emberclock/'+name+'.png'),name);
    }
  }
});
