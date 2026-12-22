import { system, world, InputButton, ButtonState } from "@minecraft/server";

// The rider supplies intent. Actual horizontal travel drives the wheels.
const previous = new Map();
const clamp = (x, limit) => Math.max(-limit, Math.min(x, limit));

function write(kart, key, value) {
  const rounded = Math.round(value * 1000) / 1000;
  if (Math.abs(kart.getProperty(key) - rounded) > 0.0005) kart.setProperty(key, rounded);
}

function drive(kart, player) {
  const p = kart.location;
  const last = previous.get(kart.id);
  const oldYaw = kart.getRotation().y;
  const a = oldYaw * Math.PI / 180;
  const fx = -Math.sin(a), fz = Math.cos(a);
  const dx = last ? p.x - last.x : 0;
  const dz = last ? p.z - last.z : 0;
  const travel = Math.hypot(dx, dz) < 1.2 ? dx * fx + dz * fz : 0;
  const input = player.inputInfo.getMovementVector();
  const steer = clamp(input.x, 1);
  const throttle = clamp(input.y, 1);
  const sliding = travel > 0.08 && player.inputInfo.getButtonState(InputButton.Jump) === ButtonState.Pressed;
  const slip = sliding ? steer : 0;

  // Positive steering means left. Heading and visible wheel angle diverge in a drift.
  const turn = steer * clamp(travel / 0.16, 1) * (sliding ? 5 : 3);
  kart.setRotation({ x: 0, y: oldYaw - turn });
  const velocity = kart.getVelocity();
  const lateral = velocity.x * fz - velocity.z * fx;
  const forward = velocity.x * fx + velocity.z * fz;
  const push = clamp(throttle * 0.42 - forward, 0.11);
  const side = -lateral * (sliding ? 0.12 : 0.8) - slip * 0.045;
  kart.applyImpulse({ x: fx * push + fz * side, y: 0, z: fz * push - fx * side });
  write(kart, "bwiki:speed", travel * 20);
  write(kart, "bwiki:steer", steer);
  write(kart, "bwiki:slip", slip);
  previous.set(kart.id, { kart, x: p.x, z: p.z });
}

system.runInterval(() => {
  const active = new Set();
  for (const player of world.getAllPlayers()) {
    const kart = player.getComponent("minecraft:riding")?.entityRidingOn;
    if (kart?.typeId !== "bwiki:kart") continue;
    active.add(kart.id);
    drive(kart, player);
  }
  for (const [id, { kart }] of previous) {
    if (active.has(id)) continue;
    previous.delete(id);
    if (kart.isValid) kart.triggerEvent("bwiki:park");
  }
}, 1);
