import { LinearSpline, system, world } from '@minecraft/server';

// Public commands use ordinary setCamera yaw in degrees. Only horizontal paths of sight here.
export function splineYaw(yaw) {
  return (((180 - yaw) % 360) + 360) % 360;
}
const pending = new Map();
const seconds = 5;
const gap = seconds * 20 + 20;
function show(player, yaw) {
  const entry = { next: undefined, stopped: false };
  const location = player.getHeadLocation();
  const { x, y, z } = location;
  const path = new LinearSpline();
  path.controlPoints = [location, { x, y: y + 1.5, z }, { x, y: y + 3, z }];
  const heading = splineYaw(yaw);
  const animation = {
    progressKeyFrames: [
      { alpha: 0, timeSeconds: 0 },
      { alpha: 1, timeSeconds: seconds },
    ],
    rotationKeyFrames: [0, seconds].map((timeSeconds) => ({
      rotation: { x: 0, y: heading, z: 0 },
      timeSeconds,
    })),
  };
  const id = player.id;
  try {
    player.camera.clear();
    player.camera.setCamera('minecraft:free', { location, rotation: { x: 0, y: yaw } });
    player.camera.playAnimation(path, { animation, totalTimeSeconds: seconds });
  } catch (e) {
    if (player.isValid) player.camera.clear();
    throw e;
  }
  pending.set(id, entry);
  const start = system.currentTick;
  system.runTimeout(() => {
    if (pending.get(id) !== entry) return;
    pending.delete(id);
    if (!player.isValid) return;
    if (!entry.stopped) player.camera.clear();
    if (entry.next !== undefined) show(player, entry.next);
  }, gap);
  player.onScreenDisplay.setActionBar('Yaw ' + yaw + '  |  spline ' + heading);
  console.warn('[azimuth] ' + JSON.stringify({ op: 'start', t: start, yaw, heading }));
}
function request(player, value) {
  const entry = pending.get(player.id);
  if (value === 'stop') {
    if (entry) {
      entry.next = undefined;
      if (!entry.stopped) player.camera.clear();
      entry.stopped = true;
      player.onScreenDisplay.setActionBar('');
      console.warn('[azimuth] ' + JSON.stringify({ op: 'stop', t: system.currentTick }));
    }
    return;
  }
  if (!/^-?\d{1,3}(?:\.\d+)?$/.test(value) || Math.abs(Number(value)) > 360) {
    player.sendMessage('Use /scriptevent aw:azimuth <yaw -360..360> or stop');
    return;
  }
  const yaw = Number(value);
  if (entry) {
    entry.next = yaw;
    player.onScreenDisplay.setActionBar('Next yaw ' + yaw);
    console.warn('[azimuth] ' + JSON.stringify({ op: 'queue', t: system.currentTick, yaw }));
  } else show(player, yaw);
}
world.afterEvents.playerLeave.subscribe(({ playerId }) => pending.delete(playerId));
system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity, message }) => {
  if (id !== 'aw:azimuth' || sourceEntity?.typeId !== 'minecraft:player') return;
  system.run(() => {
    if (sourceEntity.isValid) request(sourceEntity, message.trim());
  });
});
