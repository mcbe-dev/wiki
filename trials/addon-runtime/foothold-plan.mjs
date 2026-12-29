// One straight lane, ordinary full blocks only. Coordinates refer to the player's feet.
const floor = new Set(['stone', 'smooth_stone', 'cobblestone', 'grass_block', 'dirt',
  'white_concrete', 'orange_concrete', 'cyan_concrete'].map(id => 'minecraft:' + id));
const air = 'minecraft:air';
export const costs = { roll: 2, vault: 3, climb: 4 };
export const cap = 6, cooldown = 14;
export const refillAt = tick => tick + 80;

export function refill(state, now) {
  if (state.energy >= cap || now < state.refill) return;
  const gained = 1 + Math.floor((now - state.refill) / 20);
  state.energy = Math.min(cap, state.energy + gained);
  state.refill += gained * 20;
}

export function axis(view) {
  if (Math.abs(view.x) >= 0.96) return { x: Math.sign(view.x), z: 0 };
  if (Math.abs(view.z) >= 0.96) return { x: 0, z: Math.sign(view.z) };
}

// Each face of the standing body is padded to 0.38 from the center.
// Reject even one missing support or obstructed column in the entire corridor.
export function inspect(read, start, dir, jump) {
  if (!dir) return 'direction';
  const along = dir.x ? start.x : start.z;
  const across = dir.x ? start.z : start.x;
  if (Math.abs(along - Math.floor(along) - 0.5) > 0.1) return 'center';
  function at(step, y, side = Math.floor(across)) {
    return read(dir.x ? Math.floor(start.x) + step * dir.x : side,
      start.y + y, dir.z ? Math.floor(start.z) + step * dir.z : side);
  }
  let rise = 0;
  if (jump) {
    if (!floor.has(at(1, 0))) return 'no-face';
    rise = floor.has(at(1, 1)) ? 2 : 1;
  }
  for (let side = Math.floor(across - 0.38); side <= Math.floor(across + 0.38); side++) {
    for (let step = 0; step <= (rise === 2 ? 1 : 2); step++) {
      if (!floor.has(at(step, -1, side))) return 'floor';
      // Ordinary jump input can already lift the feet above one block before the first step.
      const top = jump && step === 0 ? 3 : rise + 1;
      for (let y = 0; y <= top; y++) {
        const block = at(step, y, side);
        if (step === 1 && y < rise) {
          if (!floor.has(block)) return 'edge';
        } else if (block !== air) return 'blocked';
      }
    }
  }
  return ['roll', 'vault', 'climb'][rise];
}

export function route(move, start, dir, feet) {
  const points = [];
  const point = (d, y) => ({ x: start.x + dir.x * d, y: start.y + y, z: start.z + dir.z * d });
  let distance = 0, height = feet - start.y;
  function line(to, up, count) {
    for (let n = 1; n <= count; n++) {
      points.push(point(distance + (to - distance) * n / count, height + (up - height) * n / count));
    }
    distance = to;
    height = up;
  }
  if (move === 'roll') line(2, 0, 10);
  if (move === 'vault') {
    line(0, 1.14, 4);
    line(2, 1.14, 8);
    line(2, 0, 4);
  }
  if (move === 'climb') {
    line(0, 2.14, 8);
    line(1, 2.14, 5);
    line(1, 2, 1);
  }
  return points;
}
