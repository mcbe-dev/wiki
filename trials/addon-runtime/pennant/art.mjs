import { png } from '../lumen/art.mjs';

const codes = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553',
  1: '26227', 2: '71747', 3: '71717', 4: '55711', 5: '74717', 6: '74757', 7: '71122',
};

const clear = [0, 0, 0, 0];
export function badge(key) {
  const code = codes[key];
  if (!code) throw Error('Unknown label');
  return png(16, (x, y) => {
    const col = (x - 5) >> 1, row = (y - 3) >> 1;
    if (col >= 0 && col < 3 && (+code[row] & (4 >> col))) return [214, 233, 252, 255];
    if (x < 1 || x >= 15 || y < 1 || y >= 15) return clear;
    return [24, 43, 65, 255];
  });
}

export function arrow() {
  return png(32, (x, y) => {
    if (x < 2 || x >= 30) return clear;
    if (x < 8 && y >= 3 && y < 9) return [235, 88, 222, 255];
    const d = Math.abs(y - 15.5);
    if (x >= 16 && d < (30 - x) * 0.86) return [255, 182, 44, 255];
    if (x < 16 && d <= 3) return [25, 224, 202, 255];
    return clear;
  });
}

export function paint() {
  return png(8, (x, y) => (x === 0 || y === 0 || x === 7 || y === 7)
    ? [177, 207, 241, 255] : [39, 96, 154, 255]);
}
