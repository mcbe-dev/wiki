import { inflateSync } from 'node:zlib';
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { unzipSync } from 'fflate';
import * as math from '../trials/addon-runtime/hearthpin/point.js';

const trial = 'trials/addon-runtime/hearthpin';
const photos = 'static/img/design/addon-runtime/hearthpin';
const read = file => readFileSync(file, 'utf8').replaceAll('\r\n','\n');
const source = name => read(join(trial,name));
const log = JSON.parse(read('trials/addon-runtime/results/hearthpin.json'));
const sha = b => createHash('sha256').update(b).digest('hex');
const { point, direction, label, unpack, safe } = math;

test('destination slots accept whole block coordinates in range and save the player block Y', () => {
  const item = point('d',-5,-59.25,750000);
  assert.deepEqual(item,{dimension:'d', x:-5, y:-60, z:750000});
  assert.deepEqual(unpack(JSON.stringify(item)), item);
  for (const bad of [undefined,42,'null','{}','[]','[','{"x":2}', '{"dimension":"a","x":0,"z":"2","y":2}']) {
    assert.ok(!unpack(bad));
  }
  assert.ok(safe(-29999999) && safe(29999999));
  for (const n of [-30000000,30000000,Infinity,NaN,'3',0.5]) assert.equal(safe(n),false);
  assert.equal(point('d',2,Infinity,1),undefined);
});

test('turn hints use block centers and wrap at the seam', () => {
  const p = {x:0.5,z:0.5};
  const pin = (x,z) => point('d',x,99,z);
  const go = (x,z,yaw=0) => direction(p,yaw,pin(x,z));
  assert.deepEqual(go(10,10),{meters:14,degrees:45,turn:'left'});
  assert.deepEqual(go(-10,10),{meters:14,degrees:45,turn:'right'});
  assert.equal(go(0,-20,179).turn,'ahead');
  assert.equal(go(0,-20,-179).turn,'ahead');
  assert.equal(go(0,-20,171).turn,'right');
  assert.equal(go(0,-20,-171).turn,'left');
  assert.equal(go(0,0,359).turn,'near');
  assert.equal(go(0,-21).turn,'behind');
  assert.deepEqual(go(750000,-250000),{meters:790569,degrees:108,turn:'left'});
  assert.match(label('ko',3,pin(0,-21),p,0,'d'),/뒤로 돌아보세요/);
  assert.match(label('en',2,pin(-10,10),p,0,'d'),/Right 45°/);
  assert.match(label('en',1,undefined,p,0,'d'),/Empty/);
  assert.doesNotMatch(label('ko',1,pin(20,30),p,0,'nether'),/ m |°/);
});

// Execute the shipped command callbacks with plain objects. The game runs and
// native ownership checks are recorded separately from this lifecycle test.
function fixture() {
  const cmds = new Map(), tasks = [], hooks = {};
  const subscribe = key => ({ subscribe(f){hooks[key]=f;} });
  const world = {afterEvents:{ playerSpawn:subscribe('spawn'), playerDimensionChange:subscribe('change') }};
  const system = {
    beforeEvents:{ startup:subscribe('start') },
    run:f => tasks.push([1,f]), runTimeout:(f,t) => tasks.push([t,f]),
  };
  class Player {
    isValid = true;
    dimension = { id:'d' };
    location = {x:0.5,y:-60,z:0.5};
    data = new Map();
    markers = [];
    messages = [];
    onScreenDisplay = { setActionBar:s => this.messages.push(s) };
    locatorBar = { removeAllWaypoints:()=>{this.markers=[];}, addWaypoint:pin=>this.markers.push(pin) };
    getRotation(){return {x:0,y:0};}
    getDynamicProperty(k){return this.data.get(k);}
    setDynamicProperty(k,v){if(v===undefined)this.data.delete(k);else this.data.set(k,v);}
  }
  class LocationWaypoint {
    constructor(pos,selector,color){Object.assign(this,{pos,selector,color});}
  }
  const api = {
    ...math, system, world, Player, LocationWaypoint, CommandPermissionLevel:{Any:0},
    CustomCommandParamType:{Integer:1}, CustomCommandStatus:{Success:true,Failure:false},
    WaypointTexture:{Circle:1,Square:2,SmallStar:3},
  };
  const body = source('main.js').slice(source('main.js').indexOf('const lang ='));
  Function(...Object.keys(api),body)(...Object.values(api));
  hooks.start({customCommandRegistry:{registerCommand(spec,cb){cmds.set(spec.name,{cb,spec});}}});
  const flush = () => {for(const [,f] of tasks.splice(0)) f();};
  function send(p,cmd,...args) {
    const command=cmds.get('hp:'+cmd);
    const {status}=command.cb({sourceEntity:p}, ...args);
    flush();
    return status;
  }
  return { Player, cmds, hooks, tasks, flush, send };
}

