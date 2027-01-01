import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import {
  bandMesh, bodyMesh, bodyTexture, chartMesh, chartTexture, dyeMask, icon, motion, palette, swatches, trimTexture,
} from './band-finch-art.mjs';

const version = [1, 0, 0];
const variant = n => '4f830217-f666-42b3-9b45-2f5e31b1e1' + String(n).padStart(2, '0');
const kind = { band: 'aw:band_finch', crest: 'aw:crest_finch', chart: 'aw:dye_chart', mixed: 'aw:mix_finch' };
const property = 'aw:band';
const admin = 'aw.tailor';
const event = entry => 'aw:paint_' + entry.name;
const signal = name => ({ event: name, target: 'self' });
const color = { type: 'int', range: [0, 15], default: 14, client_sync: true };

function paint(entry) {
  return {
    on_interact: {
      filters: { all_of: [
        { test: 'has_equipment', subject: 'other', domain: 'interaction_hand', value: entry.item },
        { test: 'int_property', subject: 'self', domain: property, operator: '!=', value: entry.index },
        { any_of: [
          { test: 'is_owner', subject: 'other', value: true },
          { test: 'has_tag', subject: 'other', value: admin },
        ] },
      ] },
      ...signal(event(entry)),
    },
    use_item: true, swing: true, interact_text: 'action.interact.dye',
  };
}

export function behavior(type) {
  const chart = type === 'chart';
  const controlled = type === 'crest' || type === 'mixed';
  const description = {
    identifier: kind[type], is_spawnable: !chart && type !== 'mixed', is_summonable: true,
  };
  const components = {
    'minecraft:type_family': { family: ['aw_finch', 'mob'] },
    'minecraft:health': { value: 24, max: 24 },
    'minecraft:collision_box': chart ? { width: 1.58, height: 1.65 } : { width: 0.91, height: 1.52 },
    'minecraft:physics': {}, 'minecraft:persistent': {},
    'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false },
    'minecraft:nameable': {},
  };
  const entity = { description, components };
  if (!controlled || type === 'mixed') {
    components['minecraft:color'] = { value: 14 };
    components['minecraft:is_dyeable'] = { interact_text: 'action.interact.dye' };
  }
  if (controlled) {
    description.properties = { [property]: color };
    components['minecraft:interact'] = { interactions: palette.map(paint) };
    entity.component_groups = {
      'aw:wild': { 'minecraft:tameable': {
        probability: 1, tame_items: ['minecraft:wheat_seeds'], tame_event: signal('aw:bond'),
      } },
      'aw:friend': { 'minecraft:is_tamed': {} },
    };
    entity.events = {
      'minecraft:entity_spawned': { add: { component_groups: ['aw:wild'] } },
      'aw:bond': { remove: { component_groups: ['aw:wild'] }, add: { component_groups: ['aw:friend'] } },
    };
    for (const row of palette) entity.events[event(row)] = { set_property: { [property]: row.index } };
  }
  if (chart) {
    description.properties = { 'aw:observed': { type: 'int', range: [-1, 15], default: -1 } };
    entity.events = {
      'aw:reset': { set_property: { 'aw:observed': -1 } },
      'aw:read': { sequence: palette.map(row => ({
        filters: { test: 'is_color', subject: 'self', value: row.filter },
        set_property: { 'aw:observed': row.index },
      })) },
    };
  }
  return { format_version: '1.26.0', 'minecraft:entity': entity };
}

const root = 'textures/entity/aw_finch/';
export function client(type) {
  const chart = type === 'chart';
  const layered = type === 'crest';
  const description = {
    identifier: kind[type],
    materials: { default: 'entity_alphatest' },
    textures: { default: root + (chart ? 'chart' : 'feathers') },
    geometry: { default: chart ? 'geometry.aw.chart' : 'geometry.aw.finch' },
    render_controllers: [chart ? 'controller.render.aw.chart' : 'controller.render.aw.finch'],
  };
  if (chart) {
    for (const [index, mat] of swatches.entries()) description.materials['row' + index] = mat;
  } else {
    description.spawn_egg = {
      base_color: '#1f3e55', overlay_color: layered ? '#ffc250' : '#47b7b3',
    };
    description.scripts = { animate: ['idle'] };
    description.animations = { idle: 'animation.aw.finch.idle' };
    description.geometry.band = 'geometry.aw.band';
    description.materials.band = layered ? 'entity_alphatest' : 'entity_change_color';
    if (layered) {
      for (const row of palette) description.textures[row.name] = root + 'trim/' + row.name;
    } else {
      description.textures.band = root + 'mask';
    }
    description.render_controllers.push(layered ? 'controller.render.aw.trim' : 'controller.render.aw.dye');
  }
  return { format_version: '1.10.0', 'minecraft:client_entity': { description } };
}

