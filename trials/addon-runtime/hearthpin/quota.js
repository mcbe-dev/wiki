// Optional single-player control for a newly created research world only.
// Send hp:quota commands from the dedicated server console.
import { LocationWaypoint, ScriptEventSource, WaypointTexture, system, world } from '@minecraft/server';

let busy = false;
let sample;
const report = (p, step, extra = {}) => {
  const bar = p.locatorBar;
  const list = bar.getAllWaypoints();
  console.warn('[hpquota] ' + JSON.stringify({
    tick: system.currentTick, step, count: bar.count, own: list.length,
    enabled: list.filter(w => w.isEnabled).length, limit: bar.maxCount, ...extra,
  }));
};
function create(p, i, enabled) {
  const pin = new LocationWaypoint(
    { dimension:p.dimension, x:p.location.x + 10 + i, y:p.location.y, z:p.location.z + 10 },
    { textureBoundsList:[{ lowerBound:0, texture:WaypointTexture.Circle }] },
  );
  pin.isEnabled = enabled;
  return pin;
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'hp:quota' || e.sourceType !== ScriptEventSource.Server || busy) return;
  const players = world.getAllPlayers();
  if (players.length !== 1) return;
  const p = players[0];
  const bar = p.locatorBar;
  if (e.message === 'read') return report(p, 'read');
  if (e.message === 'clear') {
    sample = undefined;
    bar.removeAllWaypoints();
    return report(p, 'clear');
  }
  if (e.message === 'start' && !bar.getAllWaypoints().length) {
    bar.addWaypoint(create(p, 0, true));
    return report(p, 'start');
  }
  // Probe ordering with one mark and no other markers from this pack.
  if (['pre','post','normal'].includes(e.message) && !bar.getAllWaypoints().length) {
    sample = create(p, 0, e.message !== 'pre');
    const before = sample.isEnabled;
    bar.addWaypoint(sample);
    if (e.message === 'post') sample.isEnabled = false;
    return report(p, e.message, { before, saved:sample.isEnabled, same:bar.hasWaypoint(sample) });
  }
  if (sample && ['on','off','move','again','drop'].includes(e.message)) {
    if (e.message === 'off') sample.isEnabled = false;
    if (e.message === 'on') sample.isEnabled = true;
    if (e.message === 'move') {
      const { x, y, z } = p.location;
      sample.setDimensionLocation({ dimension:p.dimension, x:x + 5, y, z:z + 10 });
    }
    if (e.message === 'drop') bar.removeWaypoint(sample);
    if (e.message === 'again' && !bar.hasWaypoint(sample)) bar.addWaypoint(sample);
    return report(p, e.message, { saved:sample.isEnabled, same:bar.hasWaypoint(sample) });
  }
  if (e.message !== 'fill' || bar.maxCount !== 256) return;
  busy = true;
  let added = 0;
  const job = system.runInterval(() => {
    if (!p.isValid) {
      system.clearRun(job);
      busy = false;
      return;
    }
    for (let j = 0; j < 8; j++) {
      if (added > 256) {
        system.clearRun(job);
        busy = false;
        report(p, 'end', { added });
        return;
      }
      try {
        bar.addWaypoint(create(p, added + 1, false));
        added++;
      } catch (error) {
        system.clearRun(job);
        busy = false;
        report(p, 'limit', { added, reason: String(error.reason || error.name) });
        system.runTimeout(() => { if (p.isValid) report(p, 'later'); }, 20);
        return;
      }
    }
  }, 1);
});
