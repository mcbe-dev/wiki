// @minecraft/server live observation probe for Windows BDS / Client 1.26.71.1
// Purpose: collect >= 100 per-tick JSONL samples to promote `rebuilt` models
//          (knockback_model.py, movement_swim_elytra_model.py) to `observed`.
//
// Usage:
//   1. Include in a Behavior Pack targeting @minecraft/server 2.x (or 1.x).
//   2. Load into a disposable test world and perform:
//      - Walking/sprinting/jumping on stone, ice, blue_ice, soul_sand, honey_block
//      - Swimming (surface & submerged), Depth Strider 0..3, bubble columns
//      - Elytra glide + Firework boost (Flight 1..3), Riptide 1..3
//      - Melee hits (normal, sprint, Knockback I/II, crit), Punch arrows, TNT/Wind Charge
//   3. Capture stdout/content log lines prefixed with "[PHYSICS_PROBE] ".
//   4. Compare logged JSON payloads against Python models.

import { world, system } from "@minecraft/server";

const PREFIX = "[PHYSICS_PROBE] ";
const MAX_SAMPLES = 2000;
let sampleCount = 0;
let lastFallDistance = new Map();

function round4(n) {
  return Math.round(n * 10000) / 10000;
}

function vec3Obj(v) {
  return { x: round4(v.x), y: round4(v.y), z: round4(v.z) };
}

function emit(record) {
  if (sampleCount >= MAX_SAMPLES) {
    return;
  }
  sampleCount += 1;
  console.warn(PREFIX + JSON.stringify({ n: sampleCount, tick: system.currentTick, ...record }));
}

// Per-tick player kinematics observer
system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    const loc = player.location;
    const vel = player.getVelocity();
    const rot = player.getRotation();
    const fallDist = typeof player.fallDistance === "number" ? player.fallDistance : null;
    const prevFall = lastFallDistance.get(player.id) ?? 0;
    if (fallDist !== null) {
      lastFallDistance.set(player.id, fallDist);
    }

    const moving = Math.abs(vel.x) > 1e-4 || Math.abs(vel.y) > 1e-4 || Math.abs(vel.z) > 1e-4;
    const stateInteresting =
      moving ||
      Boolean(player.isSwimming) ||
      Boolean(player.isGliding) ||
      Boolean(player.isInWater) ||
      Boolean(player.isSprinting) ||
      Boolean(player.isSneaking) ||
      (fallDist !== null && fallDist !== prevFall);

    if (!stateInteresting) {
      continue;
    }

    emit({
      kind: "tick",
      id: player.id,
      type: player.typeId,
      loc: vec3Obj(loc),
      vel: vec3Obj(vel),
      rot: { pitch: round4(rot.x), yaw: round4(rot.y) },
      onGround: Boolean(player.isOnGround),
      inWater: Boolean(player.isInWater),
      swimming: Boolean(player.isSwimming),
      gliding: Boolean(player.isGliding),
      sprinting: Boolean(player.isSprinting),
      sneaking: Boolean(player.isSneaking),
      falling: Boolean(player.isFalling),
      jumping: Boolean(player.isJumping),
      fallDistance: fallDist === null ? null : round4(fallDist),
    });
  }
}, 1);

// Damage / knockback event observer
world.afterEvents.entityHurt.subscribe((ev) => {
  const victim = ev.hurtEntity;
  const src = ev.damageSource;
  const attacker = src.damagingEntity;
  const vVel = victim.getVelocity();
  const aVel = attacker ? attacker.getVelocity() : null;

  emit({
    kind: "hurt",
    victimId: victim.id,
    victimType: victim.typeId,
    victimLoc: vec3Obj(victim.location),
    victimVel: vec3Obj(vVel),
    victimOnGround: Boolean(victim.isOnGround),
    cause: String(src.cause),
    damage: round4(ev.damage),
    attackerId: attacker ? attacker.id : null,
    attackerType: attacker ? attacker.typeId : null,
    attackerLoc: attacker ? vec3Obj(attacker.location) : null,
    attackerVel: aVel ? vec3Obj(aVel) : null,
    attackerSprinting: attacker ? Boolean(attacker.isSprinting) : null,
    projectileType: src.damagingProjectile ? src.damagingProjectile.typeId : null,
  });
});

// Cleanup cached fall distances on player leave
world.afterEvents.playerLeave.subscribe((ev) => {
  lastFallDistance.delete(ev.playerId);
});

emit({ kind: "ready", maxSamples: MAX_SAMPLES });
