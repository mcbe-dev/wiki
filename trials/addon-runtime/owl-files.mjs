import { crc32, deflateSync } from 'node:zlib';

export const owls = ['sampled', 'looped', 'state'];
const palette = [0xeee4ce, 0x263143, 0xc7a679, 0x796053, 0xff891a, 0x12dde9, 0xfffffa, 0x45657c];

export function owlTexture() {
  const w = 128, h = 32 * palette.length;
  const word = n => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
  const chunk = (key, bytes) => {
    const pair = Buffer.concat([Buffer.from(key), bytes]);
    return Buffer.concat([word(bytes.length), pair, word(crc32(pair))]);
  };
  const pixels = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    const color = palette[Math.floor(y / 32)];
    for (let x = 0; x < w; x++) pixels.writeUInt32BE(color * 256 + 255, 1 + y * (w * 4 + 1) + x * 4);
  }
  const header = Buffer.concat([word(w), word(h), Buffer.from([8, 6, 0, 0, 0])]);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', header),
    chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))]);
}

function owlModel() {
  const cube = (origin, size, band) => ({ origin, size, uv: [0, band * 32] });
  const body = [cube([-9, -10, -6], [18, 16, 12], 7), cube([-7, -8, -7], [14, 12, 2], 0),
    cube([-3, -4, -8], [6, 4, 1], 5), cube([-8, -11, -4], [16, 2, 8], 1)];
  const head = [cube([-10, 5, -7], [20, 13, 14], 3), cube([-9, 6, -8], [18, 10, 2], 2),
    cube([-2, 7, -11], [4, 4, 4], 4), cube([-1, 6, -12], [2, 3, 2], 4)];
  const wings = [];
  for (const sign of [-1, 1]) {
    const x = sign * 5;
    head.push(cube([x - 3.5, 9, -9], [7, 7, 2], 0),
      cube([x - 2, 10, -10], [4, 5, 2], 1), cube([x - 1, 13, -10.6], [1.5, 1.5, 1], 6),
      cube([x - 4, 16, -8], [8, 2, 5], 2), cube([sign * 8 - 2, 18, -5], [4, 3, 5], 3));
    body.push(cube([x - 2, -13, -6], [4, 3, 7], 2), cube([x - 1.5, -6, -7.4], [3, 2, 1], 2));
    wings.push({ name: sign < 0 ? 'left' : 'right', parent: 'body', pivot: [sign * 9, 3, 0], cubes: [
      cube([sign * 10.5 - 2.5, -8, -4], [5, 12, 10], 3), cube([sign * 11 - 2, -10, -2], [4, 4, 7], 2)
    ] });
  }
  return { format_version: '1.12.0', 'minecraft:geometry': [{
    description: { identifier: 'geometry.aw_owl', texture_width: 128, texture_height: 256,
      visible_bounds_width: 4, visible_bounds_height: 5, visible_bounds_offset: [0, 0, 0] },
    bones: [{ name: 'body', pivot: [0, 0, 0], cubes: body },
      { name: 'head', parent: 'body', pivot: [0, 5, 0], cubes: head }, ...wings]
  }] };
}

