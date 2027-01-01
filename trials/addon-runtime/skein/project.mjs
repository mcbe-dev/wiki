// Use the same 1700 x 900 crop as the two charts. A 3.45-block column step
// spans about 345 px and a 1.9-block row step 195 px at depth 9.
const fx = 900,
  fy = (9 * 195) / 1.9;
const colors = [
  [255, 158, 43],
  [40, 255, 255],
  [40, 150, 255],
];
const rad = Math.PI / 180;

export const cameras = {
  // distance, camera height above centre, down angle, centre x from camera, view sign
  cage: [6, 2.4, 21.8, 0, 1],
  near: [4.7, 1.7, 19.89, 0, 1],
  left: [6.5, 1.2, 10.65, 2.4, -1],
  right: [6.5, 1.2, 10.65, -2.4, -1],
};

// Construct a point set independently of the serial counter in cage.mjs.
// Four lines per axis, each with 16 points including both ends.
// At the eight corners any of the three axis colours may cover the other two.
export function reference() {
  const points = [];
  for (let axis = 0; axis < 3; axis++) {
    for (const a of [-0.5, 0.5])
      for (const b of [-0.5, 0.5]) {
        for (let i = 0; i < 16; i++) {
          const corner = i === 0 || i === 15;
          if (axis && corner) continue;
          const xyz = [a, b];
          xyz.splice(axis, 0, i / 15 - 0.5);
          points.push({ xyz, colors: corner ? colors : [colors[axis]] });
        }
      }
  }
  return points;
}
const points = reference();

export function score(pixel, view, hundredths) {
  const [dist, height, pitch, offset, sign] = cameras[view];
  const cp = Math.cos(pitch * rad),
    sp = Math.sin(pitch * rad);
  const time = hundredths / 100;
  const angle = time * 24 * rad,
    ca = Math.cos(angle),
    sa = Math.sin(angle);
  const size = 2.3 + 0.45 * Math.sin((time * Math.PI) / 2),
    rise = 0.17 * Math.cos((time * Math.PI) / 2);
  let hits = 0,
    visible = 0;
  for (const point of points) {
    const [a, b, c] = point.xyz;
    const x = sign * (offset + size * (a * ca - c * sa));
    const y = b * size + rise - height;
    const z = dist - sign * size * (a * sa + c * ca);
    const depth = z * cp - y * sp;
    const px = Math.round(853 + (fx * x) / depth);
    const py = Math.round(447 - (fy * (y * cp + z * sp)) / depth);
    if (px < 0 || px >= 1700 || py < 0 || py >= 900) continue;
    visible++;
    const [r, g, blue] = pixel(px, py, 0);
    if (point.colors.some(([rr, gg, bb]) => Math.abs(r - rr) + Math.abs(g - gg) + Math.abs(blue - bb) < 45))
      hits++;
  }
  return { hundredths, hits, visible };
}

// Use every candidate age in [0, 24). No time stamps enter the fit.
// The first maximum is reported. A different pose may project to the same location.
export function fit(pixel, view) {
  const scores = Array.from({ length: 2400 }, (_, age) => score(pixel, view, age));
  const best = scores.reduce((prev, next) => (next.hits > prev.hits ? next : prev));
  const outside = Math.max(
    ...scores.map((s) => (Math.abs(s.hundredths - best.hundredths) > 20 ? s.hits : 0)),
  );
  return { ...best, outside };
}
