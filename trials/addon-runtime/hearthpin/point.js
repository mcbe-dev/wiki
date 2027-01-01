// Store block X/Z, the player's block Y, and the dimension together.
export const slots = [1, 2, 3];
export const property = n => 'hp:pin_' + n;
export const safe = n => Number.isInteger(n) && Math.abs(n) < 30000000;

export function point(dimension, x, y, z) {
  if (typeof dimension !== 'string' || !dimension || !safe(x) || !safe(z)
      || !Number.isFinite(y) || y < -1024 || y >= 1024) return;
  return { dimension, x, y: Math.floor(y), z };
}

export function unpack(raw) {
  if (typeof raw !== 'string') return;
  let p;
  try { p = JSON.parse(raw); } catch { return; }
  return p && point(p.dimension, p.x, p.y, p.z);
}

// Bedrock yaw increases from south (+Z) toward west (-X).
export function direction(origin, yaw, pin) {
  const dx = pin.x + 0.5 - origin.x;
  const dz = pin.z + 0.5 - origin.z;
  const blocks = Math.hypot(dx, dz);
  if (blocks < 1) return { meters: 0, degrees: 0, turn: 'near' };
  const angle = Math.atan2(-dx, dz) * 180 / Math.PI - yaw;
  const delta = ((angle % 360 + 540) % 360) - 180;
  const degrees = Math.round(Math.abs(delta));
  const turn = degrees < 3 ? 'ahead' : degrees === 180 ? 'behind' : delta > 0 ? 'right' : 'left';
  return { meters: Math.round(blocks), degrees, turn };
}

export function label(lang, n, pin, position, yaw, dim) {
  const ko = lang === 'ko';
  const title = ['','§b1','§62','§d3'][n] + '§r  ';
  if (!pin) return title + (ko ? '비어 있음' : 'Empty');
  if (pin.dimension !== dim) return title + pin.dimension + ' · ' + pin.x + ', ' + pin.z;
  const { meters, degrees, turn } = direction(position, yaw, pin);
  const words = ko
    ? { near:'도착', ahead:'정면', behind:'뒤로 돌아보세요', left:'왼쪽', right:'오른쪽' }
    : { near:'Here', ahead:'Ahead', behind:'Turn around', left:'Left', right:'Right' };
  const angle = turn === 'left' || turn === 'right' ? ' ' + degrees + '°' : '';
  return title + words[turn] + angle + '  ·  ' + meters + ' m  ·  ' + pin.x + ', ' + pin.z;
}