export function owlFiles(variant = 'glance') {
  const fixed = variant === 'glancefixed';
  const clean = variant === 'glanceclean' || variant === 'glancecycle';
  const cycle = variant === 'glancecycle';
  const wait = 'math.random(0.6, 3.2)';
  const bp = {}, rp = { 'models/entity/owl.geo.json': owlModel() };
  const look = { animation_length: 1.4, bones: { head: { rotation: {
    '0.0': [0, 0, 0], '0.25': [0, 65, 0], '1.05': [0, 65, 0], '1.4': [0, 0, 0]
  } } } };
  const ctrl = 'controller.animation.aw.owl';
  const flap = 'math.sin(q.anim_time * 360)';
  rp['animations/owl.animation.json'] = { format_version: '1.8.0', animations: {
    'animation.aw.idle': { loop: true, animation_length: 1, bones: {
      body: { position: [0, '2 * ' + flap, 0] },
      left: { rotation: [0, 0, '-14 - 9 * ' + flap] }, right: { rotation: [0, 0, '14 + 9 * ' + flap] }
    } },
    'animation.aw.once': { ...look, loop: false },
    'animation.aw.looped': { ...look, loop: true, loop_delay: wait },
    'animation.aw.sampled': { ...look, loop: true, loop_delay: 'v.saved_wait' }
  } };
  if (fixed) {
    const a = rp['animations/owl.animation.json'].animations;
    a['animation.aw.sampled'] = { ...look, loop: true };
    a['animation.aw.looped'] = { ...look, loop: true, loop_delay: 1.4 };
    a['animation.aw.once'] = { ...look, loop: true, loop_delay: 0.45 };
  }
  rp['animation_controllers/owl.controller.json'] = { format_version: '1.10.0', animation_controllers: {
    [ctrl]: { initial_state: 'idle', states: {
      idle: { on_entry: ['v.pause = ' + wait + ';'], transitions: [{ turn: 'q.state_time >= v.pause' }] },
      turn: { animations: ['glance'], transitions: [{ idle: 'q.all_animations_finished' }] }
    } }
  } };
  if (cycle) {
    const controllers = rp['animation_controllers/owl.controller.json'].animation_controllers;
    const { idle, turn } = controllers[ctrl].states;
    controllers[ctrl + '.saved'] = { initial_state: 'idle', states: { idle: { transitions: idle.transitions }, turn } };
  }
  for (const mode of owls) {
    const id = 'aw:owl_' + mode;
    const initialize = [];
    if (mode === 'sampled' && !fixed && !cycle) initialize.push('v.saved_wait = ' + wait + ';');
    if (clean && (cycle || mode === 'state')) {
      initialize.push('v.pause = ' + (cycle && mode === 'looped' ? '1.4' : wait) + ';');
    }
    bp[mode + '.json'] = { format_version: '1.21.90', 'minecraft:entity': {
      description: { identifier: id, is_summonable: true, is_spawnable: false },
      components: { 'minecraft:physics': { has_gravity: false, has_collision: false },
        'minecraft:collision_box': { width: 0.25, height: 0.25 } }
    } };
    rp['entity/' + mode + '.entity.json'] = { format_version: '1.10.0', 'minecraft:client_entity': {
      description: { identifier: id, materials: { default: 'entity_alphatest' },
        textures: { default: 'textures/aw_glance' }, geometry: { default: 'geometry.aw_owl' },
        animations: { idle: 'animation.aw.idle', glance: 'animation.aw.' + (cycle || mode === 'state' ? 'once' : mode),
          cycle: cycle && mode !== 'state' ? ctrl + '.saved' : ctrl },
        scripts: { ...(initialize.length ? { initialize } : {}),
          animate: ['idle', cycle || (mode === 'state' && !fixed) ? 'cycle' : 'glance'] },
        render_controllers: ['controller.render.default'] }
    } };
  }
  if (variant === 'glancemeter') addReadout(rp);
  return { bp, rp };
}

// Diagnostic only. The first row counts evaluations, not animation loops.
function addReadout(rp) {
  const digits = ['1111110', '0110000', '1101101', '1111001', '0110011',
    '1011011', '1011111', '1110000', '1111111', '1111011'];
  const segments = [[0, 6, 5, 1.35], [3, 3, 1.35, 4.5], [3, -3, 1.35, 4.5],
    [0, -6, 5, 1.35], [-3, -3, 1.35, 4.5], [-3, 3, 1.35, 4.5], [0, 0, 5, 1.35]];
  const geometry = rp['models/entity/owl.geo.json']['minecraft:geometry'][0];
  geometry.description.visible_bounds_height = 9;
  const animated = {}, frame = [];
  for (const [row, prop] of ['v.calls', 'v.hits', 'v.phase', 'v.chosen'].entries()) {
    const cy = [49, 32, -26, -43][row];
    for (let col = 0; col < 4; col++) {
      const digit = 'v.read' + row + '_' + col;
      frame.push(digit + ' = math.mod(math.floor(' + prop + ' / ' + 10 ** (3 - col) + '), 10);');
      for (const [j, [dx, dy, w, h]] of segments.entries()) {
        const name = 'read' + row + '_' + col + '_' + j;
        const x = (col - 1.5) * 9 + dx, y = cy + dy;
        geometry.bones.push({ name, pivot: [x, y, 0],
          cubes: [{ origin: [x - w / 2, y - h / 2, -0.125], size: [w, h, 0.25], uv: [0, 192] }] });
        const off = digits.flatMap((pattern, d) => pattern[j] === '0' ? [digit + ' == ' + d] : []);
        animated[name] = { scale: '(' + off.join(' || ') + ') ? 0 : 1' };
      }
    }
  }
  const animations = rp['animations/owl.animation.json'].animations;
  animations['animation.aw.read'] = { loop: true, animation_length: 1, bones: animated };
  for (const [index, mode] of owls.entries()) {
    const wait = ['0', '0.45', 'math.random(0.6, 3.2)'][index];
    const entity = rp['entity/' + mode + '.entity.json']['minecraft:client_entity'].description;
    entity.animations.read = 'animation.aw.read';
    entity.scripts = {
      initialize: ['v.calls = 0; v.hits = 0; v.phase = 0; v.chosen = 0;'],
      pre_animation: frame,
      animate: ['idle', 'glance', 'read']
    };
    Object.assign(animations[entity.animations.glance], {
      loop: true, start_delay: 2.4, timeline: { '0.25': ['v.hits = v.hits + 1;'] },
      loop_delay: 'v.calls = v.calls + 1; v.phase = math.round(100 * q.anim_time); ' +
        'v.chosen = ' + wait + '; v.selected = v.chosen; v.chosen = math.round(v.chosen * 100); return v.selected;'
    });
  }
}
