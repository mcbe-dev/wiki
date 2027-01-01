import { png } from '../r161-190/art.mjs';

const paint = (color, gain = 1) => Array.from(Buffer.from(color, 'hex'),
  v => Math.min(255, Math.round(v * gain)));
const gold = 'ffa840', brass = 'df7b38', ink = '122630', sea = '226875', cream = 'fff0a8';

export function sun() {
  return png(16, 16, (x, y) => {
    const i = Math.abs(7.5 - x), j = Math.abs(7.5 - y);
    const d = Math.max(i, j);
    if (d < 3 && i + j < 5) return paint(y > 8 ? gold : cream);
    if (d < 4 && i + j < 6) return paint(brass);
    if ((d < 7 && d > 4 && Math.min(i, j) < 1) || (d < 6 && d > 3 && i === j)) return paint(gold);
    return [0, 0, 0, 0];
  });
}

export function kilnFace() {
  return png(32, 32, (x, y) => {
    const i = Math.min(x, 31 - x);
    if (i === 0 || y === 0 || y === 31) return paint(ink);
    if (y < 4 || y > 27) return paint(y === 1 || y === 28 ? gold : brass, y === 30 ? 0.7 : 1);
    if (i === 2 && [6, 25].includes(y)) return paint(cream);
    if (i <= 3) return paint(sea, i < 2 ? 1.3 : 0.85);
    if (y >= 10 && y <= 24 && i >= 6 + Math.max(0, 14 - y)) {
      if (i < 8 + Math.max(0, 15 - y) || y === 24) return paint(y === 10 ? gold : '984723');
      if (i < 10 || y >= 22 || y < 15) return paint(ink);
      if (i === 12 || i === 13) return paint('4a251e');
      return paint(y > 18 ? cream : gold, (x + y) % 3 === 0 ? 0.85 : 1);
    }
    if (i > 10 && y === 6) return paint(gold);
    return paint(sea, y % 6 === 4 ? 0.7 : y % 6 === 5 ? 1.12 : 1);
  });
}

export const icon = () => png(128, 128, (x, y) => {
  const i = Math.abs(Math.floor(x / 4) - 15), j = Math.abs(Math.floor(y / 4) - 15);
  const d = Math.max(i, j);
  if (d >= 14) return paint(ink);
  if (d === 13) return paint(brass);
  if (d < 6 && i + j <= 8) return paint(y < 64 ? cream : gold);
  if ((d < 11 && d > 6 && Math.min(i, j) < 2) || (d <= 8 && d > 5 && i === j)) return paint(gold);
  return paint(sea, 0.9 - y * 0.003);
});

export const strip = () => png(162, 18, (x, y) => {
  if (x === 0 || x === 161 || y === 0 || y === 17) return paint('657075');
  if (y === 1) return paint(ink);
  if (x >= 21 && x <= 122 && y >= 4 && y <= 13) {
    if (x === 21 || x === 122 || y === 4 || y === 13) return paint('81a6a4');
    return paint(y === 5 ? '101c23' : '203941');
  }
  if (x === 18 || x === 126) return paint('214150');
  return paint('143341', y > 13 ? 0.9 : 1);
});

export const beam = () => png(100, 8, (x, y) => paint(
  y === 0 ? 'ffeb91' : y > 5 ? 'df6936' : 'ffa840',
  x % 10 === 9 ? 0.82 : 1,
));

const cap = (origin, size, uv) => ({ origin, size, uv: Object.fromEntries(
  ['north', 'south', 'west', 'east', 'up', 'down'].map(side => [side, { uv, uv_size: [1, 1] }]),
) });

export const lid = {
  format_version: '1.12.0',
  'minecraft:geometry': [{
    description: {
      identifier: 'geometry.aw.kiln_lid', texture_width: 32, texture_height: 32,
      visible_bounds_width: 2, visible_bounds_height: 2, visible_bounds_offset: [0, 0.9, 0],
    },
    bones: [{
      name: 'kiln', pivot: [0, 16, 0], cubes: [
        cap([-8, 16, -8], [16, 1, 16], [3, 5]),
        cap([-6, 17, -6], [12, 1, 12], [1, 1]),
        cap([-5, 18, -5], [10, 1, 10], [4, 9]),
        cap([-2, 19, -2], [4, 1, 4], [1, 1]),
        cap([-1, 20, -1], [2, 1, 2], [15, 20]),
      ],
    }],
  }],
};