test('refreshes three distinct pins and rejects invalid input before changing the stored slot', () => {
  const {Player,cmds,send} = fixture();
  assert.deepEqual([...cmds.keys()],['hp:pin','hp:here','hp:seek','hp:unpin']);
  for(const {spec} of cmds.values()) assert.equal(spec.cheatsRequired,false);
  const p=new Player(), other=new Player();
  for (const [n,x,z] of [[1,10,10],[2,-10,10],[3,0,24]]) assert.ok(send(p,'pin',n,x,z));
  assert.deepEqual(p.markers.map(w=>w.selector.textureBoundsList[0].texture),[1,2,3]);
  assert.ok(p.markers.every(w=>w.pos.dimension===p.dimension));
  const saved=Array.from(p.data);
  for (const [n,x,z] of [[3,30000000,2],[4,0,0],[0,0,0],[1,1.2,1]]) assert.equal(send(p,'pin',n,x,z),false);
  assert.equal(send({},'seek',1),false);
  assert.deepEqual(Array.from(p.data),saved);
  assert.equal(other.data.size,0);
  send(p,'seek',1);
  send(p,'seek',1);
  assert.equal(p.markers.length,3);
  assert.match(p.messages.at(-1),/왼쪽 45°/);
  send(p,'unpin',2);
  assert.equal(p.markers.length,2);
  send(p,'here',3);
  assert.match(p.messages.at(-1),/도착/);
  assert.equal(p.markers[1].pos.x,0.5);
});

test('a delayed restore reads current pins, tolerates leaving, and respects dimensions', () => {
  const {Player,hooks,tasks,flush,send} = fixture(), player=new Player();
  send(player,'pin',1,10,10);
  const next=new Player();
  next.data=player.data;
  hooks.spawn({player:next});
  assert.equal(tasks[0][0],40);
  assert.equal(next.markers.length,0);
  flush();
  assert.equal(next.markers.length,1);
  assert.notEqual(next.markers[0],player.markers[0]);
  hooks.spawn({player:next});
  next.data.clear();
  flush();
  assert.equal(next.markers.length,0);
  send(next,'pin',1,1,1);
  next.dimension={id:'other'};
  hooks.change({player:next});
  flush();
  assert.equal(next.markers.length,0);
  next.dimension={id:'d'};
  hooks.change({player:next});
  flush();
  assert.equal(next.markers.length,1);
  hooks.spawn({player:next});
  next.isValid=false;
  next.data.clear();
  flush();
  assert.equal(next.markers.length,1);
});

