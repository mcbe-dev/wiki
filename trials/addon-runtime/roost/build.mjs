import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../lumen/art.mjs';
import { actor, model, visual, files } from '../loft-box.mjs';

const ids = {
  lab: [
    'ad130ec3-df9a-405b-b09e-77a0c6878abc',
    'dfcbe3f8-cfb7-4d86-aa37-21dab4aabdee',
    '7ac6e42e-3705-41b8-8b58-a092c88902f8',
    '96d11893-c314-4b4b-8104-1d6b8ca2301d',
    '63da8498-8d2f-4904-a5bb-f71edcf59af3',
  ],
  guide: [
    '786dd67b-1ada-4976-94ec-834db6b0d85e',
    '62c5334a-d5d7-4cd8-8857-931ccfa12831',
    'f0851b2e-f6f2-4c8c-af98-a74fcfa4cd8a',
    '1aa7b0fa-d9a3-48bf-b2ed-c9595f1cd5a7',
    '14469a36-acd1-4274-9c58-987ba945fdd8',
  ],
};
const words = {
  en_US: [
    'Roost cargo',
    'Cargo key',
    'Sneak to get off.',
    'Take',
    'Store',
    'Use the key while riding a Roost.',
    'Use the key to move one stack of apples or bread. An empty slot is required.',
    'The seat or item changed. Reopen the menu.',
    'No empty slot.',
    'Moved.',
    'No apples or bread to move.',
    'Unable to move the stack. Check both inventories.',
  ],
  ko_KR: [
    '전망대 보관함',
    '보관함 열쇠',
    '웅크리면 내립니다.',
    '꺼내기',
    '넣기',
    '전망대에 탄 상태로 열쇠를 사용하세요.',
    '사과나 빵 한 묶음을 옮깁니다. 빈칸이 필요합니다.',
    '좌석이나 물건이 바뀌었습니다. 다시 열어 주세요.',
    '빈칸이 없습니다.',
    '옮겼습니다.',
    '옮길 사과나 빵이 없습니다.',
    '옮길 수 없습니다. 양쪽 보관함을 확인하세요.',
  ],
};
const keys = [
  'title',
  'key',
  'hint',
  'take',
  'store',
  'mount',
  'help',
  'changed',
  'full',
  'moved',
  'empty',
  'error',
];
const script = (file) => readFileSync(new URL(file, import.meta.url));
function keyIcon() {
  const art = [
    '................',
    '.........####...',
    '........#HHHG#..',
    '.......#HGSSGG#.',
    '.......#HSCCSG#.',
    '.......#GSCCSG#.',
    '........#GSSGG#.',
    '.......#HHGGG#..',
    '......#HG####...',
    '.....#HG#.......',
    '....#HG#........',
    '...#HGGS#.......',
    '..#HG##S#.......',
    '.#HGGS##........',
    '.#SS##..........',
    '..##............',
  ];
  const palette = {
    '#': [50, 36, 49, 255],
    H: [255, 244, 166, 255],
    G: [247, 174, 47, 255],
    S: [165, 84, 25, 255],
    C: [19, 238, 255, 255],
    '.': [0, 0, 0, 0],
  };
  return png(16, (x, y) => palette[art[y][x]]);
}
function create(stage, initialIcon) {
  if (!['lab', 'guide'].includes(stage)) throw Error('unknown stage');
  const lab = stage === 'lab',
    [rpId, rpModule, bpId, bpModule, jsId] = ids[stage],
    version = [1, 0, 0];
  const header = (uuid, side) => ({
    name: 'Roost ' + stage + ' ' + side,
    description: 'High-seat cargo menu',
    uuid,
    version,
    min_engine_version: [1, 26, 70],
  });
  const entries = {
    'BP/manifest.json': {
      format_version: 2,
      header: header(bpId, 'BP'),
      modules: [
        { type: 'data', uuid: bpModule, version },
        { type: 'script', uuid: jsId, language: 'javascript', entry: 'scripts/main.js', version },
      ],
      dependencies: [
        { uuid: rpId, version },
        { module_name: '@minecraft/server', version: '2.12.0' },
        { module_name: '@minecraft/server-ui', version: '2.0.0' },
      ],
    },
    'RP/manifest.json': {
      format_version: 2,
      header: header(rpId, 'RP'),
      modules: [{ type: 'resources', uuid: rpModule, version }],
    },
    'BP/scripts/main.js': script(lab ? 'lab.js' : 'guide.js'),
    'BP/scripts/menu.js': script('menu.js'),
    'BP/scripts/cargo.js': script('cargo.js'),
    'BP/items/key.json': {
      format_version: '1.26.70',
      'minecraft:item': {
        description: { identifier: 'roost:key', menu_category: { category: 'equipment' } },
        components: {
          'minecraft:max_stack_size': 1,
          'minecraft:icon': initialIcon ? 'tripwire_hook' : 'roost_cargo_key',
          'minecraft:display_name': { value: 'roost.key' },
          'minecraft:interact_button': true,
          'roost:access': {},
        },
      },
    },
    'RP/texts/languages.json': Object.keys(words),
  };
  const loft = files(false),
    ctl = JSON.parse(loft['resource_packs/probe/render_controllers/loft.json']);
  entries['RP/render_controllers/roost.json'] = {
    format_version: ctl.format_version,
    render_controllers: { 'controller.render.roost': ctl.render_controllers['controller.render.aw_loft'] },
  };
  entries['RP/textures/roost/tower.png'] = loft['resource_packs/probe/textures/aw/loft.png'];
  const kinds = lab ? ['fixed', 'raised'] : ['fixed'];
  for (const kind of kinds) {
    const id = 'roost:' + kind,
      geo = 'geometry.roost.' + kind;
    const bp = actor(kind),
      rp = visual(kind),
      shape = model(kind);
    const e = bp['minecraft:entity'];
    e.description.identifier = id;
    e.components['minecraft:type_family'].family = ['roost_tower'];
    shape['minecraft:geometry'][0].description.identifier = geo;
    Object.assign(rp['minecraft:client_entity'].description, {
      identifier: id,
      geometry: { default: geo },
      textures: { default: 'textures/roost/tower' },
      render_controllers: ['controller.render.roost'],
    });
    entries['BP/entities/' + kind + '.json'] = bp;
    entries['RP/entity/' + kind + '.entity.json'] = rp;
    entries['RP/models/entity/' + kind + '.geo.json'] = shape;
  }
  for (const [locale, msg] of Object.entries(words)) {
    entries['RP/texts/' + locale + '.lang'] =
      [
        ...keys.map((key, i) => 'roost.' + key + '=' + msg[i]),
        ...kinds.flatMap((kind) => [
          'action.hint.exit.roost:' + kind + '=' + msg[2],
          'entity.roost:' + kind + '.name=' + msg[0],
        ]),
      ].join('\n') + '\n';
  }
  if (!initialIcon) {
    entries['RP/textures/item_texture.json'] = {
      resource_pack_name: 'roost',
      texture_name: 'atlas.items',
      texture_data: { roost_cargo_key: { textures: 'textures/items/roost_cargo_key' } },
    };
    entries['RP/textures/items/roost_cargo_key.png'] = keyIcon();
  }
  return { bpId, rpId, version, entries };
}

export function build(stage, dir, initialIcon = false) {
  const { bpId, rpId, version, entries } = create(stage, initialIcon);
  mkdirSync(dir);
  const write = (path, data) => {
    const dest = join(dir, path);
    mkdirSync(dirname(dest), { recursive: true });
    const bytes = data instanceof Uint8Array
      ? Buffer.from(data)
      : Buffer.from(typeof data === 'string' ? data : JSON.stringify(data, null, 2) + '\n');
    writeFileSync(dest, bytes, { flag: 'wx' });
    return bytes;
  };
  const pair = {};
  for (const [path, data] of Object.entries(entries))
    pair[path] = write(
      path.replace(/^BP\//, 'behavior_packs/roost/').replace(/^RP\//, 'resource_packs/roost/'),
      data,
    );
  write('world_behavior_packs.json', [{ pack_id: bpId, version }]);
  write('world_resource_packs.json', [{ pack_id: rpId, version }]);
  write('roost-' + stage + '.mcaddon', zipSync(pair, { mtime: new Date(2026, 11, 31) }));
  return pair;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  build(process.argv[2], process.argv[3], process.argv[4] === '--initial-icon');
