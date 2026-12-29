import { readFileSync } from 'node:fs';

const source = path => JSON.parse(readFileSync(new URL('../../addons/rider-link-kit/' + path, import.meta.url)));
export const playerLayers = {
  plumes: ['wing'], crest: ['crown'], together: ['wing', 'crown'], othername: ['crown']
};

export function serverPlayer(layers) {
  const player = source('bp/entities/player.json');
  const { description, events } = player['minecraft:entity'];
  description.properties = {};
  for (const key of layers) {
    const name = 'aw:' + key;
    if (description.properties[name]) throw Error('duplicate ' + name);
    description.properties[name] = { type: 'bool', default: true, client_sync: true };
    for (const state of ['on', 'off']) {
      const event = name + '_' + state;
      if (events[event]) throw Error('duplicate ' + event);
      events[event] = { set_property: { [name]: state === 'on' } };
    }
  }
  return player;
}

export function clientPlayer(layers) {
  const player = source('rp/entity/player.entity.json');
  const d = player['minecraft:client_entity'].description;
  // Strip the rider sample additions, retaining the existing player controller graph.
  const start = d.scripts.pre_animation.findIndex(s => s.startsWith('v.rlk_p ='));
  if (start < 0 || !d.scripts.pre_animation.at(-1).startsWith('v.rlk_tz =')) throw Error('rider baseline');
  d.scripts.pre_animation.length = start;
  d.scripts.initialize = d.scripts.initialize.filter(s => !s.includes('v.rlk_'));
  d.scripts.animate = d.scripts.animate.filter(x => !Object.keys(x).some(k => k.startsWith('rlk.')));
  for (const name of Object.keys(d.animations)) if (name.startsWith('rlk.')) delete d.animations[name];
  for (const key of layers) {
    const alias = 'aw_' + key;
    if (d.geometry[alias] || d.textures[alias] || d.animations[alias]) throw Error('duplicate ' + alias);
    d.geometry[alias] = 'geometry.' + alias;
    d.textures[alias] = 'textures/blocks/' + (key === 'wing' ? 'diamond_block' : 'gold_block');
    const when = "!v.is_first_person && !v.map_face_icon && !q.is_spectator && q.has_property('aw:" +
      key + "') && q.property('aw:" + key + "')";
    d.render_controllers.push({ ['controller.render.' + alias]: when });
    if (key === 'wing') {
      d.animations[alias] = 'animation.' + alias;
      d.scripts.animate.push({ [alias]: when });
    }
  }
  return player;
}

export function layerModel(key) {
  const cube = (x, y, z, w, h, d) => ({ origin: [x, y, z], size: [w, h, d], uv: [0, 0] });
  const crest = [cube(-5, 31, -5, 10, 2, 10)];
  for (const x of [-5, -1, 3]) for (const z of [-5, 3]) crest.push(cube(x, 33, z, 2, 3, 2));
  const wings = [];
  for (const side of [-1, 1]) {
    for (const [x, y, w, h] of [[2, 16, 6, 6], [8, 17, 4, 8], [12, 20, 4, 8], [16, 24, 3, 7]]) {
      wings.push(cube(side < 0 ? -x - w : x, y, 3, w, h, 2));
    }
  }
  return { format_version: '1.12.0', 'minecraft:geometry': [{
    description: { identifier: 'geometry.aw_' + key, texture_width: 64, texture_height: 64,
      visible_bounds_width: 4, visible_bounds_height: 4, visible_bounds_offset: [0, 1, 0] },
    bones: [{ name: 'aw_' + key, pivot: [0, 24, 0], cubes: key === 'wing' ? wings : crest }]
  }] };
}
