import { badge } from '../lumen/art.mjs';
import { cube, geometry } from '../vane/art.mjs';
import { client } from './art.mjs';
import { target } from './cast.mjs';
import { background } from './media.mjs';

export function modes(bp, rp) {
  const e = target(true);
  const definition = e['minecraft:entity'];
  definition.description.identifier = 'gleam:indicator';
  definition.components['minecraft:type_family'].family = ['gleam_indicator'];
  bp('entities/indicator.json', e);
  const labels = ['neither', 'deferred', 'fancy', 'both'];
  const textures = {};
  for (const name of labels) {
    textures[name] = 'textures/entity/gleam_' + name;
    rp(textures[name] + '.png', badge(name));
  }
  const g = geometry(
    'indicator',
    [{ name: 'plate', pivot: [0, 0, 0], cubes: [cube([-6, -6, -1], [12, 12, 2], 16, 16)] }],
    16,
    16,
  );
  g['minecraft:geometry'][0].description.identifier = 'geometry.gleam.indicator';
  rp('models/entity/indicator.geo.json', g);
  const controller = 'controller.render.gleam.mode';
  client(rp, 'indicator', 'indicator', { textures, render_controllers: [controller] });
  rp('render_controllers/indicator.json', {
    format_version: '1.8.0',
    render_controllers: {
      [controller]: {
        arrays: { textures: { 'Array.mode': labels.map((k) => 'Texture.' + k) } },
        geometry: 'Geometry.default',
        materials: [{ '*': 'Material.default' }],
        textures: ["Array.mode[q.graphics_mode_is_any('deferred') + 2 * q.graphics_mode_is_any('fancy')]"],
      },
    },
  });
}
export function panel(rp, commands) {
  background(rp, commands);
  commands.push('setblock -10 90 -1 sea_lantern', 'summon gleam:indicator -9.16 90.42 0.5 0 0');
}
