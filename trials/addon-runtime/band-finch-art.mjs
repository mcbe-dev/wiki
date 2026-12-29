import { png } from '../r161-190/art.mjs';

export const palette = [
  // Array index is the palette slot. Each row gives an item stem, is_color name and authored RGB.
  ['white', 'white', 'f4f5ef'], ['orange', 'orange', 'fc892f'], ['magenta', 'magenta', 'cc55bf'],
  ['light_blue', 'light_blue', '66bbed'], ['yellow', 'yellow', 'ffe35a'], ['lime', 'light_green', 'a5dc45'],
  ['pink', 'pink', 'ff9dbb'], ['gray', 'gray', '56606d'], ['light_gray', 'silver', 'a9b5b8'],
  ['cyan', 'cyan', '139699'], ['purple', 'purple', '915acf'], ['blue', 'blue', '375ade'],
  ['brown', 'brown', '915832'], ['green', 'green', '408446'], ['red', 'red', 'e33b47'],
  ['black', 'black', '1b2133'],
].map(([name, filter, rgb], index) => ({ index, name, filter, rgb, item: 'minecraft:' + name + '_dye' }));

const colors = {
  n: '142539', b: '1f3e55', l: '355872', o: '337f90', t: '47b7b3', i: '94ebcf',
  c: 'efd6a0', w: 'fff0ca', y: 'ffc250', h: 'fff7dd', r: 'cb662d', p: 'e99472', k: '0b1626',
};
const rgb = hex => Array.from(Buffer.from(hex, 'hex'));
const shade = (value, gain) => value.map(v => Math.min(255, Math.round(v * gain)));
const face = [
  'bbbbboobbbbb', 'bboooooooobb', 'boowwoowwoob', 'bowwwwwwwwob', 'bwnnwwwwnnwb',
  'bwhkwwwwkhwb', 'bwkkwwwwkkwb', 'bppwwwwwwppb', 'bbwwwwwwwwbb', 'bbbbwwwwbbbb',
];
const bib = [
  'bwwwwwwb', 'wwwwwwww', 'wwwccwww', 'wwwwwwww',
  'wcwwwwcw', 'wwcwwcww', 'wwwwwwww', 'bccccccb',
];
const wing = [
  'booooobb', 'oottttoo', 'ttiiitto', 'ttotttto', 'oootooto',
  'booooooo', 'bboloolo', 'bbloollo', 'bblbblbb',
];
const art = { head: [0, 16, face], bib: [14, 16, bib], wing: [24, 16, wing] };

export function bodyTexture() {
  return png(32, 32, (x, y) => {
    for (const [i, j, rows] of Object.values(art)) {
      const line = rows[y - j];
      const tone = line?.[x - i];
      if (tone) return rgb(colors[tone]);
    }
    const base = rgb(Object.values(colors)[(x >> 2) + (y >> 2) * 8] ?? colors.b);
    return shade(base, [1.02, 1, 1, 0.96][y & 3]);
  });
}

export function icon() {
  return png(128, 128, (i, j) => {
    const x = (i >> 2) - 4, y = (j >> 2) - 5;
    const background = shade([29, 88, 113], 0.92 + (31 - (j >> 2)) / 85);
    if ((x === 11 || x === 12) && y >= 13 && y < 16) return rgb(colors.y);
    if (x >= 10 && x < 14 && y >= 13 && y < 15) return rgb(colors.r);
    if (x >= 9 && x < 15 && y >= 11 && y < 14) return rgb(colors.y);
    if (y >= 19 && y < 25 && x >= 0 && x < 24) {
      if (x >= 10 && x <= 13 && y > 19 && y < 24) return rgb(colors.y);
      return rgb(palette[Math.floor(x / 6) * 3 + 2].rgb);
    }
    const tone = face[y >> 1]?.[x >> 1];
    if (tone) return rgb(colors[tone]);
    if (y < 1 && y > -5 && x >= 10 && x < 13) return rgb(colors.t);
    if (y < 1 && y > -4 && x >= 13 && x < 16) return rgb(colors.i);
    return background;
  });
}

const planes = ['north', 'south', 'east', 'west', 'up', 'down'];
const tile = color => {
  const at = Object.keys(colors).indexOf(color);
  if (at < 0) throw Error('Unknown feather color ' + color);
  return { uv: [(at % 8) * 4, Math.floor(at / 8) * 4], uv_size: [4, 4] };
};
function cube(origin, size, color, extra = {}) {
  const uv = Object.fromEntries(planes.map(side => [side, tile(color)]));
  return { origin, size, uv, ...extra };
}
function motif(block, name, sides = ['north']) {
  const [i, j, rows] = art[name];
  for (const side of sides) block.uv[side] = { uv: [i, j], uv_size: [rows[0].length, rows.length] };
  return block;
}
const bone = (name, pivot, cubes, parent = 'body') => ({ name, pivot, cubes, ...(parent ? { parent } : {}) });
function mesh(name, width, height, bones) {
  return {
    format_version: '1.12.0',
    'minecraft:geometry': [{
      description: {
        identifier: 'geometry.aw.' + name, texture_width: width, texture_height: height,
        visible_bounds_width: 3.5, visible_bounds_height: 3.5, visible_bounds_offset: [0, 0.9, 0],
      },
      bones,
    }],
  };
}

