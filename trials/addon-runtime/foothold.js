import { ButtonState, GameMode, InputButton, system, world } from '@minecraft/server';
import { axis, cap, cooldown, costs, inspect, refill, refillAt, route } from './foothold-plan.js';

const runners = new Map();
let trace = (player, event, ...data) => {};

// The optional test harness uses this hook. A normal pack never invokes it.
export function observe(callback) { trace = callback; }

function holding(p) {
  return p.getComponent('minecraft:inventory')?.container?.getItem(p.selectedSlotIndex)?.typeId === 'aw:grip';
}
function eligible(p) {
  return p.getGameMode() === GameMode.Survival && !p.isFlying && !p.isGliding &&
    !p.isSwimming && !p.isInWater && !p.isClimbing && !p.isSleeping && !p.hasComponent('minecraft:riding');
}
function layout(p, req) {
  return inspect((x, y, z) => p.dimension.getBlock({ x, y, z })?.typeId, req.start, req.dir, req.jump);
}
function tooFar(a, b) {
  return Math.abs(a.x - b.x) > 0.06 || Math.abs(a.z - b.z) > 0.06;
}
function report(p, s, label) {
  p.onScreenDisplay.setActionBar('Grip  ' + s.energy + '/' + cap + '   ' + label);
}
function stop(p, s, reason) {
  const job = s.job;
  if (job?.index) {
    s.ready = system.currentTick + cooldown;
    s.refill = refillAt(system.currentTick);
  }
  s.job = undefined;
  s.pending = undefined;
  s.ground = undefined;
  trace(p, 'stop', reason, job?.index ?? 0, s.energy);
  report(p, s, reason);
}
function begin(p, s) {
  const req = s.pending;
  s.pending = undefined;
  const pos = p.location;
  const y = pos.y - req.start.y;
  if (tooFar(pos, req.start) || y < -0.03 || y > (req.jump ? 1.28 : 0.05)) return stop(p, s, 'origin');
  const move = layout(p, req);
  if (!Object.prototype.hasOwnProperty.call(costs, move)) return stop(p, s, move);
  if (s.energy < costs[move]) return stop(p, s, 'stamina');
  const points = route(move, req.start, req.dir, pos.y);
  s.job = { ...req, move, points, index: 0 };
  trace(p, 'begin', move, points.length, s.energy);
}
function advance(p, s) {
  const job = s.job;
  const prev = job.points[job.index - 1];
  if (prev && (tooFar(p.location, prev) || Math.abs(p.location.y - prev.y) > 0.22)) return stop(p, s, 'drift');
  if (prev && layout(p, job) !== job.move) return stop(p, s, 'changed');
  if (!p.tryTeleport(job.points[job.index], { checkForBlocks: true, keepVelocity: false })) {
    return stop(p, s, 'teleport');
  }
  job.index++;
  if (job.index === 1) {
    // A partial move still changes position. Charge only after the first accepted step.
    s.energy -= costs[job.move];
    p.playAnimation('animation.aw_grip.' + job.move, { controller: 'aw_grip', blendOutTime: 0.05 });
    report(p, s, job.move);
  }
  trace(p, 'step', job.index);
  if (job.index === job.points.length) stop(p, s, job.move);
}

world.afterEvents.playerButtonInput.subscribe(({ player: p, button, newButtonState }) => {
  if (newButtonState !== ButtonState.Pressed ||
      (button !== InputButton.Jump && button !== InputButton.Sneak)) return;
  const s = runners.get(p.id);
  if (!s || !holding(p) || !eligible(p)) return;
  const now = system.currentTick;
  trace(p, 'key', button, s.energy);
  if (s.job || now < s.ready) {
    const reason = s.job ? 'busy' : 'cooldown';
    trace(p, 'ignore', reason, Math.max(0, s.ready - now));
    report(p, s, reason);
    return;
  }
  if (!s.pending) {
    // The after-event may arrive once a vanilla jump is already in progress.
    if (!s.ground || now - s.ground.tick > 2 || s.ground.dimension !== p.dimension.id) {
      trace(p, 'ignore', 'ground');
      return;
    }
    s.pending = { ...s.ground, dir: axis(p.getViewDirection()), jump: false, at: now };
  }
  if (button === InputButton.Jump) s.pending.jump = true;
});

function tick(p, s, now) {
  const request = s.job ?? s.pending;
  if (!s.job) {
    const before = s.energy;
    refill(s, now);
    if (before !== s.energy) {
      trace(p, 'refill', s.energy);
      if (holding(p)) report(p, s, '+');
    }
  }
  if (!holding(p) || !eligible(p) || (request && request.dimension !== p.dimension.id)) {
    if (request) stop(p, s, 'exit');
    s.ground = undefined;
    return;
  }
  if (s.pending && now - s.pending.at >= 2) begin(p, s);
  if (s.job) return advance(p, s);
  if (!s.pending && p.isOnGround && Math.abs(p.location.y - Math.round(p.location.y)) < 0.03) {
    s.ground = { start: { ...p.location, y: Math.round(p.location.y) }, dimension: p.dimension.id, tick: now };
  }
}

system.runInterval(() => {
  for (const p of world.getAllPlayers()) {
    if (!runners.has(p.id)) runners.set(p.id, { energy: cap, ready: 0, refill: 0 });
    const s = runners.get(p.id);
    try { tick(p, s, system.currentTick); }
    catch {
      if (p.isValid) stop(p, s, 'unavailable');
    }
  }
}, 1);
world.afterEvents.playerLeave.subscribe(e => runners.delete(e.playerId));
