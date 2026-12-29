import { InputButton, ButtonState, world, system } from '@minecraft/server';

// A ground press starts one flight. Ignore releases, stale takeoffs and ledge falls.
export function advance(s, t, ground, vy, pressed) {
  if (ground) {
    if (s.air) delete s.start;
    s.air = false;
    s.floor = t;
    if (pressed) s.start = t;
    return false;
  }
  if (!s.air) {
    if (s.start !== undefined && t - s.start > 4) delete s.start;
    if (s.start === undefined && pressed && vy > 0 && t - s.floor <= 2) {
      s.start = t;
    }
    if (vy > 0 && s.start !== undefined) s.air = true;
    return false;
  }
  if (!pressed || s.start === undefined || t === s.start) return false;
  delete s.start;
  return true;
}

export function impulse(mode, vy, yaw) {
  if (mode === 'jump') return { x: 0, y: 0.42 - vy, z: 0 };
  const a = yaw * Math.PI / 180;
  return { x: -Math.sin(a) * 0.65, y: 0.14 - vy, z: Math.cos(a) * 0.65 };
}

export function register(onBoost, observe = () => {}) {
  const states = new Map();
  function read(p, e) {
    const mode = p.hasTag('aw:hop_jump') ? 'jump' : p.hasTag('aw:hop_dash') ? 'dash' : '';
    if (!mode || p.isFlying || p.isGliding || p.isInWater || p.isClimbing || p.getComponent('minecraft:riding')) {
      states.delete(p.id);
      return;
    }
    const s = states.get(p.id)?.mode === mode ? states.get(p.id) : { mode };
    states.set(p.id, s);
    const vy = p.getVelocity().y;
    const ready = advance(s, system.currentTick, p.isOnGround, vy, e?.newButtonState === ButtonState.Pressed);
    observe(p, e, s, ready);
    if (ready) onBoost(p, mode, impulse(mode, vy, p.getRotation().y));
  }
  world.afterEvents.playerButtonInput.subscribe(e => {
    if (e.button === InputButton.Jump) read(e.player, e);
  });
  system.runInterval(() => {
    for (const p of world.getAllPlayers()) read(p);
  }, 1);
  world.afterEvents.playerLeave.subscribe(e => states.delete(e.playerId));
  world.afterEvents.playerSpawn.subscribe(e => states.delete(e.player.id));
  world.afterEvents.playerDimensionChange.subscribe(e => states.delete(e.player.id));
  return p => states.delete(p.id);
}
