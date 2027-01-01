import { world,system,LocationWaypoint,WaypointTexture,Player } from '@minecraft/server';
const config = {strategy:'fresh',delay:40,read:true};
let playerPhase=0;
let saved;
const pos = (p,x=10,z=10) => ({dimension:p.dimension,x:p.location.x+x,y:p.location.y,z:p.location.z+z});
const circle={textureBoundsList:[{lowerBound:0,texture:WaypointTexture.Circle}]};
const star={textureBoundsList:[{lowerBound:0,texture:WaypointTexture.SmallStar}]};
const newPin = (p,x=10,z=10) => new LocationWaypoint(pos(p,x,z),circle);
const toPos = o => [o.x,o.y,o.z].map(v=>Math.round(v*100)/100);
function log(label,params={}) {
  console.warn('[hpobs] '+JSON.stringify({label,tick:system.currentTick,phase:playerPhase,...params}));
}
function peek(p,label,msg=false) {
  if(!p.isValid) return log('invalid',{label2:label});
  const bar=p.locatorBar;
  const list=bar.getAllWaypoints();
  const row={own:list.length,n:bar.count,limit:bar.maxCount,saved:!!saved && bar.hasWaypoint(saved),where:toPos(p.location),rot:p.getRotation().y,
     data:list.map(w=>[w.isValid,w.isEnabled,...toPos(w.getDimensionLocation())])};
  log(label,row);
  if(msg) p.sendMessage('H '+label+' '+row.own+'/'+row.n+' cap '+row.limit+' same '+Number(row.saved)+' '+JSON.stringify(row.data));
}
function put(p,kind) {
  const bar=p.locatorBar;
  if(kind==='replace')for(const q of bar.getAllWaypoints())bar.removeWaypoint(q);
  const pin=kind==='reuse'&&saved?saved:newPin(p);
  try {
    bar.addWaypoint(pin);
    saved=pin;
    log('add',{kind});
  } catch (err) { log('error',{kind,reason:String(err.reason || err.name)}); }
}
function show(e) {
  const p=e.player;
  if(!e.initialSpawn) return log('respawn');
  const phase=++playerPhase;
  p.sendMessage("HEARTHPIN A · lab ready "+phase);
  log('spawn',{strategy:config.strategy,delay:config.delay});
  if(config.read) {try{ peek(p,'before'); }catch(e){log('beforeError',{reason:String(e.name)});}}
  const after = () => {
    if(!p.isValid || playerPhase!==phase)return log('aborted');
    if(config.strategy!=='none')put(p,config.strategy);
    if(config.read) {
      peek(p,'now',true);
      for(const offset of [1,20,100])
        system.runTimeout(()=>{if(p.isValid && playerPhase===phase)peek(p,'t'+offset,offset===100);},offset);
    }
  };
  if(config.delay===0) after();
  else system.runTimeout(after,config.delay);
}
world.afterEvents.playerSpawn.subscribe(show);
world.afterEvents.playerLeave.subscribe(()=>log('leave'));
system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id!=='hp:probe')return;
  const p=e.sourceEntity instanceof Player ? e.sourceEntity : world.getAllPlayers()[0];
  const [what,a,b] = e.message.split(/\s+/);
  if(what==='mode') {
    config.strategy=a;config.delay=Number(b??40);
    log('mode',{strategy:config.strategy,delay:config.delay});return;
  }
  if(!p)return;
  const bar=p.locatorBar;
  if(['fresh','reuse','replace'].includes(what))put(p,what);
  if(what==='clear')for(const q of bar.getAllWaypoints())bar.removeWaypoint(q);
  if(what==='toggle'&&saved)saved.isEnabled=!saved.isEnabled;
  if(what==='tint'&&saved)saved.color={red:0.1,green:1,blue:0.65};
  if(what==='star'&&saved)saved.textureSelector=star;
  if(what==='move'&&saved)saved.setDimensionLocation(pos(p,Number(a),Number(b)));
  if(what==='center') { const here=pos(p,0,0);p.teleport(here,{rotation:{x:8,y:-45}}); }
  peek(p,'evt-'+what,true);
});
system.run(()=>log('boot'));
