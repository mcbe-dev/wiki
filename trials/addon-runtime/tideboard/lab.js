// Disposable single-player flat world only. No lab command ships with the demo.
import { Player, system, world } from '@minecraft/server';
import './main.js';
import { pick, blocked, keys, screen } from './surface.js';

const round = n => Math.round(n * 1000) / 1000;
const type = 'tide:board';
function report(p, ...fields) { p.sendMessage('Tide ' + JSON.stringify(fields)); }
const active = p => keys.map(k => p.getEffect(k.effect)?.duration ?? 0);
let tag = '';

system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity;
  if (e.id !== 'tide:test' || !(p instanceof Player)) return;
  const d = p.dimension;
  const [action, label, ...args] = e.message.split(' ');
  const [u,v,side,front,high] = args.map(Number);
  tag = label;
  if (action === 'ping') {
    report(p, label, 'ok');
    return;
  }
  if (action === 'new') {
    for(const old of d.getEntities({ type })) old.remove();
    const b = d.spawnEntity(type, {x:-2, y:-60, z:-2});
    b.setRotation({x:0, y:u});
    system.runTimeout(() => report(p, label, 'yaw', b.getRotation().y), 4);
    return;
  }
  const b = d.getEntities({type})[0];
  if (!b) return;
  if (action === 'read') {
    report(p, tag, 'read', b.getRotation().y,b.getProperty('tide:last'),active(p));
    return;
  }
  if (action !== 'keep') for (const k of keys) p.removeEffect(k.effect);
  const yaw = b.getRotation().y, a = yaw * Math.PI / 180;
  const c = Math.cos(a), s = Math.sin(a);
  function pos(x,y,z) {
    return {x:b.location.x + c*x-s*z,y:b.location.y+y,z:b.location.z+s*x+c*z};
  }
  const base = pos(side,high,front);
  const eye = {...base, y:base.y+1.62};
  const spot = pos((u - screen.width/2)/screen.ppu,screen.top - v/screen.ppu,screen.depth);
  const x = spot.x-eye.x, z = spot.z-eye.z;
  p.teleport(base,{rotation:{x:Math.atan2(eye.y-spot.y,Math.hypot(x,z))*180/Math.PI,y:Math.atan2(-x,z)*180/Math.PI}});
  if (action === 'look') system.runTimeout(()=> {
    const loc = p.location, head=p.getHeadLocation();
    report(p,label,'look',[loc.x,loc.y,loc.z].map(round),round(head.y-loc.y),p.getRotation());
  },4);
});

world.beforeEvents.playerInteractWithEntity.subscribe(e => {
  const {player:p,target:b} = e;
  if (b.typeId !== type) return;
  const id = tag, tick = system.currentTick, yaw = b.getRotation().y;
  const head = p.getHeadLocation(), dir = p.getViewDirection();
  const eye = {...head, y:p.location.y+1.62};
  const point = pick(eye,dir,b.location,yaw);
  const raw = pick(head,dir,b.location,yaw);
  const ray = p.dimension.getBlockFromRay(eye,dir,{maxDistance:10});
  const at = point && [round(point.u),round(point.v), point.index,round(point.t),blocked(eye,ray,point.t)];
  const start = [b.getProperty('tide:last'), active(p)];
  const flag = e.cancel;
  const item = e.itemStack?.typeId;
  system.runTimeout(() => {
    if (!b.isValid) return;
    report(p,id,tick,round(yaw),at,flag,item,...start,b.getProperty('tide:last'),active(p),
      round(head.y-p.location.y),raw && [round(raw.v),raw.index]);
  },4);
});
