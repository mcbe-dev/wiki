import { crc32, deflateSync } from 'node:zlib';

// Original 3x5 letters and signal lamps. Each line is a separate equipped entity.
const glyphs = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553',
  H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755', N: '57555',
  O: '25552', P: '65644', Q: '25573', R: '65655', S: '34216', T: '72222', U: '55557',
  V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', ' ': '00000',
};
const colors = ['54e7d5', 'ffc367', 'b7a1ff'];
const xFor = i => 43 + i * 14;
const labels = ['TAG', 'ID', 'OFF', 'DUR', 'DMG', 'MOD', 'DUR', 'DMG', 'MOD'];
const width = 256, height = 16;

function png(data, width = 256, height = 16) {
  const word = n => {
    const bytes = Buffer.alloc(4);
    bytes.writeUInt32BE(n);
    return bytes;
  };
  function chunk(id, payload) {
    const bytes = Buffer.concat([Buffer.from(id), payload]);
    return Buffer.concat([word(payload.length), bytes, word(crc32(bytes))]);
  }
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([word(width), word(height), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)), chunk('IEND', Buffer.alloc(0))]);
}

export function badge(n) {
  const bytes = Buffer.alloc(16 * 65);
  for (let y = 1; y < 15; y++) for (let x = 1; x < 15; x++) {
    if (Math.abs(x - 7.5) + Math.abs(y - 7.5) > 8) continue;
    const lit = (x === 6 || x === 9) && (n & (1 << Math.floor((y - 1) / 5)));
    bytes.writeUInt32BE(parseInt((lit ? '172c46' : colors[n % 3]) + 'ff', 16), y * 65 + x * 4 + 1);
  }
  return png(bytes, 16, 16);
}

export function lamp(state) {
  const bytes = Buffer.alloc(16 * 65);
  const color = ['f2be5d', '57ecb7', 'ff7664'][state];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const edge = Math.min(x, y, 15 - x, 15 - y);
    const check = (x >= 3 && x < 7 && y === x + 3) || (x >= 7 && x <= 12 && y === 17 - x);
    const cross = x >= 4 && x <= 11 && (y === x || y === 15 - x);
    const mark = state === 0 ? y === 7 && x >= 4 && x <= 11 : state === 1 ? check : cross;
    const paint = edge === 0 ? '253452' : edge === 1 || mark ? color : '112139';
    bytes.writeUInt32BE(parseInt(paint + 'ff', 16), y * 65 + x * 4 + 1);
  }
  return png(bytes, 16, 16);
}

export function texture(label, row) {
  const buffer = Buffer.alloc(height * (width * 4 + 1));
  function box(x, y, w, h, color) {
    const value = parseInt(color + 'ff', 16);
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      buffer.writeUInt32BE(value, j * (width * 4 + 1) + i * 4 + 1);
    }
  }
  function text(word, x, color) {
    for (const char of word) {
      if (!glyphs[char]) throw Error('Missing glyph ' + char);
      [...glyphs[char]].forEach((line, y) => {
        for (let k = 0; k < 3; k++) if (Number(line) & (4 >> k)) box(x + k, 2 + y, 1, 1, color);
      });
      x += 4;
    }
  }
  const bg = row < 2 ? '132539' : row % 2 ? '1b3146' : '192b40';
  box(0, 0, 168, 10, bg);
  text(label, 4, row === 1 ? '89a5c3' : 'edf5ff');
  for (let group = 0; group < 3; group++) {
    const color = colors[group];
    const start = 36 + group * 42;
    if (row === 0) {
      const title = ['MOLANG', 'FILTER', 'SCRIPT'][group];
      text(title, start + 9, color);
      box(start + 1, 8, 40, 1, color);
    }
    for (let c = 0; c < 3; c++) {
      const i = group * 3 + c, x = xFor(i);
      if (row === 1) text(labels[i], x - (labels[i].length * 2 - 1), color);
      if (row >= 2) box(x - 2, 4, 5, 1, '52647a');
    }
    box(178 + group * 12, 1, 9, 5, color);
    box(180 + group * 12, 3, 5, 1, '182638');
    box(182 + group * 12, 2, 1, 3, '182638');
  }
  return png(buffer);
}

export const queries = [
  "q.equipped_item_any_tag('slot.weapon.mainhand', 'lens:marked')",
  "q.is_item_name_any('slot.weapon.mainhand', 0, 'lens:field')",
  "q.equipped_item_any_tag('slot.weapon.offhand', 'lens:marked')",
  ...['dur', 'dmg', 'mod', 'js_dur', 'js_dmg', 'js_mod'].map(k => "q.property('lens:" + k + "')"),
];

export function view(names, invalid) {
  const plate = (x, y, w, h, depth, u, v) => ({
    origin: [x, y, -depth], size: [w, h, 2 * depth],
    uv: Object.fromEntries(['north', 'south'].map(side => [side, { uv: [u, v], uv_size: [w, h] }])),
  });
  const bones = [{ name: 'card', cubes: [plate(-84, 0, 168, 10, 1, 0, 0)] }];
  for (let i = 0; i < queries.length; i++) {
    // The face's U axis and the model X axis run in opposite directions here.
    bones.push({ name: 'light' + i, cubes: [plate(84 - xFor(i) - 5, 3, 9, 5, 1.2, 178 + Math.floor(i / 3) * 12, 1)] });
  }
  const description = {
    identifier: 'lens:card', materials: { default: 'entity_alphatest' },
    textures: Object.fromEntries(names.map((_, i) => ['line' + i, 'textures/entity/lens_' + i])),
    geometry: { default: 'geometry.lens.card' }, render_controllers: ['controller.render.lens.card'],
  };
  if (invalid) {
    description.scripts = { initialize: [
      "v.bad_a = q.has_item_with_component('minecraft:durability');",
      "v.bad_b = q.item_has_component('minecraft:durability');",
      "v.bad_c = q.equipped_item_has_component('slot.weapon.mainhand','minecraft:durability');",
      "v.bad_d = q.has_component('minecraft:durability');",
    ] };
  }
  const geometry = { format_version: '1.12.0', 'minecraft:geometry': [{
    description: {
      identifier: 'geometry.lens.card', texture_width: width, texture_height: height,
      visible_bounds_width: 16, visible_bounds_height: 3, visible_bounds_offset: [0, 0.3, 0],
    }, bones,
  }] };
  const controller = { format_version: '1.10.0', render_controllers: {
    'controller.render.lens.card': {
      arrays: { textures: { 'Array.lines': names.map((_, i) => 'Texture.line' + i) } },
      geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }],
      textures: ["Array.lines[q.property('lens:row')]"],
      part_visibility: queries.map((q, i) => ({ ['light' + i]: q })),
    },
  } };
  return { geometry, controller, client: { format_version: '1.10.0', 'minecraft:client_entity': { description } } };
}