test('rebuilding keeps only the regular scripts in each public pack', t => {
  const dir=mkdtempSync(join(tmpdir(),'hearthpin-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  for (const mode of ['ko','en','probe','quota']) {
    const out=join(dir,mode);
    execFileSync(process.execPath,[trial+(mode==='quota'?'/quota.mjs':'/build.mjs'),out,mode]);
    const folder=join(out,'behavior_packs',mode==='quota'?'other':'hearthpin');
    const manifest=JSON.parse(read(join(folder,'manifest.json')));
    assert.deepEqual(manifest.header.min_engine_version,[1,26,70]);
    assert.deepEqual(manifest.dependencies,[{module_name:'@minecraft/server',version:'2.12.0'}]);
    const entry=read(join(folder,'scripts/main.js'));
    if (['probe','quota'].includes(mode)) {
      assert.equal(entry,source(mode+'.js'));
      assert.equal(readdirSync(out).some(f=>f.endsWith('.mcpack')),false);
      continue;
    }
    const file=readFileSync(join(out,mode==='ko'?'Hearthpin.mcpack':'HearthpinEN.mcpack'));
    const pack=unzipSync(file);
    assert.deepEqual(Object.keys(pack).sort(),['manifest.json','scripts/main.js','scripts/point.js']);
    assert.equal(Buffer.from(pack['scripts/main.js']).toString(),entry);
    assert.equal(Buffer.from(pack['scripts/point.js']).toString(),source('point.js'));
    assert.doesNotMatch(entry,/hp:probe|hp:quota|scriptEventReceive/);
    assert.ok(entry.includes("const lang = '"+mode+"';"));
    if(mode==='ko') assert.equal(sha(file),log.general.sha256);
  }
});

// Re-read the pixels from the unscaled RGBA crops. The screenshot thresholds
// below are independent of the server readings and the packet summaries.
function measure(shot, bytes) {
  assert.equal(bytes.subarray(16,29).toString('hex'), '0000031e0000006c0806000000');
  const chunks = [];
  for (let i=8; i<bytes.length;) {
    const length = bytes.readUInt32BE(i);
    if (bytes.toString('ascii',i+4,i+8)==='IDAT') chunks.push(bytes.subarray(i+8,i+8+length));
    i += length + 12;
  }
  const buf = inflateSync(Buffer.concat(chunks));
  const stride = 1+798*4;
  assert.equal(buf.length,108*stride);
  const colors = {white:[], aqua:[], pink:[], amber:[], xp:[]};
  for (let y=0; y<82; y++) {
    const p=y*stride, filter=buf[p];
    // All captured rows use PNG filters None, Sub, Up or Average.
    assert.ok(filter<=3,shot);
    for (let i=p+1; i<p+stride; i++) {
      const left = i-p>4 ? buf[i-4] : 0;
      const above = y ? buf[i-stride] : 0;
      if (filter===1) buf[i]+=left;
      if (filter===2) buf[i]+=above;
      if (filter===3) buf[i]+=(left+above)>>1;
    }
    if (y<56) continue;
    for (let x=10;x<788;x++) {
      const i=p+1+4*x, r=buf[i], g=buf[i+1], b=buf[i+2];
      if (Math.min(r,g,b)>=230) colors.white.push(x);
      if (r<105 && g>204 && b>217) colors.aqua.push(x);
      if (r>218 && g<165 && b>149) colors.pink.push(x);
      if (r>228 && g>90 && g<193 && b<83) colors.amber.push(x);
      if (r>80 && g>175 && b<110) colors.xp.push(x);
    }
  }
  const result={shot};
  for (const [key,xs] of Object.entries(colors)) {
    result[key]=xs.length ? [xs.length, Math.min(...xs), Math.max(...xs)] : null;
  }
  return result;
}
const crops=new Map(log.images.crops.map(p=>[p.shot,p]));
const dot=shot=>!!crops.get(shot).white;

test('every unscaled bar region matches the reported color counts and bounds', () => {
  const found=[];
  for (const n of readdirSync(photos)) {
    const b=readFileSync(join(photos,n));
    assert.equal(b.toString('ascii',1,4),'PNG');
    if (b.readUInt32BE(16)!==798 || b.readUInt32BE(20)!==108) continue;
    const name=n.slice(0,-4);
    found.push(name);
    assert.deepEqual(measure(name,b),crops.get(name),name);
  }
  assert.deepEqual(found.sort(),[...crops.keys()].sort());
  const p=log.general.play;
  for (const name of [...log.local.screens,...log.general.prior.screens,p.upgradePhoto,...p.observations.map(r=>r[2]).filter(Boolean)]) {
    assert.ok(readFileSync(join(photos,name+'.png')).length>0);
  }
});

test('reconnects, skipped registration and the turn with constant position are distinct controls', () => {
  const {joins,alternateHeadings,sameSession} = log.server;
  assert.deepEqual(joins.map(j=>j.phase),[1,2,3,4,5,6,7,8]);
  for (const j of joins) {
    assert.equal(j.before,0);
    assert.equal(j.read-j.spawn,j.delay);
    assert.ok(j.read+100<j.leave);
    assert.deepEqual(j.counts,Array(4).fill(j.mode==='none'?0:1));
    assert.equal(dot(j.shot),j.dot);
  }
  assert.deepEqual(joins.map(j=>j.dot),[true,true,true,false,true,true,false,false]);
  const [a,b]=alternateHeadings.samples;
  assert.deepEqual([a.where,a.data,a.n],[b.where,b.data,b.n]);
  assert.equal(a.rot-b.rot,180);
  assert.deepEqual(alternateHeadings.photos.map(dot),[false,true]);
  assert.equal(sameSession[0].reason,'WaypointAlreadyExists');
  assert.deepEqual(sameSession.slice(1).map(x=>x.n),[1,2,2,1]);
  assert.deepEqual(sameSession[2].data[0],sameSession[2].data[1]);
  for (const [,shot,seen] of log.sector.samples) assert.equal(dot(shot),seen);
  for (const [shot,,,seen] of log.xp.samples) assert.equal(dot(shot),seen);
  assert.deepEqual(log.rule.photos.map(dot),log.rule.customDot);
});

test('reloaded markers match the new third destination and leave the other two unchanged', () => {
  const [far,moved,back,restart]=log.general.play.comparison.map(n=>crops.get(n));
  assert.notDeepEqual(moved.pink,far.pink);
  for (const c of [moved,back,restart]) {
    assert.deepEqual(c.pink,[15,468,471]);
    assert.deepEqual(c.amber,far.amber);
    assert.deepEqual(c.aqua,far.aqua);
  }
  assert.equal(crops.get('removedBar').pink,null);
});

test('the second pack fills to 256 without removing the first square', () => {
  const limit=log.coexistence.events.filter(o=>o.step==='limit');
  assert.deepEqual(limit.map(o=>o.added),[255,256]);
  assert.deepEqual(limit.map(o=>o.enabled),[1,0]);
  for (const e of limit) {
    assert.equal(e.reason,'WaypointLimitExceeded');
    assert.deepEqual([e.count,e.own,e.limit],[256,256,256]);
  }
  for (const shot of log.coexistence.photos.slice(1)) assert.ok(crops.get(shot).amber);
  assert.equal(dot('disabledBatch'),true);
  assert.equal(dot('afterBatchClear'),false);
});

test('registration order controls the visibility received on three fresh pairs', () => {
  const steps=log.ordering.runs.flat();
  assert.equal(steps.length,39);
  for (const [cmd,visible] of [['pre',true],['post',false]]) {
    const matches=steps.filter(o=>o.cmd===cmd);
    assert.equal(matches.length,3);
    for (const {obs,photo,packets} of matches) {
      assert.deepEqual([obs.saved,obs.enabled,obs.same],[false,0,true]);
      assert.deepEqual(packets,[{action:1,flags:63,visible}]);
      assert.equal(dot(photo),visible);
    }
  }
  for (const e of steps) {
    assert.equal(e.cmd,e.obs.step);
    assert.deepEqual(crops.get(e.photo).amber,[156,396,407]);
  }
  assert.equal(dot('preSameOff'),true);
  assert.equal(dot('preOff'),false);
  assert.equal(dot('silentMove'),false);
  assert.deepEqual(steps.find(e=>e.photo==='showAfterMove').packets,[{action:3,flags:3,visible:true}]);
  for (const name of ['preAgain','normMoved','showAfterMove','moveOff','reapplyMoved']) {
    assert.deepEqual(crops.get(name).white,[143,247,258]);
  }
});
