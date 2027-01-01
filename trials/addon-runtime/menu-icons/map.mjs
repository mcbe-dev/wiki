// Resolve a small, explicit menu list from unpacked pack metadata. Does not open game archives.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { stripJsonComments } from '../../../scripts/page-checks.mjs';

const read = file => JSON.parse(stripJsonComments(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')));
const optional = file => existsSync(file) ? read(file) : {};
const full = key => key.includes(':') ? key : 'minecraft:' + key;
const pathOK = path => typeof path === 'string' && /^textures\/(?:[a-zA-Z0-9_.-]+\/)*[a-zA-Z0-9_.-]+$/.test(path)
  && !path.split('/').some(k => k === '.' || k === '..') && !/\.(png|tga|jpe?g)$/i.test(path);

function* definitions(folder) {
  if (!existsSync(folder)) return;
  for (const entry of readdirSync(folder, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const file = join(folder, entry.name);
    if (entry.isDirectory()) yield* definitions(file);
    else if (entry.isFile() && /\.json$/i.test(entry.name)) yield read(file);
  }
}

function texture(entry, index) {
  let value = entry?.textures;
  if (Array.isArray(value)) {
    if (!Number.isInteger(index)) return { reason: 'choose-index', choices: value.length };
    if (index < 0 || index >= value.length) return { reason: 'bad-index', choices: value.length };
    value = value[index];
  }
  const path = typeof value === 'string' ? value : value?.path;
  return pathOK(path) ? { path } : { reason: 'no-single-path' };
}

// Supply explicit RP/BP directories in ascending priority. A later definition replaces an earlier key.
export function menuMapper(packs) {
  const itemAtlas = new Map(), terrain = new Map(), blocks = new Map(), icons = new Map();
  const resources = [];
  for (const [type, folder] of packs) {
    if (!['rp', 'bp'].includes(type) || !statSync(folder).isDirectory()) throw Error('Expected a pack directory');
    if (type === 'bp') {
      for (const definition of definitions(join(folder, 'items'))) {
        const item = definition['minecraft:item'];
        if (!item?.description?.identifier) continue;
        const icon = item.components?.['minecraft:icon'];
        icons.set(item.description.identifier, typeof icon === 'string' ? icon : icon?.textures?.default ?? icon?.texture);
      }
      for (const definition of definitions(join(folder, 'blocks'))) {
        const block = definition['minecraft:block'];
        const materials = block?.components?.['minecraft:material_instances'];
        if (!block?.description?.identifier || !materials) continue;
        const faces = Object.fromEntries(Object.entries(materials).map(([k, v]) => [k, v?.texture]));
        blocks.set(block.description.identifier, { faces, source: 'material' });
      }
    } else {
      const paths = new Set((optional(join(folder, 'contents.json')).content ?? []).map(e => e.path));
      resources.unshift({ folder, paths });
      for (const [file, atlas] of [['item_texture', itemAtlas], ['terrain_texture', terrain]]) {
        const definitions = optional(join(folder, 'textures', file + '.json')).texture_data;
        for (const [key, value] of Object.entries(definitions ?? {})) atlas.set(key, value);
      }
      for (const [id, block] of Object.entries(optional(join(folder, 'blocks.json')))) {
        if (!block?.textures) continue;
        const faces = typeof block.textures === 'string' ? { '*': block.textures } : block.textures;
        blocks.set(full(id), { faces, source: 'terrain' });
      }
    }
  }

  function evidence(path) {
    if (!pathOK(path)) return null;
    for (const { folder, paths } of resources) for (const ext of ['.png', '.tga', '.jpg', '.jpeg']) {
      const name = path + ext;
      if (existsSync(join(folder, name))) return 'file';
      if (paths.has(name)) return 'listed';
    }
    return null;
  }

  return request => {
    const { id, face = 'north', index, icon } = typeof request === 'string' ? { id: request } : request;
    if (typeof id !== 'string' || !/^[a-z0-9_]+:[a-z0-9_.-]+$/.test(id)) throw Error('Expected namespace:item');
    const [ns, short] = id.split(':');
    const result = (source, data) => {
      if (data.reason) return { id, source, ...data };
      const proof = evidence(data.path);
      return proof ? { id, source, path: data.path, proof } : { id, source, reason: 'file-not-found' };
    };
    if (icon !== undefined) {
      if (!pathOK(icon)) throw Error('Expected an extensionless path below textures/');
      return result('override', { path: icon });
    }
    if (icons.has(id)) return result('item-icon', texture(itemAtlas.get(icons.get(id)), index));
    // The two door halves in terrain are not the carried item. Only one tested alias here.
    if (id === 'minecraft:acacia_door') return result('door-icon', { path: 'textures/items/door_acacia' });
    if (ns === 'minecraft' && short.endsWith('_door')) return { id, source: 'door', reason: 'provide-icon' };
    if (ns === 'minecraft') {
      if (itemAtlas.has(short)) return result('atlas-guess', texture(itemAtlas.get(short), index));
      const path = 'textures/items/' + short;
      if (evidence(path)) return result('file-guess', { path });
    }
    const block = blocks.get(id);
    if (block) {
      const { faces, source } = block;
      const key = (Object.hasOwn(faces, face) ? faces[face] : null)
        ?? (['north', 'south', 'west', 'east'].includes(face) ? faces.side : undefined) ?? faces['*'];
      return result(source, texture(terrain.get(key), index));
    }
    return { id, source: 'unknown', reason: 'no-definition' };
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [file, ...args] = process.argv.slice(2);
  if (!file || !args.length || args.length % 2) throw Error('Usage: node map.mjs requests.json --rp <dir> [--bp <dir> ...]');
  const packs = [];
  for (let i = 0; i < args.length; i += 2) {
    if (!['--rp', '--bp'].includes(args[i])) throw Error('Expected --rp or --bp');
    packs.push([args[i].slice(2), args[i + 1]]);
  }
  console.log(JSON.stringify(read(file).map(menuMapper(packs)), null, 2));
}
