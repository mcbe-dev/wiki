import { png } from '../lumen/art.mjs';
import { particle } from '../gleam/art.mjs';

const letters = { 0: '75557', 9: '75717', 2: '71747', 7: '71111', 1: '26227', 8: '75757', o: '22000' };
function heading(text) {
  const label = text + 'o';
  return png(64, (x, y) => {
    const i = Math.floor((x - (32 - (label.length * 4 - 1) * 2)) / 4),
      j = Math.floor((y - 22) / 4);
    const letter = label[Math.floor(i / 4)];
    return letter && i % 4 < 3 && j >= 0 && j < 5 && +letters[letter][j] & (4 >> i % 4)
      ? [248, 236, 192, 255]
      : [0, 0, 0, 0];
  });
}
function dot(id) {
  const fill = { gold: [255, 194, 53], teal: [27, 217, 182], red: [255, 84, 43], blue: [77, 137, 253] }[id];
  return png(32, (x, y) => {
    let i = Math.abs(x - 15.5),
      j = Math.abs(y - 15.5);
    if (id === 'target') return i + j >= 13 && i + j < 16 ? [255, 255, 235, 255] : [0, 0, 0, 0];
    if (i + j > 20) return [0, 0, 0, 0];
    if (id === 'gold' && (i < 3 || j < 3) && Math.max(i, j) < 10) return [58, 37, 21, 255];
    return [...(i + j >= 17 || Math.max(i, j) > 12 ? [240, 246, 242] : fill), 255];
  });
}
export function art(rp, board) {
  const names = board ? ['turn0', 'turn90', 'turn180', 'turn270', 'target'] : ['gold', 'teal', 'red', 'blue'];
  for (const id of names) {
    const label = id.startsWith('turn');
    rp('textures/particle/plumb_' + id + '.png', label ? heading(id.slice(4)) : dot(id));
    const effect = particle({ id, color: [1, 1, 1, 1] }, label ? 1.52 : board ? 0.48 : 0.38).particle_effect;
    effect.description.identifier = 'plumb:' + id;
    effect.description.basic_render_parameters.texture = 'textures/particle/plumb_' + id;
    const c = effect.components;
    delete c['minecraft:emitter_local_space'];
    c['minecraft:emitter_lifetime_once'] = { active_time: 0.2 };
    c['minecraft:particle_lifetime_expression'] = { max_lifetime: board ? 6 : 8 };
    rp('particles/' + id + '.json', { format_version: '1.10.0', particle_effect: effect });
  }
}
