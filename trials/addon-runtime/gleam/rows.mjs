export const colors = [
  ['ember', [255, 0, 0]],
  ['leaf', [0, 255, 0]],
  ['blue', [0, 0, 255]],
  ['four', [255, 0, 0, 255]],
  ['hex', '#FF0000', [255, 0, 0]],
  ['unit', [1, 0, 0, 1], [255, 0, 0]],
  ['copper', [214, 91, 37]],
  ['solid', [214, 91, 37, 255]],
  ['half', [214, 91, 37, 128]],
  ['copper_hex', '#D65B25', [214, 91, 37]],
  ['head', '#80D65B25', [214, 91, 37]],
  ['tail', '#D65B2580', [214, 91, 37]],
].map(([id, input, expected = input], i) => ({
  id,
  input,
  rgb: expected.slice(0, 3),
  x: 0.5 + (i - 5.5) * 1.55,
}));
export const properties = ['r', 'g', 'b'];
export const swatch = (rgb) => Object.fromEntries(properties.map((c, i) => ['gleam:' + c, rgb[i]]));
export const palette = (rgb) =>
  Object.fromEntries(
    properties.map((c, i) => [
      'gleam:' + c,
      { type: 'int', range: [0, 255], default: rgb[i], client_sync: true },
    ]),
  );
export const rgb = properties.map((k) => 'q.spellcolor.' + k);
export const tint = properties.map((k) => "q.property('gleam:" + k + "')/255.0");
export const opaque = [...rgb, 1];
export const rgba = [...rgb, 'q.spellcolor.a'];
export const status = [
  'q.is_casting ? 0.07 : 0.18',
  'q.is_casting ? 0.92 : 0.24',
  'q.is_casting ? 0.58 : (q.has_target ? 1 : 0.32)',
  1,
];
export const colorsAtStart = {
  color: ['v.start_r', 'v.start_g', 'v.start_b', 1],
  freeze: properties.map((k, i) => 'v.start_' + k + '=' + rgb[i] + ';').join(' '),
};
export function rows(s) {
  return [
    { id: 'sample_' + s.id, color: [...s.rgb.map((x) => x / 255), 1] },
    { id: 'query', color: opaque },
    { id: 'alpha', color: rgba },
    { id: 'opacity', color: Array(3).fill('q.spellcolor.a').concat(1) },
    { id: 'newborn', color: opaque, steady: true },
    { id: 'casting', color: status },
    { id: 'property', color: [...tint, 1] },
    { id: 'snapshot', ...colorsAtStart },
  ];
}
