import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { menuMapper } from './map.mjs';
import { board, serverForm } from './board.mjs';
import { ore, question, solid, sun } from './pixels.mjs';

const version = [1, 0, 0];
const manifest = (name, uuid, modules) => ({
  format_version: 2,
  header: { name: 'Quarry Icons ' + name, description: 'Item IDs and menu art', version, uuid, min_engine_version: [1, 26, 70] },
  modules: modules.map(m => ({ ...m, version })),
});
const rp = manifest('RP', 'b59966d5-c2de-4dcf-828a-7b36cb6944c0', [
  { type: 'resources', uuid: '8a450688-bbc0-40a2-83c2-2b4d3c36f1fc' },
]);
const bp = manifest('BP', '1a033ca3-8295-4d64-88ba-b535eed6292e', [
  { type: 'data', uuid: 'cdbbf70d-6949-471c-8fa9-bf5bb760f8ab' },
  { type: 'script', language: 'javascript', entry: 'scripts/show.js', uuid: '72b04d6f-97d6-4cc3-9705-3eda5298bb51' },
]);
bp.dependencies = [{ uuid: rp.header.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' },
  { module_name: '@minecraft/server-ui', version: '2.0.0' }];
const material = texture => ({ texture, render_method: 'opaque' });
const atlas = (texture_name, texture_data) => ({ resource_pack_name: 'quarry', texture_name, texture_data });

export function build(vanilla, out) {
  const local = name => readFileSync(new URL(name, import.meta.url), 'utf8');
  const requests = JSON.parse(local('requests.json'));
  mkdirSync(out);
  const archive = {};
  function write(path, obj) {
    const bytes = obj instanceof Uint8Array ? obj : Buffer.from(typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2) + '\n');
    const file = join(out, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, bytes, { flag: 'wx' });
    return bytes;
  }
  const part = (root, role) => (name, data) => {
    archive[role + '/' + name] = write(root + '/' + name, data);
  };
  const b = 'behavior_packs/quarry', r = 'resource_packs/quarry';
  const behavior = part(b, 'BP'), resource = part(r, 'RP');
  for (const [kind, pack] of [['behavior', bp], ['resource', rp]]) {
    write('world_' + kind + '_packs.json', [{ pack_id: pack.header.uuid, version }]);
  }
  behavior('manifest.json', bp);
  resource('manifest.json', rp);
  behavior('items/gem.json', { format_version: '1.26.70', 'minecraft:item': {
    description: { identifier: 'quarry:sunstone', menu_category: { category: 'items' } },
    components: { 'minecraft:icon': { textures: { default: 'quarry_gem' } }, 'minecraft:display_name': { value: 'Sunstone' } },
  } });
  behavior('blocks/ore.json', { format_version: '1.26.70', 'minecraft:block': {
    description: { identifier: 'quarry:banded_ore', menu_category: { category: 'nature' } },
    components: {
      'minecraft:geometry': { identifier: 'minecraft:geometry.full_block' },
      'minecraft:material_instances': { '*': material('quarry_side'), up: material('quarry_cap') },
    },
  } });
  resource('textures/item_texture.json', atlas('atlas.items', { quarry_gem: { textures: 'textures/items/quarry_cut' } }));
  resource('textures/items/quarry_cut.png', sun);
  resource('textures/terrain_texture.json', atlas('atlas.terrain', {
    quarry_side: { textures: 'textures/blocks/quarry_stripe' }, quarry_cap: { textures: 'textures/blocks/quarry_rings' },
  }));
  resource('textures/blocks/quarry_stripe.png', ore(false));
  resource('textures/blocks/quarry_rings.png', ore(true));
  resource('textures/ui/quarry/question.png', question);
  for (const [k, c] of Object.entries({ base: '101825', default: '1d2e43', hover: '2d5263', pressed: '3e746f' })) {
    resource('textures/ui/quarry/' + k + '.png', solid(c));
  }
  const resolve = menuMapper([['rp', vanilla], ['rp', join(out, r)], ['bp', join(out, b)]]);
  const mapping = requests.map(resolve);
  const variants = {
    'minecraft:stone': { index: 0 },
    'minecraft:acacia_door': { icon: 'textures/blocks/door_acacia_upper' },
    'quarry:banded_ore': { face: 'up' },
  };
  const rows = mapping.map(({ id, path }) => ({ id, path, alt: resolve({ id, ...variants[id] }).path }));
  write('map.json', mapping);
  behavior('scripts/rows.js', 'export const rows = ' + JSON.stringify(rows, null, 2) + ';\n');
  behavior('scripts/show.js', local('show.js'));
  resource('ui/_ui_defs.json', { ui_defs: ['ui/quarry.json'] });
  resource('ui/server_form.json', serverForm);
  resource('ui/quarry.json', board(rows));
  write('quarry_icons.mcaddon', zipSync(archive));
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [vanilla, out, ...rest] = process.argv.slice(2);
  if (!out || rest.length) throw Error('Usage: node build.mjs <vanilla RP> <new-folder>');
  build(vanilla, out);
}
