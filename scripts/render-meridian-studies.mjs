// Run with Node 22+ and an installed mcbe-dev/modeling checkout at the revision below.
// node scripts/render-meridian-studies.mjs ../MODELLING
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {smoothFox} from './smooth-meridian-fox.mjs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath, pathToFileURL} from 'node:url';

const revision = 'e2398aaf42f9a880cfb7b23c058210170e8f8376';
const source = path.resolve(process.argv[2]);
function git(...args) {
  return execFileSync('git', ['-C', source, ...args], {encoding:'utf8'}).trim();
}
if (git('rev-parse','HEAD') !== revision || git('status','--porcelain','--','meridian_vault','_motion','_build')) {
  throw Error('Use a clean modeling checkout at '+revision);
}
const output = fileURLToPath(new URL('../static/img/design/meridian/',import.meta.url));
// Each marker is an authored 20 Hz frame, not a game capture timestamp.
const studies = {
  chronograph_kart: [['steer_left',[[0,'STEER']]],['drift_left',[[0,'TURN IN'],[8,'DRIFT'],[40,'HOLD']]]],
  zenith_keeper: [['pulse',[[0,'WIND UP'],[18,'IMPACT'],[24,'RECOVER']]]],
  metronome_fox: [['tick',[[0,'ENGAGE'],[6,'SWING'],[41,'SETTLE']]]],
  ledger_lifter: [['winch',[[0,'LOWER'],[21,'TRANSFER'],[36,'LIFT'],[52,'SETTLE']]]],
  brass_carillon: [['toll',[[0,'SWING'],[8,'STRIKE 1'],[16,'RETURN'],[24,'STRIKE 2']]]],
  vigil_cantor: [['echo',[[0,'TARGET'],[16,'BURST 1'],[30,'BURST 2']]]],
};

const temp = fs.mkdtempSync(path.join(os.tmpdir(),'meridian-study-'));
const root = path.join(temp,'meridian_vault');
const copy = rel => fs.cpSync(path.join(source,rel),path.join(temp,rel),{recursive:true});
const previous = process.cwd();
try {
  for (const dir of ['meridian_vault','_motion','_build']) {
    for (const name of fs.readdirSync(path.join(source,dir))) {
      if (name.endsWith('.mjs')) copy(dir+'/'+name);
    }
  }
  for (const dep of ['gifenc','pngjs','fflate']) copy('node_modules/'+dep);
  for (const id of Object.keys(studies)) {
    copy('meridian_vault/'+id+'/RP');
    copy('meridian_vault/'+id+'/'+id+'.bbmodel');
  }
  const fox = path.join(root,'metronome_fox/RP/animations/metronome_fox.animation.json');
  fs.writeFileSync(fox, JSON.stringify(smoothFox(JSON.parse(fs.readFileSync(fox,'utf8')))));
  // Reuse the collection's sampler, depth renderer, UVs, billboards and tire effects.
  // Stop before its gallery writer so the checkout and original previews stay untouched.
  const src = fs.readFileSync(path.join(root,'render.mjs'),'utf8');
  const core = src.slice(0,src.indexOf('const views='))
    .replace('for(const p of products){','for(const p of products.filter(p=>plan[p.id])){');
  const entry = path.join(root,'study.mjs');
  fs.writeFileSync(entry, 'const plan='+JSON.stringify(studies)+';\n'+core+
    src.slice(src.indexOf('function pngFromModel'),src.indexOf("fs.mkdirSync('previews'"))+
    "\nimport {header,inks} from '../_motion/header.mjs';\n"+
    'const output='+JSON.stringify(output)+';\n('+drawStudies.toString()+')();');
  fs.mkdirSync(output,{recursive:true});
  await import(pathToFileURL(entry));
} finally {
  process.chdir(previous);
  if (path.dirname(temp) === path.resolve(os.tmpdir()) && path.basename(temp).startsWith('meridian-study-')) {
    fs.rmSync(temp,{recursive:true,force:true});
  }
}

// This function runs inside the isolated renderer module above.
function drawStudies() {
  for (const [id,segments] of Object.entries(plan)) {
    const p=products.find(r=>r.id===id);
    const frames=[],entries=[];
    for (const [key,cues] of segments) {
      const count=Math.round(p.clips[key].animation_length*20);
      for (const [tick,label] of cues) {
        if (tick>=count) throw Error(id+' invalid cue '+label);
        entries.push({start:frames.length+tick,key:label});
      }
      for (let tick=0;tick<count;tick++) frames.push({key,t:tick/20});
    }
    const gif=gifenc.GIFEncoder();
    const n=448;
    for (const [i,{key,t}] of frames.entries()) {
      let frame;
      if (key==='pulse'||key==='echo') {
        const c=camera(n,n,.48,.52,key==='pulse'?118:105,14);
        c.place(p,key,t,[0,0,key==='pulse'?0:105*.29]);
        frame=c.im;
      } else if (p.kart) {
        const roll=wheelTurn('walk',i/20);
        const reelPose=pose(p,key,t,roll);
        // Keep the steering visible as the drift clip ramps up. This is a
        // preview blend, not a recording of the client's Molang integrator.
        if (key==='drift_left' && t<.3) {
          const steer=pose(p,'steer_left',.5,roll);
          for (const name of ['hub_fl','hub_fr','helm','body']) {
            const r=reelPose[name].rotation;
            for (let axis=0;axis<3;axis++) r[axis]+=(steer[name].rotation[axis]-r[axis])*(1-t/.3);
          }
        }
        frame=render({...p,reelPose},n,.64,.58,key,t,'hero',1.06);
      } else {
        frame=render(p,n,p.yaw,p.pitch,key,t,'hero',id==='metronome_fox'?.97:1.1);
      }
      const im=header(frame,entries,i,frames.length);
      const palette=gifenc.quantize(frame.data,256-inks.length).concat(inks);
      gif.writeFrame(gifenc.applyPalette(im.data,palette),im.width,im.height,{palette,delay:50,repeat:0});
    }
    gif.finish();
    fs.writeFileSync(output+id+'.gif',gif.bytes());
    console.log(id,frames.length,gif.bytes().length);
  }
}
