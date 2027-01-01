// Store the exact target on the instrument. Only the projected point is a color.
export const radius = 32;
export const marker = 197;
export const distant = 198;
export function position(location, dimension) {
  return { x:Math.floor(location.x), z:Math.floor(location.z), dimension };
}

export function project(target, here) {
  if (!target || !Number.isSafeInteger(target.x) || !Number.isSafeInteger(target.z) ||
      target.dimension !== here.dimension) return;
  const dx = target.x - here.x, dz = target.z - here.z;
  const scale = radius / Math.max(radius, Math.abs(dx), Math.abs(dz));
  return [radius + Math.round(dx * scale),radius + Math.round(dz * scale),scale < 1 ? distant : marker];
}

export function tint(point) {
  const [x,z,s] = point || [0,0,0];
  return { red:x/255, green:z/255, blue:s/255 };
}

export function matches(color, point) {
  if (!color) return false;
  const rgb = [color.red,color.green,color.blue];
  return rgb.every((c,i)=>Math.round(c*255)===(point?.[i] ?? 0));
}
