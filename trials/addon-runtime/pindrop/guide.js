import { system, Player } from '@minecraft/server';
const active = new Set();
system.afterEvents.scriptEventReceive.subscribe(e => {
  const p = e.sourceEntity;
  if (e.id !== 'aw:pindrop' || !(p instanceof Player) || active.has(p.id)) return;
  const mode = e.message;
  if (!['self','all'].includes(mode)) return;
  const dest = mode === 'all' ? p.dimension : p;
  const a = p.getHeadLocation(), v = p.getViewDirection();
  const pos = {x:a.x+v.x*3,y:a.y+v.y*3-0.5,z:a.z+v.z*3};
  let n = 0;
  const id = p.id;
  active.add(id);
  const h = system.runInterval(() => {
    let ok = false;
    try {
      dest.spawnParticle('minecraft:heart_particle',{...pos,x:pos.x+((n%5)-2)*0.28});
      n++;
      ok = true;
      p.onScreenDisplay.setActionBar('Pindrop  |  ' + mode + '  |  ' + n);
      if (n===50) p.sendMessage("Pindrop " + mode + " complete");
    } finally {
      if (n===50 || !ok || !p.isValid) { system.clearRun(h); active.delete(id); }
    }
  },1);
});
