function median(rows, index) {
  const v = rows.map(r => r[index]).sort((a, b) => a - b);
  const middle = Math.floor(v.length / 2);
  return v.length % 2 ? v[middle] : (v[middle - 1] + v[middle]) / 2;
}

export function summarizeTrail(samples) {
  for (const [i, r] of samples.entries()) {
    if (r.length !== 4 || !r.every(Number.isFinite) || (i && r[0] <= samples[i - 1][0])) {
      throw Error('Invalid time or memory counters');
    }
  }
  function span(start) {
    const within = samples.filter(([t]) => t >= start * 1000 && t < (start + 9) * 1000);
    if (within.length < 7) throw Error('Missing samples');
    return [median(within, 1), median(within, 2)];
  }
  const before = span(-9), early = span(5), late = span(50), after = span(85);
  const delta = v => v.map((k, i) => (Math.round(10 * (k - before[i]) / 1024) || 0) / 10);
  return { beforeKiB: before, earlyMiB: delta(early), lateMiB: delta(late), afterMiB: delta(after) };
}
