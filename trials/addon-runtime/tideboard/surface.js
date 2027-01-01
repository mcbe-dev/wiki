// Texture at 64 pixels per block on a vertical, yaw-only actor.
// The front lies 2 model units (1/8 block) outward from the origin.
export const screen = { width: 160, height: 104, ppu: 64, top: 30 / 16, depth: 2 / 16 };
export const keys = [
  { left: 10, label: 'AIR', effect: 'water_breathing' },
  { left: 59, label: 'EYE', effect: 'night_vision' },
  { left: 108, label: 'FIN', effect: 'speed' }
];
export const key = { width: 42, top: 28, bottom: 88 };

export function pick(eye, dir, origin, yaw) {
  const angle = yaw * Math.PI / 180;
  const s = Math.sin(angle), c = Math.cos(angle);
  const x = eye.x - origin.x, z = eye.z - origin.z;
  const approach = dir.x * s - dir.z * c;
  // Reject grazing angles, the back and very distant interactions.
  if (!(approach >= 0.25)) return;
  const t = (-x * s + z * c - screen.depth) / approach;
  if (!(t > 0 && t <= 4)) return;
  const u = screen.width / 2 + screen.ppu * ((x + t * dir.x) * c + (z + t * dir.z) * s);
  const v = screen.ppu * (screen.top - (eye.y - origin.y + t * dir.y));
  const index = v >= key.top && v < key.bottom
    ? keys.findIndex(k => u >= k.left && u < k.left + key.width)
    : -1;
  return { t, u, v, index };
}

// Compare the distance to the first solid block against the panel plane.
// Recover the normal-axis component on full blocks even if the ray returns 0.
export function blocked(eye, hit, t) {
  if (!hit) return false;
  const { x, y, z } = hit.block.location;
  const f = hit.faceLocation;
  const dx = x + (hit.face === 'East' ? 1 : hit.face === 'West' ? 0 : f.x) - eye.x;
  const dy = y + (hit.face === 'Up' ? 1 : hit.face === 'Down' ? 0 : f.y) - eye.y;
  const dz = z + (hit.face === 'South' ? 1 : hit.face === 'North' ? 0 : f.z) - eye.z;
  return Math.hypot(dx, dy, dz) < t;
}
