export const pad = 'bellhop:pad';
export const face = 'bellhop:face';
export const limit = 32;

export function floorPoint(position) {
  const y = Math.round(position.y);
  if (Math.abs(y - position.y) > 0.065) return;
  return { x: Math.floor(position.x), y: y - 1, z: Math.floor(position.z) };
}

export function destination(get, base, sign) {
  if (sign !== -1 && sign !== 1) return { status: 'invalid' };
  if (get(base) !== pad) return { status: 'gone' };
  const { x, z } = base;
  for (let distance = 1; distance <= limit; distance++) {
    const y = base.y + distance * sign;
    const type = get({ x, y, z });
    if (!type) return { status: 'end' };
    if (type !== pad) continue;
    if (distance < 3 || get({ x, y: y + 1, z }) !== 'minecraft:air' ||
        get({ x, y: y + 2, z }) !== 'minecraft:air') return { status: 'blocked' };
    return { status: 'go', to: { x: x + 0.5, y: y + 1, z: z + 0.5 }, distance: distance * sign };
  }
  return { status: 'end' };
}