export function controllers(probe) {
  const main = { geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }], textures: ['Texture.default'] };
  const loop = { geometry: 'Geometry.band', materials: [{ '*': 'Material.band' }] };
  const rc = {
    'controller.render.aw.finch': main,
    'controller.render.aw.dye': { ...loop, textures: ['Texture.band'] },
    'controller.render.aw.trim': {
      ...loop,
      arrays: { textures: { 'Array.trims': palette.map(row => 'Texture.' + row.name) } },
      textures: ["Array.trims[query.property('aw:band')]"],
    },
  };
  if (probe) rc['controller.render.aw.chart'] = {
    ...main, materials: [...main.materials, ...swatches.map((_, i) => ({ ['strip' + i]: 'Material.row' + i }))],
  };
  return { format_version: '1.8.0', render_controllers: rc };
}

const encode = content => Buffer.isBuffer(content) ? content : Buffer.from(
  typeof content === 'string' ? content : JSON.stringify(content, null, 2) + '\n',
);

function packs(probe, blank) {
  const n = blank ? 10 : probe ? 20 : 0;
  const header = id => ({
    name: probe ? 'Band Finch • dye trials' : 'Band Finch',
    description: probe ? 'Isolated interaction observations.' : 'Dye a collar or tame a finch with wheat seeds.',
    uuid: variant(n + id), version, min_engine_version: [1, 26, 70],
  });
  const emblem = icon();
  const bp = {
    'manifest.json': {
      format_version: 2, header: header(0), modules: [{ type: 'data', version, uuid: variant(n + 1) }],
      dependencies: [{ uuid: variant(n + 2), version }],
    },
    'pack_icon.png': emblem,
  };
  const rp = {
    'manifest.json': {
      format_version: 2, header: header(2), modules: [{ type: 'resources', version, uuid: variant(n + 3) }],
      capabilities: ['pbr'],
    },
    'pack_icon.png': emblem,
    'models/entity/finch.geo.json': bodyMesh(),
    'models/entity/band.geo.json': bandMesh(),
    'animations/finch.animation.json': motion,
    'render_controllers/finch.render_controllers.json': controllers(probe),
    [root + 'feathers.png']: bodyTexture(),
    [root + 'mask.tga']: dyeMask(blank ? 0 : 255),
    'texts/languages.json': ['en_US', 'ko_KR'],
  };
  for (const [lang, titles] of [
    ['en_US', ['Band finch', 'Crest finch', 'Dye chart', 'Mixed test']],
    ['ko_KR', ['목띠새', '볏깃새', '염색 견본', '혼합 시험']],
  ]) {
    rp['texts/' + lang + '.lang'] = Object.values(kind).slice(0, probe ? 4 : 2)
      .map((id, i) => 'entity.' + id + '.name=' + titles[i] + '\nitem.spawn_egg.entity.' + id + '.name=' +
        (lang === 'en_US' ? titles[i] + ' spawn egg' : titles[i] + ' 생성 알') + '\n').join('');
  }
  for (const entry of palette) rp[root + 'trim/' + entry.name + '.png'] = trimTexture(entry.rgb);
  if (probe) {
    const manifest = bp['manifest.json'];
    manifest.modules.push({ type: 'script', language: 'javascript', entry: 'scripts/main.js', version, uuid: variant(n + 4) });
    manifest.dependencies.push({ module_name: '@minecraft/server', version: '2.12.0' });
    bp['scripts/main.js'] = readFileSync(new URL('band-finch-probe.js', import.meta.url), 'utf8')
      .replaceAll('\r\n', '\n').replace("['PALETTE']", JSON.stringify(palette.map(row => row.item)));
    rp['models/entity/chart.geo.json'] = chartMesh();
    rp[root + 'chart.tga'] = chartTexture();
  }
  for (const type of Object.keys(kind).slice(0, probe ? 4 : 2)) {
    bp['entities/' + type + '.json'] = behavior(type);
    rp['entity/' + type + '.entity.json'] = client(type);
  }
  return { behavior_packs: bp, resource_packs: rp };
}

export function build(out) {
  mkdirSync(out);
  for (const folder of ['finch', 'dyes', 'blank']) {
    const probe = folder !== 'finch';
    const kit = {};
    for (const [type, files] of Object.entries(packs(probe, folder === 'blank'))) {
      for (const [file, value] of Object.entries(files)) {
        const path = join(out, folder, type, folder, file);
        mkdirSync(dirname(path), { recursive: true });
        const bytes = encode(value);
        writeFileSync(path, bytes, { flag: 'wx' });
        if (!probe) kit[(type === 'behavior_packs' ? 'FinchBP/' : 'FinchRP/') + file] = bytes;
      }
      const id = files['manifest.json'].header.uuid;
      writeFileSync(join(out, folder, 'world_' + type + '.json'), encode([{ pack_id: id, version }]), { flag: 'wx' });
    }
    if (!probe) writeFileSync(join(out, 'BandFinch.mcaddon'), zipSync(kit), { flag: 'wx' });
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 3) throw Error('Usage: node band-finch.mjs <new-output-folder>');
  build(process.argv[2]);
}
