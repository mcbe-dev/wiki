// Segment order: top, upper right, lower right, bottom, lower left, upper left, middle.
export const digits = ['1111110', '0110000', '1101101', '1111001', '0110011',
  '1011011', '1011111', '1110000', '1111111', '1111011'];

export function clockFiles() {
  const id = 'aw:clock_board';
  const sync = max => ({ type: 'int', range: [0, max], default: 0, client_sync: true });
  const bp = { 'board.json': { format_version: '1.21.90', 'minecraft:entity': {
    description: { identifier: id, is_spawnable: false, is_summonable: true,
      properties: { 'aw:latch': sync(255), 'aw:value': sync(99999) } },
    components: { 'minecraft:physics': { has_gravity: false, has_collision: false },
      'minecraft:collision_box': { width: 0.1, height: 0.1 }, 'minecraft:persistent': {} }
  } } };
  const rp = {}, bones = [], animated = {};
  const cube = (x, y, w, h) => ({ origin: [x - w / 2, y - h / 2, -0.5], size: [w, h, 1], uv: [0, 0] });
  const segments = [[0, 7, 6, 1.5], [3.5, 3.5, 1.5, 5.5], [3.5, -3.5, 1.5, 5.5],
    [0, -7, 6, 1.5], [-3.5, -3.5, 1.5, 5.5], [-3.5, 3.5, 1.5, 5.5], [0, 0, 6, 1.5]];
  // Freeze all client readings on the same property change. Row 4 is the sent script tick.
  const init = ['v.saved = -1;'];
  const latch = "q.property('aw:latch')";
  const onFrame = ['v.sample = v.saved != ' + latch + ';'];
  const expr = ['q.time_stamp', 'math.round(q.life_time * 20)', 'math.round(q.time_of_day * 24000)', "q.property('aw:value')"];
  for (const [r, q] of expr.entries()) {
    const n = 'v.row' + r;
    const y = 33 - r * 22;
    init.push(n + ' = 0;');
    onFrame.push(n + ' = v.sample ? math.mod(' + q + ', 100000) : ' + n + ';');
    bones.push({ name: 'label_' + r, pivot: [0, 0, 0],
      cubes: Array.from({ length: r + 1 }, (_, i) => cube(-31, y + r * 1.9 - i * 3.8, 2, 2)) });
    for (let col = 0; col < 5; col++) {
      const num = 'v.d' + r + '_' + col;
      onFrame.push(num + ' = math.mod(math.floor(' + n + ' / ' + 10 ** (4 - col) + '), 10);');
      for (const [j, [dx, dy, w, h]] of segments.entries()) {
        const x = (col - 2) * 11 + dx;
        const name = 's' + r + '_' + col + '_' + j;
        bones.push({ name, pivot: [x, y + dy, 0], cubes: [cube(x, y + dy, w, h)] });
        const hidden = digits.flatMap((pattern, d) => pattern[j] === '0' ? [num + ' == ' + d] : []);
        animated[name] = { scale: '(' + hidden.join(' || ') + ') ? 0 : 1' };
      }
    }
  }
  onFrame.push('v.saved = ' + latch + ';');
  rp['models/entity/clock.geo.json'] = { format_version: '1.12.0', 'minecraft:geometry': [{
    description: { identifier: 'geometry.aw_clock', texture_width: 16, texture_height: 16,
      visible_bounds_width: 7, visible_bounds_height: 8, visible_bounds_offset: [0, 0, 0] }, bones
  }] };
  rp['animations/clock.animation.json'] = { format_version: '1.8.0', animations: {
    'animation.aw.digits': { loop: true, animation_length: 1, bones: animated }
  } };
  rp['entity/board.entity.json'] = { format_version: '1.10.0', 'minecraft:client_entity': {
    description: { identifier: id, materials: { default: 'entity_alphatest' },
      textures: { default: 'textures/aw_clockface' }, geometry: { default: 'geometry.aw_clock' },
      animations: { digits: 'animation.aw.digits' },
      scripts: { initialize: init, pre_animation: onFrame, animate: ['digits'] },
      render_controllers: ['controller.render.default'] }
  } };
  return { bp, rp };
}
