import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { png } from '../r161-190/art.mjs';

const versions = {
  hud: ['a493bc11-c649-4eb1-a34e-dfb4d15c07ac', 'aa48f2c6-fb81-43ee-a0f6-145e650aac80'],
  common: ['fc1c9b89-e443-463e-b1e8-68f1d0ffd742', '016fdc44-40e8-4f4b-a4ae-891161f50f6b'],
  lab: ['3f815447-229d-4b6f-982c-56d530dfa6cb', 'cbe1ef28-e08a-49a2-a177-8e96311f7c65'],
  guide: ['4b63206f-db27-49ef-8c27-69d08a34fa0d', 'aa025fef-30ed-46ac-bfc4-fcbe23282056'],
};
const slot = { binding_type: 'collection', binding_collection_name: '$item_collection_name',
  binding_name: '#item_id_aux', binding_condition: 'always' };
function read(expr, target = '#visible') {
  return [slot, { binding_type: 'view', source_property_name: expr, target_property_name: target }];
}
const anchor = { anchor_from: 'top_left', anchor_to: 'top_left' };
function badge(name, id) {
  return { type: 'image', texture: 'textures/slotmark/' + name, size: [6, 6], ...anchor, offset: [1, 1],
    layer: 31, bindings: read('((#item_id_aux / 65536) = ' + id + ')') };
}
export function ui(mode) {
  const controls = [{ slotmark_sword: badge('sword', 318) }, { slotmark_stone: badge('stone', 1) }];
  controls.push({ slotmark_glint: {
    type: 'image', texture: 'textures/slotmark/glint', size: [6, 6], ...anchor,
    offset: [11, 1], layer: 31,
    bindings: read('((#item_id_aux / 32768) = 637)'),
  } });
  if (mode === 'common' || mode === 'lab') controls.push({ slotmark_probe: {
    type: 'label', size: [18, 10], offset: [0, 1], layer: 32, text: '#text',
    font_size: 'small', color: [1, 1, 1], shadow: true, localize: false, text_alignment: 'center',
    bindings: read("('n' + (#item_id_aux / 65536))", '#text'),
  } });
  return { namespace: 'common', container_item: {
    modifications: [{ array_name: 'controls', operation: 'insert_back', value: controls }],
  } };
}
export function build(mode, dir) {
  if (!Object.hasOwn(versions, mode)) throw Error('Expected common, lab, guide or hud');
  const [uuid, resource] = versions[mode];
  const version = [1, 0, 0];
  const files = {};
  function put(path, value) {
    files[path] = Buffer.isBuffer(value) ? value : Buffer.from(JSON.stringify(value, null, 2) + '\n');
  }
  put('manifest.json', {
    format_version: 2,
    header: { name: 'Slotmark ' + mode, description: 'Slot corner badges', uuid, version, min_engine_version: [1, 26, 70] },
    modules: [{ type: 'resources', uuid: resource, version }],
  });
  const common = ui(mode);
  put('ui/ui_common.json', common);
  if (mode !== 'common') put('ui/inventory_screen.json', {
    namespace: 'crafting', inventory_container_item: common.container_item,
  });
  for (const [name, rows, color] of [
    ['sword', ['..##..', '.#**#.', '#****#', '#****#', '.#**#.', '..##..'], [255, 62, 163]],
    ['glint', ['..##..', '..**..', '#****#', '#****#', '..**..', '..##..'], [255, 207, 52]],
    ['stone', ['######', '#****#', '#*##*#', '#*##*#', '#****#', '######'], [32, 247, 193]],
  ]) put('textures/slotmark/' + name + '.png', png(6, 6, (x,y) => ({
    '.': [0, 0, 0, 0], '#': [34, 20, 54], '*': color,
  })[rows[y][x]]));
  if (mode === 'hud') {
    const grid = structuredClone(common.container_item);
    for (const control of grid.modifications[0].value) {
      const icon = Object.values(control)[0];
      icon.bindings[0].binding_collection_name = '$hotbar_collection_name';
      icon.offset[0] += 1;
      icon.offset[1] += 2;
    }
    put('ui/hud_screen.json', { namespace: 'hud', gui_hotbar_grid_item: grid });
  }
  mkdirSync(dir);
  for (const [file, bytes] of Object.entries(files)) {
    const target = join(dir, 'resource_packs', 'slotmark', file);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes, { flag: 'wx' });
  }
  writeFileSync(join(dir, 'world_resource_packs.json'), JSON.stringify([{ pack_id: uuid, version }]));
  writeFileSync(join(dir, 'world_behavior_packs.json'), '[]');
  writeFileSync(join(dir, 'Slotmark.mcpack'), zipSync(files));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, dir, ...extra] = process.argv.slice(2);
  if (!dir || extra.length) throw Error('Usage: node slotmark.mjs common|lab|guide|hud new-directory');
  build(mode, dir);
}