export function bodyMesh() {
  const bones = [
    bone('body', [0, 2, 0], [
      cube([-5.5, 2, -4.5], [11, 10, 10], 'b'),
      motif(cube([-4, 3, -5.1], [8, 8, 1], 'c'), 'bib'),
      cube([-6, 8, 2], [12, 3, 4], 'o'),
      cube([-4, 3, 5], [8, 2, 6], 'l', { pivot: [0, 4, 5], rotation: [-18, 0, 0] }),
      cube([-3, 3, 10], [6, 2, 2], 't', { pivot: [0, 4, 5], rotation: [-18, 0, 0] }),
    ], null),
    bone('head', [0, 15, 0], [
      motif(cube([-6, 14, -5.5], [12, 10, 11], 'b'), 'head'),
      cube([-5.2, 23.8, -4], [10.4, 0.6, 9], 'o'),
      cube([-1.5, 16.2, -7.9], [3, 1.6, 2.5], 'y'),
      cube([-1, 15.6, -7.45], [2, 0.7, 2.1], 'r'),
      cube([-1.6, 24, -1.6], [1.6, 3.6, 2], 't', { pivot: [0, 24, -1], rotation: [25, 0, 10] }),
      cube([0, 24, -1.5], [1.6, 2.8, 2], 'i', { pivot: [0, 24, -1], rotation: [30, 0, -14] }),
    ]),
    bone('clasp', [0, 12.5, -6.1], [
      cube([-1.25, 11.25, -6.35], [2.5, 2.5, 0.6], 'r'),
      cube([-1, 11.5, -6.52], [2, 2, 0.5], 'y'),
      cube([-0.42, 12.08, -6.6], [0.84, 0.84, 0.3], 'n'),
    ]),
  ];
  for (const sign of [-1, 1]) {
    const left = sign < 0;
    bones.push(bone(left ? 'left_wing' : 'right_wing', [5.5 * sign, 10, 1], [
      motif(cube([left ? -7.1 : 5.3, 3, -3], [1.8, 8, 8], 'o'), 'wing', ['east', 'west']),
      cube([left ? -7.2 : 5.4, 3.4, -3.2], [1.8, 3, 1.4], 't'),
    ]));
    bones.push(bone(left ? 'left_foot' : 'right_foot', [3 * sign, 2, 0], [
      cube([sign * 3 - 1.15, 0, -3.4], [2.3, 2.1, 4.2], 'r'),
      cube([sign * 3 - 1.3, 0, -4.2], [2.6, 1.2, 2], 'y'),
    ]));
  }
  return mesh('finch', 32, 32, bones);
}

const bandUV = Object.fromEntries(planes.map(side => [side, { uv: [0, 0], uv_size: [16, 4] }]));
export const bandMesh = () => mesh('band', 16, 4, [
  bone('band', [0, 12.5, 0], [{ origin: [-6.4, 11, -5.95], size: [12.8, 3, 11.9], uv: bandUV }], null),
]);
const knit = (x, y) => [0.88, 1, 0.95, 0.69][y] * (x % 4 === 1 && y === 1 ? 1.11 : 1);
export const trimTexture = color => png(16, 4, (x, y) => shade(rgb(color), knit(x, y)));

// Uncompressed, top-left 32-bit BGRA. Keep RGB even at very low alpha.
export function tga(width, height, pixel) {
  const header = Buffer.alloc(18);
  header[2] = 2;
  header.writeUInt16LE(width, 12);
  header.writeUInt16LE(height, 14);
  header[16] = 32;
  header[17] = 0x28;
  const image = Buffer.alloc(4 * width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const [r, g, b, a] = pixel(x, y);
    image.set([b, g, r, a], (y * width + x) * 4);
  }
  return Buffer.concat([header, image]);
}
export const dyeMask = alpha => tga(16, 4, (x, y) => [...shade([248, 248, 248], knit(x, y)), alpha]);

export const motion = {
  format_version: '1.8.0',
  animations: {
    'animation.aw.finch.idle': {
      loop: true, bones: {
        head: { rotation: ['math.sin(query.life_time * 120) * 1.8', 'math.sin(query.life_time * 54) * 4', 0] },
        left_wing: { rotation: [0, 0, '-3.0 + math.sin(query.life_time * 120) * 1.8'] },
        right_wing: { rotation: [0, 0, '3.0 - math.sin(query.life_time * 120) * 1.8'] },
      },
    },
  },
};

// The probe has four horizontal swatches, in this order from the top.
export const swatches = ['entity_alphatest', 'entity_change_color', 'entity_alphatest_change_color', 'wolf'];
export const alphas = [0, 1, 32, 85, 128, 170, 224, 255];
export const chartTexture = () => tga(32, 4, x => [255, 255, 255, alphas[x >> 2]]);
export const chartMesh = () => mesh('chart', 32, 4, swatches.map((mat, i) => bone('strip' + i, [0, 0, 0], [
  { origin: [-13, 21 - 5 * i, -0.5], size: [26, 4, 1], uv: Object.fromEntries(planes.map(side => [
    side, { uv: [0, 0], uv_size: [32, 4] },
  ])) },
], null)));
