import { Player, system, world } from '@minecraft/server';
import { listen } from './change.js';

let run;
function stop(session) {
  if (!session || run !== session) return;
  run = undefined;
  for (const e of session.actors) if (e.isValid) e.remove();
}
listen((source, ammo) => {
  const s = run;
  if (!s || source.id !== s.gun?.id) return;
  s.shots.push([system.currentTick - s.start, ammo]);
  const line = s.shots.map(row => row[1]).join(' ');
  if (s.player.isValid) s.player.onScreenDisplay.setActionBar('Aimline  |  ' + line);
  if (s.shots.length === 7) {
    if (s.player.isValid) s.player.sendMessage('Aimline ' + JSON.stringify(s.shots));
    system.runTimeout(() => stop(s), 12);
  }
});

system.afterEvents.scriptEventReceive.subscribe(({id,message,sourceEntity:p}) => {
  if (id !== 'aw:aimline' || !(p instanceof Player) || world.getAllPlayers().length !== 1) return;
  if (message === 'clear') { stop(run); return; }
  if (message !== 'start' || run) return;
  const v = p.getViewDirection(), d = p.dimension;
  const x = Math.abs(v.x) > Math.abs(v.z) ? Math.sign(v.x) : 0;
  const z = x ? 0 : Math.sign(v.z) || 1;
  const pos = i => ({ x: Math.floor(p.location.x) + 0.5 + x*7 + z*i,
    y: Math.floor(p.location.y), z: Math.floor(p.location.z) + 0.5 + z*7 - x*i });
  for (let i=-4; i<=4; i++) {
    const at = pos(i);
    if (!d.getBlock(at)?.isAir || !d.getBlock({...at,y:at.y+1})?.isAir ||
        d.getEntities({location:at,maxDistance:1.5}).length) {
      p.sendMessage('Aimline | Find an empty, flat area.');
      return;
    }
  }
  const s = run = { actors:[], shots:[], gun:undefined, player:p, start:system.currentTick };
  system.runTimeout(() => stop(s), 320);
  s.actors.push(d.spawnEntity('aw:aimline_dummy',pos(-4)));
  s.gun = d.spawnEntity('aw:aimline_relay',pos(4));
  s.actors.push(s.gun);
});
