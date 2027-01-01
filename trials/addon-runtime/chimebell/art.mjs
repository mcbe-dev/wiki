import { png } from '../lumen/art.mjs';
import { cube, geometry } from '../vane/art.mjs';

const glyphs = ['75557', '26227', '71747', '71717', '55711', '74717', '74757', '71111', '75757', '75717'];
function counter(n) {
  const hue = [
    [112, 140, 172],
    [106, 236, 174],
    [77, 201, 255],
    [218, 146, 255],
    [255, 209, 63],
  ][Math.min(n, 4)];
  return png(32, (x, y) => {
    const edge = Math.min(x, y, 31 - x, 31 - y);
    const i = Math.floor((x - 10) / 4),
      j = Math.floor((y - 6) / 4);
    if (i >= 0 && i < 3 && j >= 0 && j < 5 && +glyphs[n][j] & (4 >> i)) return [...hue, 255];
    if (edge === 1 || edge === 2) return [...hue, 255];
    if (edge < 1) return [7, 14, 24, 255];
    return [19, 35, 57, 255];
  });
}
function lamp(busy) {
  return png(32, (x, y) => {
    const c = busy ? [255, 95, 48] : [25, 230, 169];
    const edge = Math.min(x, y, 31 - x, 31 - y);
    if (edge < 2) return [46, 34, 26, 255];
    if (edge < 5) return [230, 181, 85, 255];
    if (edge < 8) return [58, 57, 75, 255];
    if (Math.abs(y - 15.5) < 2 || (!busy && Math.abs(x - 15.5) < 2)) return [255, 255, 245, 255];
    return [...c, 255];
  });
}

export function art(rp, ids, demo) {
  const bones = demo
    ? [
        {
          name: 'body',
          pivot: [0, 0, 0],
          cubes: [cube([-7, 1, -2], [14, 14, 4], 32, 32), cube([-5, 0, -3], [10, 1, 6], 32, 32)],
        },
      ]
    : [{ name: 'body', pivot: [0, 0, 0], cubes: [cube([-12, -12, -1], [24, 24, 2], 32, 32)] }];
  const g = geometry('tile', bones, 32, 32);
  g['minecraft:geometry'][0].description.identifier = 'geometry.chime.tile';
  rp('models/entity/tile.geo.json', g);
  const keys = demo ? ['ready', 'busy'] : glyphs.map((_, i) => 'n' + i);
  const textures = {};
  for (const [i, key] of keys.entries()) {
    textures[key] = 'textures/entity/chime_' + key;
    rp(textures[key] + '.png', demo ? lamp(i === 1) : counter(i));
  }
  const skin = demo
    ? "q.property('chime:busy') ? Texture.busy : Texture.ready"
    : "Array.digits[q.property('chime:n')]";
  const controller = 'controller.render.chime';
  rp('render_controllers/tile.json', {
    format_version: '1.8.0',
    render_controllers: {
      [controller]: {
        ...(demo ? {} : { arrays: { textures: { 'Array.digits': keys.map((k) => 'Texture.' + k) } } }),
        geometry: 'Geometry.default',
        materials: [{ '*': 'Material.default' }],
        textures: [skin],
      },
    },
  });
  for (const id of ids)
    rp('entity/' + id + '.entity.json', {
      format_version: '1.26.70',
      'minecraft:client_entity': {
        description: {
          identifier: 'chime:' + id,
          materials: { default: 'entity_alphatest' },
          textures,
          geometry: { default: 'geometry.chime.tile' },
          render_controllers: [controller],
        },
      },
    });
}
