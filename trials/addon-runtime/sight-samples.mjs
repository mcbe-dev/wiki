// Three vertically separated samples. This is an occlusion hint for nearby terrain.
export function sampleSight(eye, target, span, mode, trace) {
  if (!['near', 'deep', 'terrain', 'center', 'bands'].includes(mode) || !Number.isFinite(span) || span < 0.5) throw Error('mode or span');
  const samples = [];
  function clear(i) {
    const x = target.x - eye.x, y = target.y - eye.y + (i - 1) * span, z = target.z - eye.z;
    const distance = Math.hypot(x, y, z);
    if (distance < 0.01) return true;
    const unit = { x: x / distance, y: y / distance, z: z / distance };
    const limit = Math.min(60, distance);
    // Older ray paths can stop after a fixed number of cell boundaries.
    const budget = Math.ceil(limit * (Math.abs(unit.x) + Math.abs(unit.y) + Math.abs(unit.z))) + 3;
    const hit = trace(eye, unit, budget, limit);
    if (hit === null) {
      samples.push({ i, limit, budget, status: 'unknown' });
      return false;
    }
    if (hit === undefined) {
      samples.push({ i, limit, budget, status: 'clear' });
      return true;
    }
    // Compare the first block's near face, so the extra traversal budget cannot hide a nearer target.
    const entry = Math.max(0, ...['x', 'y', 'z'].map(axis =>
      !unit[axis] ? -Infinity : (hit[axis] + (unit[axis] < 0 ? 1 : 0) - eye[axis]) / unit[axis]));
    const blocked = entry < limit;
    samples.push({ i, limit, budget, entry, block: [hit.x, hit.y, hit.z], type: hit.typeId, status: blocked ? 'blocked' : 'beyond' });
    return !blocked;
  }
  let mask = 7;
  if (mode === 'center') mask = clear(1) ? 7 : 0;
  if (mode === 'bands') mask = [0, 1, 2].reduce((bits, i) => bits | (clear(i) ? 1 << i : 0), 0);
  return { mask, depth: mode === 'terrain' ? 128 : mode === 'deep' ? 64 : 16, samples };
}
