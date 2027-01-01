import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { writePair } from '../braid/pack.mjs';
import { png } from '../lumen/art.mjs';

const versions = {
  survey: [
    '22888620-db48-4414-8690-8371303a4daf',
    'e65abc46-6edf-4db3-829e-132e73c8c720',
    '96fb2069-6439-4417-a846-63bec81d0336',
    '1c324bf4-d822-46e1-9c4c-424459044d6c',
    '25c24361-4ac6-457b-9a41-efc337cd42e1',
  ],
  guide: [
    '3818b564-89b2-46ee-8945-490a764db672',
    '43dc6ca4-caf4-4bf4-8100-2d6da4c7d34f',
    '8225bb0b-33e3-4366-ac0c-8f7ff6b84d59',
    '80c867c7-1912-4ee6-bc6f-8774e2a04a0b',
    '2e72a3eb-b421-467f-a134-fc935328b5c6',
  ],
};
const all = ['north', 'east', 'south', 'west'];
export const tiles = {
  free: { name: 'Unset', ko: '규칙 생략', ink: [184, 190, 192], glyph: [14, 17, 1, 2, 4, 0, 4] },
  none: {
    name: 'None',
    ko: '모두 차단',
    ink: [253, 86, 63],
    glyph: [0, 17, 10, 4, 10, 17, 0],
    accept: 'none',
  },
  all: {
    name: 'All',
    ko: '모든 방향',
    ink: [21, 218, 182],
    glyph: [4, 14, 21, 31, 21, 14, 4],
    accept: 'all',
  },
  wood: {
    name: 'Fences',
    ko: '울타리만',
    ink: [245, 190, 85],
    glyph: [0, 17, 31, 17, 31, 17, 0],
    accept: 'only_fences',
  },
  north: {
    name: 'North',
    ko: '북쪽',
    ink: [75, 184, 248],
    glyph: [4, 14, 31, 4, 4, 4, 4],
    accept: 'all',
    dirs: ['north'],
  },
  sides: {
    name: 'East and west',
    ko: '동서',
    ink: [180, 139, 250],
    glyph: [0, 0, 10, 31, 10, 0, 0],
    accept: 'all',
    dirs: ['east', 'west'],
  },
  blind: {
    name: 'No copy',
    ko: '복사본 없음',
    ink: [75, 184, 248],
    glyph: [14, 17, 1, 2, 4, 0, 4],
    accept: 'all',
    dirs: ['north'],
    hidden: true,
  },
};
function art({ ink, glyph }, n = 16) {
  return png(n, (x, y) => {
    x = Math.floor((16 * x) / n);
    y = Math.floor((16 * y) / n);
    const edge = Math.min(x, y, 15 - x, 15 - y);
    const row = Math.floor((y - 1) / 2),
      col = Math.floor((x - 3) / 2);
    const lit = row >= 0 && row < 7 && col >= 0 && col < 5 && !!(glyph[row] & (16 >> col));
    return [
      ...(edge === 0
        ? [10, 25, 37]
        : lit
          ? [244, 251, 242]
          : edge === 1
            ? ink
            : ink.map((v) => Math.round(v * 0.38))),
      255,
    ];
  });
}
export function block(name, { accept, dirs, hidden }) {
  const id = 'joint:' + name;
  const rule = { accepts_connections_from: accept, ...(dirs && { enabled_directions: dirs }) };
  const active = accept === 'none' ? [] : (dirs ?? all);
  const tags = ['joint:in_' + accept, ...active.map((d) => 'joint:from_' + d)];
  return {
    format_version: '1.26.70',
    'minecraft:block': {
      description: {
        identifier: id,
        traits: { 'minecraft:connection': { enabled_states: ['minecraft:cardinal_connections'] } },
      },
      components: {
        'minecraft:geometry': 'minecraft:geometry.full_block',
        'minecraft:material_instances': { '*': { texture: 'joint_' + name, render_method: 'opaque' } },
        'minecraft:map_color': '#2e8796',
        ...(accept && { 'minecraft:connection_rule': rule }),
        ...(accept && !hidden && { 'minecraft:tags': tags, 'joint:ports': rule }),
      },
    },
  };
}
export function build(stage, out) {
  const keys = versions[stage];
  if (!Array.isArray(keys)) throw Error('Unknown Joint variant');
  writePair(
    out,
    'joint',
    stage,
    keys.slice(0, 4),
    (bp, rp) => {
      for (const put of [bp, rp]) put('pack_icon.png', art(tiles.wood, 64));
      const entries = Object.entries(tiles);
      const atlas = {},
        sounds = { format_version: '1.19.30' };
      for (const [key, tile] of entries) {
        bp('blocks/' + key + '.json', block(key, tile));
        const texture = 'textures/blocks/joint_' + key;
        rp(texture + '.png', art(tile));
        atlas['joint_' + key] = { textures: texture };
        sounds['joint:' + key] = { sound: 'metal' };
      }
      rp('textures/terrain_texture.json', {
        resource_pack_name: 'joint',
        texture_name: 'atlas.terrain',
        texture_data: atlas,
      });
      rp('blocks.json', sounds);
      rp('texts/languages.json', ['en_US', 'ko_KR']);
      for (const [lang, k] of [
        ['en_US', 'name'],
        ['ko_KR', 'ko'],
      ])
        rp(
          'texts/' + lang + '.lang',
          entries.map(([name, t]) => 'tile.joint:' + name + '.name=Joint · ' + t[k] + '\n').join(''),
        );
      const src = (key) => readFileSync(new URL(key + '.js', import.meta.url));
      bp('scripts/ports.js', src('ports'));
      bp('scripts/main.js', src(stage));
    },
    stage,
    { description: 'Incoming block connections', script: { uuid: keys[4], version: '2.12.0' } },
  );
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4) throw Error('Usage: node build.mjs <survey|guide> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
