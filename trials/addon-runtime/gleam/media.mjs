import { png } from '../lumen/art.mjs';
import { particle, put, heights } from './art.mjs';
import { opaque, rgba, tint } from './rows.mjs';

const choices = [
  ['red', [255, 0, 0, 255]],
  ['pink', [255, 0, 0, 128]],
  ['low', [255, 0, 0, 64]],
  ['green', [0, 255, 0, 255]],
  ['blue', [0, 0, 255, 255]],
  ['copper', [214, 91, 37, 255]],
];
const site = (i) => 0.5 + (i - 5.5) * 1.55;
export const media = choices.flatMap(([id, input], i) =>
  [0, 1].map((k) => ({
    id: id + '_' + k,
    input,
    rgb: input.slice(0, 3),
    x: site(i * 2 + k),
    under: k,
  })),
);
export const coding = [
  ['red', [255, 0, 0, 255]],
  ['green', [0, 255, 0, 255]],
  ['blue', [0, 0, 255, 255]],
  ['first', '#FFFF0000', [255, 0, 0]],
  ['last', '#FF0000FF', [255, 0, 0]],
  ['plain', 'FFFF0000', [255, 0, 0]],
  ['mixed', '#FFC08020', [192, 128, 32]],
  ['zero', [255, 0, 0, 0]],
  ['tiny', [1, 0, 0, 255], [255, 0, 0]],
  ['dim', [255, 0, 0, 1]],
  ['off', [111, 221, 53, 255], [111, 221, 53], false],
  ['quiet', [255, 0, 0, 255], [255, 0, 0], false],
].map(([id, input, expected = input, cast = true], i) => ({
  id,
  input,
  rgb: expected.slice(0, 3),
  cast,
  x: site(i),
}));

export function mediaRows() {
  return [
    { id: 'alpha_rgb', color: opaque },
    { id: 'blend_rgb', color: opaque, material: 'particles_blend' },
    { id: 'blend_rgba', color: rgba, material: 'particles_blend' },
    { id: 'add_rgb', color: opaque, material: 'particles_add' },
    { id: 'add_rgba', color: rgba, material: 'particles_add' },
    { id: 'alpha_rgba', color: rgba },
    { id: 'gray', color: opaque, texture: 'gray' },
    { id: 'property', color: [...tint, 1], material: 'particles_blend' },
  ];
}

export function background(rp, commands) {
  rp(
    'textures/particle/gleam_gray.png',
    png(16, () => [128, 128, 128, 255]),
  );
  for (const i of [0, 1]) {
    const name = 'under_' + i;
    const spec = particle({ id: name, color: [0, 0, i, 1] }, 0.424);
    const c = spec.particle_effect.components;
    delete c['minecraft:emitter_local_space'];
    c['minecraft:particle_lifetime_expression'] = { max_lifetime: 190 };
    put(rp, spec);
  }
  // Put the control squares 0.25 blocks behind each sample and keep their
  // projected centres on the same rays as the foreground sprites.
  const coord = (point, camera) => (camera + ((point - camera) * 11.25) / 11).toFixed(4);
  for (const actor of media)
    for (const h of heights) {
      commands.push(
        'particle gleam:under_' +
          actor.under +
          ' ' +
          coord(actor.x, 0.5) +
          ' ' +
          coord(90 + h, 95.8) +
          ' 0.25',
      );
    }
}
