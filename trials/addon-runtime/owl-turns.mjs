// Each row holds capture start and end in wall-clock milliseconds and the three [beakX, chestY] pairs.
export function headTurns(frames, column, start = 1600, duration = Infinity) {
  if (!Number.isInteger(column) || column < 0 || column > 2) throw Error('Column');
  const idle = [150.5, 309.5, 468.5][column];
  const screen = frames.filter(([lo, hi]) => lo >= start && hi <= start + duration);
  if (screen.length === 0) throw Error('Missing frames');
  const groups = [], y = [], activeY = [], neutralY = [];
  let samples = 0, missing = 0, maxGap = 0, maxRequest = 0, prev, current;
  for (const [lo, hi, ...pairs] of screen) {
    if (!Number.isFinite(lo + hi) || lo > hi || (prev && lo < prev.lo)) throw Error('Bad time');
    maxRequest = Math.max(maxRequest, hi - lo);
    const [x, chest] = pairs[column];
    if (prev) maxGap = Math.max(maxGap, lo - prev.lo);
    if (x === null || chest === null) {
      current = null;
      missing++;
    } else {
      y.push(chest);
      if (x < idle - 9) {
        samples++;
        activeY.push(chest);
        if (!current || lo - prev.lo > 520) {
          current = { lo, hi, frames: 0 };
          groups.push(current);
        }
        current.frames++;
        current.hi = hi;
      } else {
        current = null;
        neutralY.push(chest);
      }
    }
    prev = { lo, hi };
  }
  const onset = groups.filter(g => g.frames >= 2).map(g => g.lo);
  const range = xs => xs.length ? [Math.min(...xs), Math.max(...xs)] : [];
  return { count: screen.length, maxGap, maxRequest, missing, samples, y: range(y), activeY: range(activeY),
    neutralY: range(neutralY), onset, intervals: onset.slice(1).map((t, i) => t - onset[i]) };
}
