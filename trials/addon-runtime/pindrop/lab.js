import { system, GameMode } from '@minecraft/server';
import { spawnSimulatedPlayer } from '@minecraft/server-gametest';
let bot, busy = false;
system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = /** @type {import('@minecraft/server').Player | undefined} */ (e.sourceEntity);
  if (busy || e.id !== 'aw:pindrop' || !p || p.typeId !== 'minecraft:player') return;
  const mode = e.message;
  if (mode === 'setup') {
    if (bot) return;
    const d = p.dimension;
    const {x,y,z} = p.location;
    p.teleport({x,y,z},{rotation:{x:0,y:0}});
    bot = spawnSimulatedPlayer({dimension:d,x:x+2,y,z},'Receiver',GameMode.Creative);
    p.sendMessage('Ready ' + bot.typeId);
    return;
  }
  if (!bot || !['self','other','all'].includes(mode)) return;
  const dest = mode === 'all' ? p.dimension : mode === 'other' ? bot : p;
  const a = p.getHeadLocation(), v = p.getViewDirection();
  const pos = {x:a.x+v.x*3,y:a.y+v.y*3-0.5,z:a.z+v.z*3};
  let n = 0;
  busy = true;
  const h = system.runInterval(() => {
    let ok = false;
    try {
      dest.spawnParticle('minecraft:heart_particle',{...pos,x:pos.x+((n%5)-2)*0.28});
      n++;
      ok = true;
      p.onScreenDisplay.setActionBar('Pindrop  |  ' + mode + '  |  ' + n);
      if (n===50) p.sendMessage('Pindrop '+JSON.stringify([mode,n,pos]));
      else return;
    } finally {
      if (n===50 || !ok || !p.isValid) { system.clearRun(h); busy = false; }
    }
  },1);
});
