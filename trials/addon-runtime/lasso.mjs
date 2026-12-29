import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { owlTexture } from './owl-files.mjs';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { crc32, deflateSync } from 'node:zlib';

function icon() {
  const grid = [
    '......++++++....',
    '....++YYYYYY++..',
    '...+YY++++++YY+.',
    '..+YY+......+Y+.',
    '..+Y+.......+Y+.',
    '..+Y+.......+Y+.',
    '..+YY+......+Y+.',
    '...+YY+....+YY+.',
    '....+YCC+++YY+..',
    '....+CCCYYY++...',
    '...+YY++YYY+....',
    '..+YY+..+YY+....',
    '.+YY+..+YY+.....',
    '.+Y+..+YY+......',
    '..+++++++.......',
    '................',
  ];
  const raw = Buffer.alloc(16 * 65);
  for (const [y, row] of grid.entries()) {
    if (row.length !== 16) throw Error('row ' + y);
    for (const [x, s] of [...row].entries())
      if (s !== '.')
        raw.writeUInt32BE({ '+': 0x6d402cff, C: 0x27d9d0ff, Y: 0xffc960ff }[s], y * 65 + 1 + x * 4);
  }
  const u = (n) => {
    const b = Buffer.alloc(4);
    b.writeUInt32BE(n);
    return b;
  };
  const chunk = (k, b) => {
    const body = Buffer.concat([Buffer.from(k), b]);
    return Buffer.concat([u(b.length), body, u(crc32(body))]);
  };
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u(16), u(16), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
// Rebuild the two early event controls without duplicating the ray and movement routines.
function itemControl(pull, main, guarded) {
  const head = pull
    .split('export function register(')[0]
    .replace('{system,world}', '{system}')
    .replace('cast(player,expectedId)', 'cast(player)')
    .replace(/^ if\(expectedId!==.*\n/m, '');
  const component = `export function register(observe=()=>{}){
 system.beforeEvents.startup.subscribe(({itemComponentRegistry})=>{
  itemComponentRegistry.registerCustomComponent('aw:cast',{
   onUse({source${guarded ? ',itemStack' : ''}}){
${guarded ? "    if(source.getItemCooldown('aw_lasso')>0)return;\n" : ''}    let result;
    try{result=cast(source)}
    catch(err){console.warn('Could not pull this entity: '+String(err));result='Unavailable'}
${guarded ? "    if(result==='Cast')itemStack?.getComponent('minecraft:cooldown')?.startCooldown(source);\n" : ''}    observe(source,result);
    source.onScreenDisplay.setActionBar('Ridge Lasso  |  '+result);
   }
  });
 });
}
`;
  let lab = main
    .replace('p,result,path', 'p,result')
    .replace('result,path,crew', 'result,crew')
    .replace('item:e.itemStack?.typeId,cancel:e.cancel,', '');
  if (guarded)
    lab = lab.replace(
      /world\.beforeEvents\.itemUse\.subscribe[\s\S]*?(?=world\.afterEvents\.itemUse\.subscribe)/,
      '',
    );
  return [head + component, lab];
}
export function lassoFiles(mode = 'demo') {
  if (!['guard', 'item', 'lab', 'demo'].includes(mode)) throw Error('Choose guard, item, lab or demo');
  const lab = mode !== 'demo',
    files = new Map();
  const bp = 'behavior_packs/lasso/',
    rp = 'resource_packs/lasso/';
  const version = [1, 0, 0];
  const ids = [
    'e506a71d-0544-4d10-9766-3502a3dbcdcb',
    '52b19b7f-3e85-47f2-9153-c33ac41a13bd',
    'c2469f65-6645-42ca-9077-dec5eed24a14',
    '9ab21aed-4de0-481f-8532-adb6fcab25eb',
    'dbc5803d-872e-4b71-9dce-8be1400ed955',
  ];
  const header = (k, uuid) => ({
    name: (lab ? 'Lasso Lab ' : 'Rope School ') + k,
    description: 'A short-range pull',
    uuid,
    version,
    min_engine_version: [1, 26, 70],
  });
  const put = (key, v) =>
    files.set(key, Buffer.isBuffer(v) ? v : Buffer.from(JSON.stringify(v, null, 2) + '\n'));
  put(bp + 'manifest.json', {
    format_version: 2,
    header: header('BP', ids[0]),
    modules: [
      { type: 'data', uuid: ids[1], version },
      { type: 'script', uuid: ids[2], version, language: 'javascript', entry: 'scripts/main.js' },
    ],
    dependencies: [
      { module_name: '@minecraft/server', version: '2.12.0' },
      { uuid: ids[3], version },
    ],
  });
  put(rp + 'manifest.json', {
    format_version: 2,
    header: header('RP', ids[3]),
    modules: [{ type: 'resources', uuid: ids[4], version }],
  });
  put('world_behavior_packs.json', [{ pack_id: ids[0], version }]);
  put('world_resource_packs.json', [{ pack_id: ids[3], version }]);
  const script = (s) =>
    readFileSync(new URL('./lasso-' + s + '.js', import.meta.url), 'utf8')
      .replaceAll('\r\n', '\n')
      .trimEnd() + '\n';
  let pull = script('pull'),
    main = lab ? script('lab') : script('demo');
  if (mode === 'guard' || mode === 'item') [pull, main] = itemControl(pull, main, mode === 'guard');
  put(bp + 'scripts/pull.js', Buffer.from(pull));
  put(bp + 'scripts/main.js', Buffer.from(main));
  put(bp + 'items/lasso.json', {
    format_version: '1.26.70',
    'minecraft:item': {
      description: { identifier: 'aw:lasso', menu_category: { category: 'equipment' } },
      components: {
        'minecraft:max_stack_size': 1,
        'minecraft:icon': 'aw_lasso',
        'minecraft:display_name': { value: 'Ridge Lasso' },
        'minecraft:interact_button': true,
        'minecraft:cooldown': { category: 'aw_lasso', duration: 1 },
        'aw:cast': {},
      },
    },
  });
  put(rp + 'textures/item_texture.json', {
    resource_pack_name: 'aw_lasso',
    texture_name: 'atlas.items',
    texture_data: { aw_lasso: { textures: 'textures/items/aw_lasso' } },
  });
  put(rp + 'textures/items/aw_lasso.png', icon());
  put(rp + 'textures/target.png', owlTexture());
  const shapes = [];
  for (const [id, weight, color] of [
    ['bobbin', 0, 5],
    ['spool', 0.5, 4],
    ['bollard', 1, 1],
  ]) {
    const identifier = 'aw:' + id;
    put(bp + 'entities/' + id + '.json', {
      format_version: '1.26.70',
      'minecraft:entity': {
        description: { identifier, is_spawnable: false, is_summonable: true },
        components: {
          'minecraft:type_family': { family: ['aw_lasso_test', 'mob'] },
          'minecraft:physics': {},
          'minecraft:collision_box': { width: 0.8, height: 1.9 },
          'minecraft:health': { value: 100, max: 100 },
          'minecraft:knockback_resistance': { value: weight },
          'minecraft:persistent': {},
        },
      },
    });
    put(rp + 'entity/' + id + '.entity.json', {
      format_version: '1.10.0',
      'minecraft:client_entity': {
        description: {
          identifier,
          materials: { default: 'entity_alphatest' },
          textures: { default: 'textures/target' },
          geometry: { default: 'geometry.aw_' + id },
          render_controllers: ['controller.render.default'],
        },
      },
    });
    const box = (x, y, z, w, h, d, c) => ({
      origin: [x - w / 2, y, z - d / 2],
      size: [w, h, d],
      uv: Object.fromEntries(
        ['north', 'south', 'east', 'west', 'up', 'down'].map((face) => [
          face,
          { uv: [3, c * 32 + 3], uv_size: [4, 4] },
        ]),
      ),
    });
    shapes.push({
      description: {
        identifier: 'geometry.aw_' + id,
        texture_width: 128,
        texture_height: 256,
        visible_bounds_width: 4,
        visible_bounds_height: 4,
        visible_bounds_offset: [0, 1, 0],
      },
      bones: [
        {
          name: 'root',
          pivot: [0, 0, 0],
          cubes: [
            box(0, 0, 0, 12, 2, 12, 1),
            box(0, 2, 0, 10, 2, 10, color),
            box(0, 4, 0, 5, 12, 5, 3),
            box(0, 6, 0, 7, 5, 7, color),
            box(0, 16, 0, 14, 11, 8, 1),
            box(0, 15, 0, 10, 13, 8, 1),
            box(0, 17, 0, 15, 9, 9, color),
            box(0, 15.5, 0, 10, 12, 9, color),
            box(0, 19, 0, 11, 5, 10, 0),
            box(0, 17.5, 0, 7, 8, 10, 0),
            box(0, 19, 0, 5, 5, 11, color),
            box(0, 20, 0, 3, 3, 12, 1),
            box(0, 28, 0, 8, 2, 6, 2),
          ],
        },
      ],
    });
  }
  put(rp + 'models/entity/targets.geo.json', { format_version: '1.12.0', 'minecraft:geometry': shapes });
  return files;
}
export function writeLasso(out, mode = 'demo') {
  const files = lassoFiles(mode);
  if (out.endsWith('.mcaddon')) {
    if (mode !== 'demo') throw Error('Use a fresh folder for lab worlds');
    const parts = {};
    for (const [name, bytes] of files) {
      if (!name.includes('/')) continue;
      parts[name.replace('behavior_packs/lasso/', 'LassoBP/').replace('resource_packs/lasso/', 'LassoRP/')] =
        bytes;
    }
    writeFileSync(out, zipSync(parts), { flag: 'wx' });
    return;
  }
  mkdirSync(out);
  for (const [name, bytes] of files) {
    const path = join(out, name);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, bytes, { flag: 'wx' });
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2]) throw Error('Usage: node lasso.mjs <new folder or .mcaddon> [guard|item|lab|demo]');
  writeLasso(process.argv[2], process.argv[3]);
}
