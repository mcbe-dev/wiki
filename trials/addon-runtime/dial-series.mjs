// Angles are measured clockwise from the top of each printed scale.
export function dialSeries(points, index) {
  if (![0, 1].includes(index) || points.length < 2) throw Error('Dial samples');
  const delta = (a, b) => (b - a + 540) % 360 - 180;
  const frames = points.map(r => r.dials[index]);
  const between = frames.slice(1).map(([, angle], i) => delta(frames[i][1], angle));
  const fromMark = frames.map(([n, angle]) => Math.abs(delta(n * 6, angle)));
  const round = n => Number(n.toFixed(2));
  return {
    samples: frames.length, marks: new Set(frames.map(([n]) => n)).size,
    stationary: between.filter(d => Math.abs(d) < 0.1).length,
    min: round(Math.min(...between)), max: round(Math.max(...between)),
    maxDistanceFromMark: round(Math.max(...fromMark))
  };
}
