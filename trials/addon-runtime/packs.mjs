import { createHash } from 'node:crypto';
import { dialFiles } from './dial-files.mjs';
import { clockFiles } from './clock-files.mjs';
import { owlFiles, owlTexture } from './owl-files.mjs';
import { ochreFiles, ochreVariants } from './ochre-files.mjs';
import { gateEffects } from './gate-effects.mjs';
import { relayEffects, relayEntities } from './relay-effects.mjs';
import { trailEffects, trailEntities } from './trail-effects.mjs';
import { nozzleEffects } from './nozzle-effects.mjs';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { versions as levels } from './api-check.mjs';
import { outcropFiles, outcropModes } from './outcrop.mjs';
import { schemaFor } from './palette.mjs';
import { formDefinitions, serverForm } from './form-ui.mjs';
import { hoverScreen } from './hover-ui.mjs';
import { itemBoard, itemHud, items, overlaps } from './item-ui.mjs';
import { pinScreen, pinHud, xyHud, xyMap } from './title-pin.mjs';
import { alphaChest } from './alpha-chest.mjs';
import { valleyChest, positionProbe } from './valley-chest.mjs';
import { valleyTextures } from './valley-textures.mjs';
import { presentUi, pocketPresent } from './present-ui.mjs';
import { mergePlayer } from './player-merge.mjs';
import { playerLayers, serverPlayer, clientPlayer, layerModel } from './weave-layers.mjs';
import { foldedChest, foldedPocket } from './folded-chest.mjs';

function uuid(label) {
  const hex = createHash('sha256').update('mcbe-wiki-runtime-v1/' + label).digest('hex');
  return [hex.slice(0, 8), hex.slice(8, 12), '4' + hex.slice(13, 16), 'a' + hex.slice(17, 20), hex.slice(20, 32)].join('-');
}

function json(path, value) {
  writeFileSync(path, JSON.stringify(value, null, 2) + '\n', { flag: 'wx' });
}

function pack(root, name, script, config, ids = [name, name, name], version = [1, 0, 0], api = '2.6.0', dependencies = [], minimum = [1, 26, 30], uuidLabel = script) {
  const dir = join(root, 'behavior_packs', name);
  mkdirSync(join(dir, 'scripts'), { recursive: true });
  const [header, data, code] = ids.map((key, i) => uuid(uuidLabel + '/' + i + '/' + key));
  json(join(dir, 'manifest.json'), {
    format_version: 2,
    header: { name: 'Wiki trial ' + name, description: 'Disposable test world only',
      uuid: header, version, min_engine_version: minimum },
    modules: [
      { type: 'data', uuid: data, version },
      { type: 'script', language: 'javascript', uuid: code, version, entry: 'scripts/main.js' }
    ],
    dependencies: [{ module_name: '@minecraft/server', version: api }, ...dependencies]
  });
  const source = readFileSync(new URL(script + '.js', import.meta.url), 'utf8');
  writeFileSync(join(dir, 'scripts/main.js'), source.replace('/*CONFIG*/{}', JSON.stringify(config)), { flag: 'wx' });
  return { pack_id: header, version };
}

export const storage = {
  seed: ['a', 'a', 'a'],
  version: ['a', 'a', 'a'],
  script: ['a', 'a', 'b'],
  data: ['a', 'b', 'a'],
  header: ['b', 'a', 'a'],
  other: ['b', 'b', 'b'],
  restore: ['a', 'a', 'a']
};

// Each entry is one matching permutation. "v" changes only a built-in property.
export const layouts = {
  base: ['v'], add: ['b'], repeat: ['ab'], same: ['a'],
  missing: ['c'], restore: ['ac'], overlap: ['b', 'd'],
  reverse: ['d', 'b'], tail: ['b', 'v'], gate: ['b', 'c'], front: ['c', 'b']
};

export const lifeCases = ['base', 'add', 'same', 'repeat', 'missing', 'restore', 'gate', 'front'];

function block(name) {
  const custom = id => ['aw:' + id, { label: id + '_state' }];
  return {
    format_version: '1.26.30',
    'minecraft:block': {
      description: { identifier: 'aw:' + name, states: { 'aw:on': [false, true] } },
      components: {
        'minecraft:geometry': { identifier: 'minecraft:geometry.full_block' },
        'minecraft:material_instances': { '*': { texture: 'stone', render_method: 'opaque' } },
        'aw:a': { label: 'a_base' }
      },
      permutations: layouts[name].map((ids, index) => ({
        condition: index ? "q.block_state('aw:on') == 1" : "q.block_state('aw:on')",
        components: ids === 'v' ? { 'minecraft:light_emission': 7 } : Object.fromEntries([...ids].map(custom))
      }))
    }
  };
}

export function generate(out) {
  mkdirSync(out, { recursive: true });
  function scenario(name, build, resources = []) {
    const root = join(out, name);
    mkdirSync(root);
    json(join(root, 'world_behavior_packs.json'), build(root));
    json(join(root, 'world_resource_packs.json'), resources);
  }
  for (const [name, ids] of Object.entries(storage)) {
    scenario(name, root => [
      pack(root, 'store', 'storage', { name }, ids, [1, 0, name === 'version' ? 1 : 0])
    ]);
  }
  scenario('capacity', root => [pack(root, 'capacity', 'capacity', {})]);
  for (const mode of ['matched', 'mismatch', 'control', 'upgrade']) {
    scenario('gen-' + mode, root => {
      const def = pack(root, 'generation', 'generation', {});
      const dir = join(root, 'behavior_packs/generation');
      mkdirSync(join(dir, 'features'));
      mkdirSync(join(dir, 'feature_rules'));
      json(join(dir, 'features/marker.json'), {
        format_version: '1.21.0',
        'minecraft:single_block_feature': {
          description: { identifier: 'aw:marker' },
          places_block: mode === 'upgrade' ? 'minecraft:emerald_block' : 'minecraft:diamond_block',
          enforce_placement_rules: false, enforce_survivability_rules: false, may_replace: ['minecraft:air']
        }
      });
      const file = mode === 'mismatch' ? 'other_name' : 'marker_rule';
      json(join(dir, 'feature_rules', file + '.json'), {
        format_version: '1.13.0',
        'minecraft:feature_rules': {
          description: { identifier: 'aw:marker_rule', places_feature: 'aw:marker' },
          conditions: {
            placement_pass: 'surface_pass',
            'minecraft:biome_filter': [{ test: 'has_biome_tag', operator: '!=', value: 'nether' }]
          },
          distribution: { iterations: mode === 'control' ? 0 : 1, coordinate_eval_order: 'zyx', x: 4, y: 286, z: 6 }
        }
      });
      return [def];
    });
  }
  for (const key of ['seed', 'script', 'header', 'carry']) {
    const action = key === 'carry' ? 'carry' : 'locker';
    const name = action === 'carry' ? action : 'locker-' + key;
    scenario(name, root => {
      // Carry uses pack()'s folder-based default IDs. Only the storage cases vary one UUID.
      const owner = key === 'carry' ? undefined : storage[key];
      const packs = ['A', 'B'].map(role =>
        pack(root, 'locker-' + role, action, { name, role }, role === 'A' ? owner : ['c', 'c', 'c'],
          [1, 0, 0], '2.12.0', [], [1, 26, 50])
      );
      const dir = join(root, 'behavior_packs/locker-A/blocks');
      mkdirSync(dir);
      for (const id of ['locker', 'other_locker']) {
        json(join(dir, id + '.json'), {
          format_version: '1.26.50',
          'minecraft:block': {
            description: { identifier: 'aw:' + id, states: { 'aw:on': [false, true] } },
            components: {
              'minecraft:geometry': { identifier: 'minecraft:geometry.full_block' },
              'minecraft:material_instances': { '*': { texture: 'stone', render_method: 'opaque' } },
              'minecraft:block_entity': { dynamic_properties: true }
            },
            permutations: [{ condition: "q.block_state('aw:on')", components: { 'minecraft:light_emission': 7 } }]
          }
        });
      }
      return packs;
    });
  }
  scenario('drops', root => {
    const bps = ['A', 'B'].map(role =>
      pack(root, 'drops-' + role, 'drops', { role }, undefined, [1, 0, 0], '2.12.0', [], [1, 26, 70]));
    const dir = join(root, 'behavior_packs/drops-A');
    mkdirSync(join(dir, 'blocks'));
    mkdirSync(join(dir, 'loot_tables/blocks'), { recursive: true });
    for (const name of ['plain', 'disabled', 'enabled']) {
      const identifier = 'aw:' + name;
      const file = 'loot_tables/blocks/' + name + '.json';
      const entry = { type: 'item', name: identifier };
      if (name !== 'plain') {
        entry.functions = [{ function: 'carry_over_block_entity_data', dynamic_properties: name === 'enabled' }];
      }
      json(join(dir, file), { pools: [{ rolls: 1, entries: [entry] }] });
      json(join(dir, 'blocks', name + '.json'), {
        format_version: '1.26.70',
        'minecraft:block': {
          description: { identifier, states: { 'aw:on': [false, true] } },
          components: {
            'minecraft:geometry': { identifier: 'minecraft:geometry.full_block' },
            'minecraft:material_instances': { '*': { texture: 'stone', render_method: 'opaque' } },
            'minecraft:block_entity': { dynamic_properties: true },
            'minecraft:destructible_by_mining': { base_time_to_destroy: 0.05 },
            'minecraft:loot': file
          },
          permutations: [{ condition: "q.block_state('aw:on')", components: { 'minecraft:light_emission': 7 } }]
        }
      });
    }
    return bps;
  });
  const version = [1, 0, 0];
  const twodialsRp = uuid('twodials/rp');
  scenario('twodials', root => {
    const rp = join(root, 'resource_packs/twodials');
    mkdirSync(rp, { recursive: true });
    mkdirSync(join(rp, 'textures'));
    json(join(rp, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial twodials', description: 'Session and server dials', uuid: twodialsRp, version, min_engine_version: [1, 26, 70] },
      modules: [{ type: 'resources', uuid: uuid('twodials/resources'), version }]
    });
    writeFileSync(join(rp, 'textures/aw_twodials.png'),
      owlTexture());
    const bp = pack(root, 'twodials', 'twodials', {}, undefined, version, '2.12.0', [{ uuid: twodialsRp, version }], [1, 26, 70]);
    const files = dialFiles();
    for (const folder of ['entity', 'models/entity', 'animations']) mkdirSync(join(rp, folder), { recursive: true });
    const dir = join(root, 'behavior_packs/twodials/entities');
    mkdirSync(dir, { recursive: true });
    for (const [name, data] of Object.entries(files.bp)) json(join(dir, name), data);
    for (const [name, data] of Object.entries(files.rp)) json(join(rp, name), data);
    return [bp];
  }, [{ pack_id: twodialsRp, version }]);
  const clockfaceRp = uuid('clockface/rp');
  scenario('clockface', root => {
    const rp = join(root, 'resource_packs/clockface');
    mkdirSync(rp, { recursive: true });
    mkdirSync(join(rp, 'textures'));
    json(join(rp, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial clockface', description: 'Clock comparison', uuid: clockfaceRp, version, min_engine_version: [1, 26, 70] },
      modules: [{ type: 'resources', uuid: uuid('clockface/resources'), version }]
    });
    writeFileSync(join(rp, 'textures/aw_clockface.png'),
      readFileSync(new URL('../../addons/json-ui-claims/rp/textures/entity/juc/white.png', import.meta.url)));
    const bp = pack(root, 'clockface', 'clockface', {}, undefined, version, '2.12.0', [], [1, 26, 70]);
    const files = clockFiles();
    for (const folder of ['entity', 'models/entity', 'animations']) mkdirSync(join(rp, folder), { recursive: true });
    const dir = join(root, 'behavior_packs/clockface/entities');
    mkdirSync(dir, { recursive: true });
    for (const [name, data] of Object.entries(files.bp)) json(join(dir, name), data);
    for (const [name, data] of Object.entries(files.rp)) json(join(rp, name), data);
    return [bp];
  }, [{ pack_id: clockfaceRp, version }]);
  const glanceRp = uuid('glance/rp');
  for (const variant of ['glance', 'glancefixed', 'glanceclean', 'glancecycle', 'glancemeter']) scenario(variant, root => {
    const rp = join(root, 'resource_packs/glance');
    mkdirSync(rp, { recursive: true });
    mkdirSync(join(rp, 'textures'));
    json(join(rp, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial glance', description: 'Idle head turn comparison', uuid: glanceRp, version, min_engine_version: [1, 26, 70] },
      modules: [{ type: 'resources', uuid: uuid('glance/resources'), version }]
    });
    writeFileSync(join(rp, 'textures/aw_glance.png'),
      owlTexture());
    const bp = pack(root, 'glance', 'glance', {}, undefined, version, '2.12.0', [], [1, 26, 70]);
    const files = owlFiles(variant);
    for (const folder of ['entity', 'models/entity', 'animations', 'animation_controllers']) mkdirSync(join(rp, folder), { recursive: true });
    const dir = join(root, 'behavior_packs/glance/entities');
    mkdirSync(dir, { recursive: true });
    for (const [name, data] of Object.entries(files.bp)) json(join(dir, name), data);
    for (const [name, data] of Object.entries(files.rp)) json(join(rp, name), data);
    return [bp];
  }, [{ pack_id: glanceRp, version }]);
  const ochreBp = uuid('ochre/bp'), ochreRp = uuid('ochre/rp');
  for (const variant of [...ochreVariants, 'ochreinspect', 'ochrepack']) {
    const inspect = variant === 'ochreinspect';
    const { bp, rp } = ochreFiles(inspect || variant === 'ochrepack' ? 'ochre' : variant);
    scenario(variant, root => {
      const packs = [];
      for (const [type, file, data, key] of [
        ['data', 'ochre.biome.json', bp, ochreBp],
        ['resources', 'ochre.client_biome.json', rp, ochreRp]
      ]) {
        if (!data) continue;
        const dir = join(root, type === 'data' ? 'behavior_packs' : 'resource_packs', 'ochre');
        mkdirSync(join(dir, 'biomes'), { recursive: true });
        json(join(dir, 'manifest.json'), {
          format_version: 2,
          header: { name: 'Wiki ochre meadow ' + type, description: 'Plains in new chunks', uuid: key, version,
            min_engine_version: [1, 26, 70] },
          modules: [{ type, uuid: uuid('ochre/' + type + '/mod'), version }]
        });
        json(join(dir, 'biomes', file), data);
        if (type === 'data') packs.push({ pack_id: key, version });
      }
      if (variant === 'ochrepack') return packs;
      packs.push(pack(root, 'ochreprobe', 'ochre', { variant }, undefined, version, '2.12.0', [], [1, 26, 70]));
      if (inspect) packs.push(pack(root, 'ochrestamp', 'ochre-mark', { write: false }, undefined, version, '2.12.0', [], [1, 26, 70]));
      return packs;
    }, rp ? [{ pack_id: ochreRp, version }] : []);
  }
  scenario('ochreseed', root => [
    pack(root, 'ochrestamp', 'ochre-mark', { write: true }, undefined, version, '2.12.0', [], [1, 26, 70])
  ]);
  const arcgateRp = uuid('arcgate/rp');
  for (const variant of ['arcgate', 'arcpack']) scenario(variant, root => {
    const rp = join(root, 'resource_packs/arcgate');
    mkdirSync(join(rp, 'particles'), { recursive: true });
    mkdirSync(join(rp, 'textures'));
    json(join(rp, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial arcgate', description: 'Particle controls', uuid: arcgateRp, version, min_engine_version: [1, 26, 70] },
      modules: [{ type: 'resources', uuid: uuid('arcgate/resources'), version }]
    });
    writeFileSync(join(rp, 'textures/aw_arcgate.png'),
      readFileSync(new URL('../../addons/json-ui-claims/rp/textures/entity/juc/white.png', import.meta.url)));
    for (const [name, effect] of Object.entries(gateEffects(variant === 'arcpack'))) {
      json(join(rp, 'particles', name + '.particle.json'), effect);
    }
    if (variant === 'arcpack') return [];
    return [pack(root, 'arcgate', 'arcgate', {}, undefined, version, '2.12.0', [], [1, 26, 70])];
  }, [{ pack_id: arcgateRp, version }]);
  const relaydotRp = uuid('relaydot/rp');
  for (const variant of ['relaydot', 'relayguard']) scenario(variant, root => {
    const safe = variant === 'relayguard';
    const rp = join(root, 'resource_packs/relaydot');
    mkdirSync(join(rp, 'particles'), { recursive: true });
    mkdirSync(join(rp, 'textures'));
    json(join(rp, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial relaydot', description: 'Particle controls', uuid: relaydotRp, version, min_engine_version: [1, 26, 70] },
      modules: [{ type: 'resources', uuid: uuid('relaydot/resources'), version }]
    });
    writeFileSync(join(rp, 'textures/aw_relaydot.png'),
      readFileSync(new URL('../../addons/json-ui-claims/rp/textures/entity/juc/white.png', import.meta.url)));
    for (const [name, effect] of Object.entries(relayEffects(safe))) {
      json(join(rp, 'particles', name + '.particle.json'), effect);
    }
    const bp = pack(root, 'relaydot', 'relaydot', {}, undefined, version, '2.12.0', [], [1, 26, 70]);
    const files = relayEntities();
    for (const folder of ['entity', 'models/entity', 'animations']) mkdirSync(join(rp, folder), { recursive: true });
    const dir = join(root, 'behavior_packs/relaydot/entities');
    mkdirSync(dir, { recursive: true });
    for (const [name, data] of Object.entries(files.bp)) json(join(dir, name), data);
    for (const [name, data] of Object.entries(files.rp)) json(join(rp, name), data);
    return [bp];
  }, [{ pack_id: relaydotRp, version }]);
  const vapourRp = uuid('vapour/rp');
  for (const variant of ['vapour', 'vapourbad']) scenario(variant, root => {
    const includeInvalid = variant === 'vapourbad';
    const rp = join(root, 'resource_packs/vapour');
    mkdirSync(join(rp, 'particles'), { recursive: true });
    mkdirSync(join(rp, 'textures'));
    json(join(rp, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial vapour', description: 'Particle controls', uuid: vapourRp, version, min_engine_version: [1, 26, 70] },
      modules: [{ type: 'resources', uuid: uuid('vapour/resources'), version }]
    });
    writeFileSync(join(rp, 'textures/aw_vapour.png'),
      readFileSync(new URL('../../addons/json-ui-claims/rp/textures/entity/juc/white.png', import.meta.url)));
    for (const [name, effect] of Object.entries(trailEffects(includeInvalid))) {
      json(join(rp, 'particles', name + '.particle.json'), effect);
    }
    const bp = pack(root, 'vapour', 'vapour', { includeInvalid }, undefined, version, '2.12.0', [], [1, 26, 70]);
    const files = trailEntities(includeInvalid);
    for (const folder of ['entity', 'models/entity', 'animations']) mkdirSync(join(rp, folder), { recursive: true });
    const dir = join(root, 'behavior_packs/vapour/entities');
    mkdirSync(dir, { recursive: true });
    for (const [name, data] of Object.entries(files.bp)) json(join(dir, name), data);
    for (const [name, data] of Object.entries(files.rp)) json(join(rp, name), data);
    return [bp];
  }, [{ pack_id: vapourRp, version }]);
  const nozzleRp = uuid('nozzle/rp');
  scenario('nozzle', root => {
    const rp = join(root, 'resource_packs/nozzle');
    mkdirSync(join(rp, 'particles'), { recursive: true });
    mkdirSync(join(rp, 'textures'));
    json(join(rp, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial nozzle', description: 'Particle controls', uuid: nozzleRp, version, min_engine_version: [1, 26, 70] },
      modules: [{ type: 'resources', uuid: uuid('nozzle/resources'), version }]
    });
    writeFileSync(join(rp, 'textures/aw_nozzle.png'),
      readFileSync(new URL('../../addons/json-ui-claims/rp/textures/entity/juc/white.png', import.meta.url)));
    for (const [name, effect] of Object.entries(nozzleEffects())) {
      json(join(rp, 'particles', name + '.particle.json'), effect);
    }
    return [pack(root, 'nozzle', 'nozzle', {}, undefined, version, '2.12.0', [], [1, 26, 70])];
  }, [{ pack_id: nozzleRp, version }]);
  scenario('journals', root => {
    const bp = pack(root, 'journals', 'journals', {}, undefined, version, '2.12.0', [], [1, 26, 70]);
    const dir = join(root, 'behavior_packs', 'journals', 'scripts');
    writeFileSync(join(dir, 'snapshots.js'), readFileSync(new URL('snapshots.mjs', import.meta.url)));
    return [bp];
  });
  scenario('boxstore', root => [pack(root, 'boxstore', 'boxstore', {}, undefined, version, '2.12.0', [], [1, 26, 70])]);
  const ab = ['plumes', 'crest'], ba = [...ab].reverse(), both = ['together'];
  for (const [name, server, client] of [
    ['weaveab', ab, ab], ['weaveba', ba, ba], ['weaveclient', both, ab], ['weavereverse', both, ba],
    ['weavealt', ['plumes', 'othername'], ['plumes', 'othername']], ['weaveboth', both, both]
  ]) {
    const id = (kind, key) => uuid('weave/' + kind + '/' + key);
    scenario(name, root => {
      const probe = pack(root, 'weave', 'weave', { name }, undefined, version, '2.12.0', [], [1, 26, 70]);
      for (const [type, list] of [['data', server], ['resources', client]]) {
        for (const key of list) {
          const layers = playerLayers[key], behavior = type === 'data';
          const build = behavior ? serverPlayer : clientPlayer;
          const player = key === 'together' ? mergePlayer(build([]), build(['wing']), build(['crown'])) : build(layers);
          const dir = join(root, behavior ? 'behavior_packs' : 'resource_packs', key);
          mkdirSync(dir, { recursive: true });
          json(join(dir, 'manifest.json'), {
            format_version: 2,
            header: { name: 'Wiki player ' + key, description: 'Disposable test world only',
              uuid: id(type, key), version, min_engine_version: [1, 26, 70] },
            modules: [{ type, uuid: id(type + '/module', key), version }]
          });
          if (behavior) {
            mkdirSync(join(dir, 'entities'));
            json(join(dir, 'entities', key === 'othername' ? 'other.json' : 'player.json'), player);
            continue;
          }
          for (const sub of ['entity', 'models/entity', 'render_controllers', 'animations']) {
            mkdirSync(join(dir, sub), { recursive: true });
          }
          json(join(dir, 'entity', key === 'othername' ? 'other.entity.json' : 'player.entity.json'),
            player);
          for (const layer of layers) {
            const alias = 'aw_' + layer;
            json(join(dir, 'models/entity', layer + '.geo.json'), layerModel(layer));
            json(join(dir, 'render_controllers', layer + '.json'), {
              format_version: '1.10.0', render_controllers: {
                ['controller.render.' + alias]: { geometry: 'Geometry.' + alias,
                  materials: [{ '*': 'Material.default' }], textures: ['Texture.' + alias] }
              }
            });
            if (layer === 'wing') json(join(dir, 'animations/wing.json'), {
              format_version: '1.8.0', animations: {
                'animation.aw_wing': { loop: true, bones: { rightArm: { rotation: [-65, 0, 0] } } }
              }
            });
          }
        }
      }
      return [probe, ...server.map(key => ({ pack_id: id('data', key), version }))];
    }, client.map(key => ({ pack_id: id('resources', key), version })));
  }
  for (const name of ['allyhit', 'allypair']) scenario(name, root => {
    const sim = name === 'allypair';
    const bp = pack(root, name, sim ? 'allypair' : 'allyhit', {}, undefined, version, '2.12.0',
      sim ? [{ module_name: '@minecraft/server-gametest', version: '1.0.0-beta' }] : [], [1, 26, 70]);
    const dir = join(root, 'behavior_packs', name, 'scripts');
    writeFileSync(join(dir, 'ally.js'), readFileSync(new URL('ally.mjs', import.meta.url)));
    if (sim) writeFileSync(join(dir, 'allyhit.js'), readFileSync(new URL('allyhit.js', import.meta.url)));
    return [bp];
  });
  for (const name of ['rolecmd', 'rolepair']) scenario(name, root => {
    const sim = name === 'rolepair';
    const bp = pack(root, name, sim ? 'rolepair' : 'rolecmd', {}, undefined, version, '2.12.0',
      sim ? [{ module_name: '@minecraft/server-gametest', version: '1.0.0-beta' }] : [], [1, 26, 70]);
    const dir = join(root, 'behavior_packs', name, 'scripts');
    for (const file of ['roles.mjs', 'job-command.js']) {
      writeFileSync(join(dir, file.replace('.mjs', '.js')), readFileSync(new URL(file, import.meta.url)));
    }
    if (sim) writeFileSync(join(dir, 'rolecmd.js'), readFileSync(new URL('rolecmd.js', import.meta.url)));
    return [bp];
  });
  const thinRp = uuid('thinfoot/rp');
  scenario('thinfoot', root => {
    const heights = [0, 1, 3, 3.125, 3.2, 3.25, 4, 8, 0.125, 0.25, 0.3125];
    const names = heights.map(h => 'aw:mat_' + String(h).replace('.', '_'));
    const bp = pack(root, 'thinfoot', 'thinfoot', { heights, names }, undefined, version, '2.12.0',
      [{ uuid: thinRp, version }], [1, 26, 70]);
    const base = join(root, 'behavior_packs/thinfoot');
    const rp = join(root, 'resource_packs/thinfoot');
    mkdirSync(join(base, 'blocks'));
    mkdirSync(join(rp, 'models/blocks'), { recursive: true });
    writeFileSync(join(base, 'scripts/new-steps.js'), readFileSync(new URL('new-steps.mjs', import.meta.url)));
    json(join(rp, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki thin floor', description: 'Disposable test world only',
        uuid: thinRp, version, min_engine_version: [1, 26, 70] },
      modules: [{ type: 'resources', uuid: uuid('thinfoot/resources'), version }]
    });
    const textures = ['coal_block', 'gold_block', 'diamond_block', 'redstone_block',
      'emerald_block', 'iron_block', 'lapis_block', 'planks', 'gold_block', 'diamond_block', 'emerald_block'];
    heights.forEach((height, i) => {
      const id = 'geometry.aw_mat_' + i, size = [16, height || 0.25, 16], origin = [-8, 0, -8];
      json(join(base, 'blocks/mat_' + i + '.json'), {
        format_version: '1.26.70', 'minecraft:block': {
          description: { identifier: names[i] },
          components: {
            'minecraft:geometry': { identifier: id },
            'minecraft:material_instances': { '*': { texture: textures[i], render_method: 'opaque' } },
            'minecraft:selection_box': { origin, size },
            'minecraft:collision_box': height ? [{ min: [0, 0, 0], max: [16, height, 16] }] : false,
            'aw:mat_sensor': {}
          }
        }
      });
      json(join(rp, 'models/blocks/mat_' + i + '.geo.json'), {
        format_version: '1.21.0', 'minecraft:geometry': [{
          description: { identifier: id, texture_width: 16, texture_height: 16 },
          bones: [{ name: 'floor', pivot: [0, 0, 0], cubes: [{ origin, size }] }]
        }]
      });
    });
    return [bp];
  }, [{ pack_id: thinRp, version }]);
  const locatorRp = uuid('framequery/rp');
  scenario('framequery', root => {
    const bp = pack(root, 'framequery', 'framequery', {}, undefined, version, '2.12.0',
      [{ uuid: locatorRp, version }], [1, 26, 70]);
    const base = join(root, 'behavior_packs/framequery');
    const rp = join(root, 'resource_packs/framequery');
    for (const p of [join(base, 'entities'), join(rp, 'entity'), join(rp, 'models/entity')]) {
      mkdirSync(p, { recursive: true });
    }
    writeFileSync(join(base, 'scripts/find-marker.js'), readFileSync(new URL('find-marker.mjs', import.meta.url)));
    json(join(rp, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki query markers', description: 'Disposable test world only',
        uuid: locatorRp, version, min_engine_version: [1, 26, 70] },
      modules: [{ type: 'resources', uuid: uuid('framequery/resources'), version }]
    });
    for (const [name, width, height, texture] of [['pin', 0.25, 0.25, 'gold_block'], ['post', 1, 2, 'emerald_block']]) {
      const identifier = 'aw:frame_' + name;
      json(join(base, 'entities', name + '.json'), {
        format_version: '1.21.90', 'minecraft:entity': {
          description: { identifier, is_spawnable: false, is_summonable: true },
          components: {
            'minecraft:physics': { has_gravity: false, has_collision: false },
            'minecraft:collision_box': { width, height },
            'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false },
            'minecraft:type_family': { family: ['aw_frame'] },
            'minecraft:health': { value: 1, max: 1 },
            'minecraft:persistent': {}
          }
        }
      });
      json(join(rp, 'entity', name + '.entity.json'), {
        format_version: '1.10.0', 'minecraft:client_entity': { description: {
          identifier, materials: { default: 'entity_alphatest' }, textures: { default: 'textures/blocks/' + texture },
          geometry: { default: 'geometry.aw.frame_' + name }, render_controllers: ['controller.render.default']
        } }
      });
      json(join(rp, 'models/entity', name + '.geo.json'), {
        format_version: '1.12.0', 'minecraft:geometry': [{
          description: { identifier: 'geometry.aw.frame_' + name, texture_width: 64, texture_height: 64,
            visible_bounds_width: 2, visible_bounds_height: 3, visible_bounds_offset: [0, 1, 0] },
          bones: [{ name: 'marker', pivot: [0, 0, 0], cubes: [
            { origin: [-8 * width, 0, -8 * width], size: [16 * width, 16 * height, 16 * width], uv: [0, 0] }
          ] }]
        }]
      });
    }
    return [bp];
  }, [{ pack_id: locatorRp, version }]);
  for (const [name, order] of Object.entries({
    registry: ['ask', 'offer'], registryrev: ['offer', 'ask'], registryone: ['ask']
  })) {
    scenario(name, root => order.map(role => pack(root, role, 'registry', { role }, undefined, version, '2.12.0')));
  }

  scenario('routes', root => [pack(root, 'routes', 'routes', {}, undefined, version, '2.12.0')]);

  for (const kit of ['aim', 'aimcopy']) scenario(kit, root => {
    const def = pack(root, kit, kit, {}, undefined, version, '2.12.0');
    const dir = join(root, 'behavior_packs', kit, 'entities');
    mkdirSync(dir);
    const queued = (target, command) => ({ queue_command: { target, command } });
    for (const name of ['hunter', 'rival', 'prey']) {
      if (name === 'rival' && kit === 'aimcopy') continue;
      const watcher = name !== 'prey';
      const events = {};
      const components = {
        'minecraft:type_family': { family: [watcher ? 'aw_watcher' : 'aw_prey'] },
        'minecraft:health': { value: 20, max: 20 },
        'minecraft:collision_box': { width: 0.6, height: 1.5 },
        'minecraft:physics': { has_gravity: false },
        'minecraft:persistent': {}
      };
      if (watcher) {
        components['minecraft:follow_range'] = { value: 8 };
        components['minecraft:behavior.nearest_attackable_target'] = {
          priority: 1, must_see: true, must_see_forget_duration: 1, reselect_targets: true, scan_interval: 10,
          entity_types: [{ filters: { test: 'is_family', subject: 'other', value: 'aw_prey' }, max_dist: 8 }]
        };
        components['minecraft:environment_sensor'] = {
          triggers: [true, false].map(value => ({
            filters: { all_of: [
              { test: 'has_target', subject: 'self', operator: value ? '==' : '!=' },
              { test: 'bool_property', domain: 'aw:lock', value: !value }
            ] },
            event: value ? 'aw:on' : 'aw:off'
          }))
        };
        events['aw:on'] = { set_property: { 'aw:lock': true } };
        events['aw:off'] = { set_property: { 'aw:lock': false } };
        for (const action of ['acquired', 'escape']) {
          components['minecraft:on_target_' + action] = { event: 'aw:' + action, target: 'self' };
          if (kit === 'aimcopy') {
            events['aw:' + action] = action === 'escape'
              ? queued('self', ['scoreboard players set @s awlink 0'])
              : { sequence: [
                queued('self', ['scoreboard players set picked awlink 0']),
                queued('target', ['execute if score @s awcode matches 1.. run scoreboard players operation picked awlink = @s awcode']),
                queued('self', ['scoreboard players operation @s awlink = picked awlink'])
              ] };
            continue;
          }
          events['aw:' + action] = {
            sequence: ['target', 'self', 'other'].map(target => {
              const command = [];
              if (action === 'acquired' && target !== 'other') {
                command.push('scoreboard players operation @s awlink = aseq awlink');
                if (target === 'self') command.push('scoreboard players add aseq awlink 1');
              }
              command.push('scriptevent aw:trace ' + name + '.' + action + '.' + target);
              return { queue_command: { target, command } };
            })
          };
        }
      }
      json(join(dir, name + '.json'), {
        format_version: '1.26.0',
        'minecraft:entity': {
          description: {
            identifier: 'aw:' + name, is_summonable: true, is_spawnable: false,
            ...(watcher ? { properties: { 'aw:lock': { type: 'bool', default: false } } } : {})
          },
          components, events
        }
      });
    }
    return [def];
  });

  scenario('vault', root => [pack(root, 'vault', 'vault', {}, undefined, version, '2.12.0')]);

  scenario('vaultpair', root => [pack(root, 'vaultpair', 'vaultpair', {}, undefined, version, '2.12.0',
    [{ module_name: '@minecraft/server-gametest', version: '1.0.0-beta' }])]);

  const benchRP = uuid('bench/rp');
  for (const kit of ['bench', 'benchpair']) scenario(kit, root => {
    const deps = [{ uuid: benchRP, version }];
    if (kit === 'benchpair') deps.push({ module_name: '@minecraft/server-gametest', version: '1.0.0-beta' });
    const bp = pack(root, kit, kit, {}, undefined, version, '2.12.0', deps, [1, 26, 70]);
    const dir = join(root, 'behavior_packs', kit);
    if (kit === 'benchpair') writeFileSync(join(dir, 'scripts/bench.js'), readFileSync(new URL('bench.js', import.meta.url)));
    const rp = join(root, 'resource_packs/bench');
    mkdirSync(join(rp, 'models/blocks'), { recursive: true });
    mkdirSync(join(dir, 'blocks'));
    mkdirSync(join(dir, 'loot_tables/blocks'), { recursive: true });
    json(join(rp, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial bench', description: 'Four ingot workbench', uuid: benchRP, version, min_engine_version: [1, 26, 70] },
      modules: [{ type: 'resources', uuid: uuid('bench/resources'), version }]
    });
    const cube = (origin, size, material_instance) => ({
      origin, size, uv: Object.fromEntries(['up', 'down', 'north', 'south', 'east', 'west'].map(face =>
        [face, { uv: [0, 0], uv_size: [16, 16], material_instance }]))
    });
    const table = [
      cube([-8, 9, -8], [16, 4, 16], 'wood'),
      cube([-8, 13, -8], [16, 1, 16], 'rim')
    ];
    const bones = [{ name: 'table', pivot: [0, 0, 0], cubes: table }];
    const bone_visibility = {};
    for (let i = 0; i < 4; i++) {
      const x = i & 1 ? -4 : 4, z = i & 2 ? 4 : -4;
      table.push(cube([x * 1.25 - 1.5, 0, z * 1.25 - 1.5], [3, 9, 3], 'wood'));
      table.push(cube([x - 3.4, 14, z - 3.4], [6.8, 0.25, 6.8], 'wood'));
      bones.push({ name: 'ingot' + i, pivot: [x, 14, z], cubes: [
        cube([x - 2.75, 14.25, z - 1.75], [5.5, 1.25, 3.5], 'iron'),
        cube([x - 2.25, 15.5, z - 1.25], [4.5, 0.5, 2.5], 'iron')
      ] });
      bone_visibility['ingot' + i] = "math.mod(math.floor(q.block_state('aw:grid') / " + (1 << i) + "), 2) == 1";
    }
    json(join(rp, 'models/blocks/bench.geo.json'), {
      format_version: '1.21.0',
      'minecraft:geometry': [{
        description: { identifier: 'geometry.aw_bench', texture_width: 16, texture_height: 16 }, bones
      }]
    });
    const material = texture => ({ texture, render_method: 'opaque' });
    const box = { origin: [-8, 0, -8], size: [16, 14, 16] };
    json(join(dir, 'loot_tables/blocks/empty.json'), { pools: [] });
    json(join(dir, 'blocks/bench.json'), {
      format_version: '1.26.70',
      'minecraft:block': {
        description: { identifier: 'aw:bench', states: { 'aw:grid': Array.from({ length: 16 }, (_, i) => i) } },
        components: {
          'minecraft:geometry': { identifier: 'geometry.aw_bench', bone_visibility },
          'minecraft:material_instances': { '*': material('planks'), wood: material('planks'),
            rim: material('obsidian'), iron: material('iron_block') },
          'minecraft:selection_box': box,
          'minecraft:collision_box': [{ min: [0, 0, 0], max: [16, 14, 16] }],
          'minecraft:destructible_by_mining': { base_time_to_destroy: 0.2 },
          'minecraft:destructible_by_explosion': false,
          'minecraft:movable': { movement_type: 'immovable' },
          'minecraft:loot': 'loot_tables/blocks/empty.json',
          'minecraft:block_entity': { dynamic_properties: true }
        }
      }
    });
    return [bp];
  }, [{ pack_id: benchRP, version }]);

  for (const [kit, requests] of [
    ['levelscancel', levels],
    ['levels', levels],
    ['levelsback', [...levels].reverse()],
    ['solo1', ['1.0.0']],
    ['solo2', ['2.0.0']],
    ['faces', ['1.15.0', '1.19.0', '2.0.0', '2.12.0']],
    ['facesdual', ['1.15.0', '1.19.0', '2.0.0', '2.12.0']]
  ]) scenario(kit, root => requests.map(api => {
    const name = 'api-' + api.replaceAll('.', '-');
    const config = kit === 'facesdual' ? { api, dual: true } : { api, cancel: kit === 'levelscancel' };
    const def = pack(root, name, 'levels', config, undefined, version, api, [], [1, 26, 70]);
    if (api === '2.12.0' || requests.length === 1) {
      const dir = join(root, 'behavior_packs', name, 'blocks');
      mkdirSync(dir);
      json(join(dir, 'tile.json'), {
        format_version: '1.26.70',
        'minecraft:block': {
          description: { identifier: 'aw:tile' },
          components: {
            'minecraft:geometry': { identifier: 'minecraft:geometry.full_block' },
            'minecraft:material_instances': { '*': { texture: 'gold_block', render_method: 'opaque' } },
            'minecraft:block_entity': { dynamic_properties: true }
          }
        }
      });
    }
    return def;
  }));

  for (const revision of [1, 2, 3, 4]) scenario('palette' + revision, root => {
    const def = pack(root, 'palette', 'palette', { revision }, undefined, [1, 0, revision - 1], '2.12.0', [], [1, 26, 70]);
    const dir = join(root, 'behavior_packs/palette');
    writeFileSync(join(dir, 'scripts/codec.js'), readFileSync(new URL('palette.mjs', import.meta.url)));
    const fields = schemaFor(revision).find(([type]) => type === 'aw:dial')[1];
    mkdirSync(join(dir, 'blocks'));
    json(join(dir, 'blocks/dial.json'), {
      format_version: '1.26.70',
      'minecraft:block': {
        description: { identifier: 'aw:dial', states: Object.fromEntries(fields) },
        components: {
          'minecraft:geometry': { identifier: 'minecraft:geometry.full_block' },
          'minecraft:material_instances': { '*': { texture: 'gold_block', render_method: 'opaque' } }
        },
        permutations: ['n', 'e', 's', 'w'].map((side, i) => ({
          condition: "q.block_state('aw:side') == '" + side + "'",
          components: { 'minecraft:material_instances': { '*': {
            texture: ['gold_block', 'iron_block', 'emerald_block', 'diamond_block'][i], render_method: 'opaque'
          } } }
        }))
      }
    });
    return [def];
  });

  scenario('jobs', root => {
    const bp = pack(root, 'jobs', 'jobs', {}, undefined, version, '2.12.0', [], [1, 26, 70]);
    writeFileSync(join(root, 'behavior_packs/jobs/scripts/queue.js'), readFileSync(new URL('queue.mjs', import.meta.url)));
    return [bp];
  });

  scenario('ledger', root => [pack(root, 'ledger', 'ledger', {}, undefined, version, '2.12.0', [], [1, 26, 70])]);

  scenario('ledgerpair', root => [pack(root, 'ledgerpair', 'ledgerpair', {}, undefined, version, '2.12.0',
    [{ module_name: '@minecraft/server-gametest', version: '1.0.0-beta' }], [1, 26, 70])]);

  scenario('aliases', root => [pack(root, 'aliases', 'aliases', {}, undefined, version, '2.12.0', [], [1, 26, 70])]);

  // Keep the measured pack IDs while using a separate file from the guard-A/B trials.
  scenario('blockguard', root => [pack(root, 'guard', 'blockguard', {}, undefined, version, '2.12.0', [], [1, 26, 70], 'guard')]);

  for (const mode of ['armorslots', 'armorgauge', 'armorname']) {
    const rp = uuid(mode + '/rp');
    scenario(mode, root => {
      const def = pack(root, 'armorgauge', 'armorgauge', { mode }, undefined, version, '2.12.0',
        [{ uuid: rp, version }], [1, 26, 70], mode);
      const items = join(root, 'behavior_packs/armorgauge/items');
      const dir = join(root, 'resource_packs/armorgauge');
      mkdirSync(items);
      for (const part of ['attachables', 'models/entity', 'render_controllers', 'textures/aw']) {
        mkdirSync(join(dir, part), { recursive: true });
      }
      json(join(dir, 'manifest.json'), {
        format_version: 2,
        header: { name: 'Wiki trial ' + mode, description: 'Armor durability meter', uuid: rp, version, min_engine_version: [1, 26, 70] },
        modules: [{ type: 'resources', uuid: uuid(mode + '/resources'), version }]
      });
      for (const [row, slot] of ['head', 'chest', 'legs', 'feet'].entries()) {
        const id = 'aw:gauge_' + slot, name = 'geometry.aw.gauge_' + slot;
        const controller = 'controller.render.aw.gauge_' + slot;
        const color = ['red', 'yellow', 'green', 'cyan'][row];
        const source = '../../addons/re12-probes/fixtures/worn-attachable-controls/rp/textures/wa/' + color + '.png';
        writeFileSync(join(dir, 'textures/aw/' + color + '.png'), readFileSync(new URL(source, import.meta.url)), { flag: 'wx' });
        json(join(items, slot + '.json'), {
          format_version: '1.21.60',
          'minecraft:item': {
            description: { identifier: id, menu_category: { category: 'items' } },
            components: {
              'minecraft:icon': 'stick', 'minecraft:max_stack_size': 1,
              'minecraft:wearable': { slot: 'slot.armor.' + slot },
              'minecraft:durability': { max_durability: [101, 127, 173, 239][row] }
            }
          }
        });
        const bones = [], visibility = [];
        function dot(key, x, y, height = 1.6) {
          const face = { uv: [0, 0], uv_size: [16, 16] };
          const uv = Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map(side => [side, face]));
          bones.push({ name: key, binding: "'body'", pivot: [0, 0, 0],
            cubes: [{ origin: [x - 0.8, y - 0.8, 0], size: [1.6, height, 0.5], uv }] });
        }
        const bottom = 56 - 7 * row;
        dot('start', -12.5, bottom, 4.1);
        dot('end', 12.5, bottom);
        dot('end_top', 12.5, bottom + 2.5);
        const damage = 'query.armor_damage_slot(' + row + ')';
        const max = [101, 127, 173, 239][row];
        const expressions = mode === 'armorgauge' ? ['query.remaining_durability', 'query.max_durability']
          : [mode === 'armorname' && !row ? 'query.item_remaining_durability' : '(' + max + ' - ' + damage + ')', damage];
        for (const [r, query] of expressions.entries()) {
          for (let bit = 0; bit < 9; bit++) {
            const key = 'bit_' + r + '_' + bit;
            dot(key, -10 + 2.5 * bit, bottom + 2.5 * r);
            visibility.push({ [key]: 'math.mod(math.floor(' + query + ' / ' + (2 ** bit) + '), 2) == 1' });
          }
        }
        json(join(dir, 'models/entity/' + slot + '.geo.json'), {
          format_version: '1.16.0',
          'minecraft:geometry': [{ description: {
            identifier: name, texture_width: 16, texture_height: 16,
            visible_bounds_width: 8, visible_bounds_height: 8, visible_bounds_offset: [0, 2, 0]
          }, bones }]
        });
        json(join(dir, 'attachables/' + slot + '.json'), {
          format_version: '1.10.0',
          'minecraft:attachable': { description: {
            identifier: id, materials: { default: 'entity_alphatest' }, textures: { default: 'textures/aw/' + color },
            geometry: { default: name }, render_controllers: [controller]
          } }
        });
        if (mode === 'armorslots') {
          const piece = ['helmet', 'chestplate', 'leggings', 'boots'][row];
          const item = 'minecraft:iron_' + piece, iron = controller + '_iron';
          json(join(dir, 'attachables/iron_' + piece + '.player.json'), {
            format_version: '1.10.0',
            'minecraft:attachable': { description: {
              identifier: item + '.player', item: { [item]: "query.owner_identifier == 'minecraft:player'" },
              materials: { default: 'entity_alphatest' }, textures: { default: 'textures/aw/' + color },
              geometry: { default: name }, render_controllers: [iron]
            } }
          });
          const upper = [165, 240, 225, 195][row];
          const ironBits = visibility.map(entry => {
            const [key, expression] = Object.entries(entry)[0];
            return { [key]: expression.replace('(' + max + ' - ', '(' + upper + ' - ') };
          });
          json(join(dir, 'render_controllers/iron_' + slot + '.json'), {
            format_version: '1.8.0', render_controllers: { [iron]: {
              geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }],
              textures: ['Texture.default'], part_visibility: ironBits
            } }
          });
        }
        json(join(dir, 'render_controllers/' + slot + '.json'), {
          format_version: '1.8.0',
          render_controllers: { [controller]: {
            geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }],
            textures: ['Texture.default'], part_visibility: visibility
          } }
        });
      }
      return [def];
    }, [{ pack_id: rp, version }]);
  }

  scenario('swing', root => [
    pack(root, 'swing', 'swing', {}, undefined, version, '2.12.0', [], [1, 26, 70])
  ]);

  scenario('ricofmt', root => {
    const formats = ['1.20.0', '1.21.0', '1.21.60', '1.21.100', '1.21.130', '1.26.0',
      '1.26.10', '1.26.20', '1.26.30', '1.26.40', '1.26.41', '1.26.49', '1.26.50', '1.26.51', '1.26.60', '1.26.70'];
    const variants = ['scalar', 'pair', 'range', 'array'];
    const def = pack(root, 'ricofmt', 'ricofmt', { formats, variants }, undefined, version, '2.12.0', [], [1, 26, 70]);
    const dir = join(root, 'behavior_packs/ricofmt/entities');
    mkdirSync(dir);
    json(join(dir, 'marker.json'), {
      format_version: '1.26.70',
      'minecraft:entity': {
        description: { identifier: 'aw:fmt_target', is_spawnable: false, is_summonable: true },
        components: {
          'minecraft:physics': { has_gravity: false }, 'minecraft:health': { value: 100, max: 100 },
          'minecraft:collision_box': { width: 1, height: 1.75 }
        }
      }
    });
    for (const fmt of formats) for (const type of variants) {
      const key = type + '_' + fmt.replaceAll('.', '_');
      const damage = { scalar: 6, pair: { min: 6, max: 6 }, range: { range_min: 6, range_max: 6 }, array: [6, 6] }[type];
      json(join(dir, key + '.json'), {
        format_version: fmt,
        'minecraft:entity': {
          description: { identifier: 'aw:' + key, is_spawnable: false, is_summonable: true },
          components: {
            'minecraft:physics': { has_gravity: false },
            'minecraft:projectile': {
              on_hit: { impact_damage: { damage, knockback: true, destroy_on_hit: true }, stick_in_ground: {} },
              power: 1, gravity: 0, inertia: 1
            }
          }
        }
      });
    }
    return [def];
  });

  const ricochet = uuid('ricochet/rp');
  scenario('ricochet', root => {
    const def = pack(root, 'ricochet', 'ricochet', {}, undefined, version, '2.12.0',
      [{ uuid: ricochet, version }], [1, 26, 70]);
    const bp = join(root, 'behavior_packs/ricochet/entities'), rp = join(root, 'resource_packs/ricochet');
    mkdirSync(bp);
    writeFileSync(join(bp, '../scripts/rebound.js'), readFileSync(new URL('rebound.js', import.meta.url)));
    for (const part of ['entity', 'models/entity', 'render_controllers', 'textures/aw']) {
      mkdirSync(join(rp, part), { recursive: true });
    }
    json(join(rp, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki ricochet', description: 'Moving shots and a marker', uuid: ricochet, version, min_engine_version: [1, 26, 70] },
      modules: [{ type: 'resources', uuid: uuid('ricochet/resources'), version }]
    });
    for (const color of ['red', 'cyan']) {
      const source = '../../addons/re12-probes/fixtures/worn-attachable-controls/rp/textures/wa/' + color + '.png';
      writeFileSync(join(rp, 'textures/aw/' + color + '.png'), readFileSync(new URL(source, import.meta.url)), { flag: 'wx' });
    }
    const shapes = [];
    for (const name of ['dart', 'bounce', 'stick', 'vanish', 'arrow', 'snow', 'legacy', 'target']) {
      const target = name === 'target', id = 'aw:ric_' + name;
      const components = {
        'minecraft:collision_box': target ? { width: 0.7, height: 1.4 } : { width: 0.125, height: 0.125 },
        'minecraft:physics': { has_gravity: false },
        'minecraft:health': { value: 100, max: 100 },
        'minecraft:persistent': {}
      };
      if (target) components['minecraft:type_family'] = { family: ['monster', 'aw_marker'] };
      else {
        const effect = { impact_damage: { damage: { min: 3, max: 3 }, knockback: false, destroy_on_hit: false } };
        if (name === 'stick') effect.stick_in_ground = {};
        if (name === 'vanish') effect.remove_on_hit = {};
        components['minecraft:projectile'] = {
          power: 1, gravity: 0, inertia: 1, on_hit: effect,
          ...(['arrow', 'snow', 'legacy'].includes(name) ? { isolated_physics: false } : {}),
          should_bounce: name === 'bounce' ? 'if_no_damage_dealt' : 'no'
        };
      }
      json(join(bp, name + '.json'), {
        format_version: '1.26.70',
        'minecraft:entity': {
          description: { identifier: id, is_spawnable: false, is_summonable: true,
            ...(['arrow', 'snow'].includes(name) ? { runtime_identifier: name === 'arrow' ? 'minecraft:arrow' : 'minecraft:snowball' } : {})
          }, components
        }
      });
      const geometry = 'geometry.aw.ric_' + name;
      const size = target ? [11.2, 22.4, 11.2] : [3, 3, 3];
      const face = { uv: [0, 0], uv_size: [16, 16] };
      shapes.push({
        description: { identifier: geometry, texture_width: 16, texture_height: 16,
          visible_bounds_width: 3, visible_bounds_height: 3, visible_bounds_offset: [0, 0, 0] },
        bones: [{ name: 'root', pivot: [0, 0, 0], cubes: [{
          origin: [-size[0] / 2, target ? 0 : -1.5, -size[2] / 2], size,
          uv: Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map(side => [side, face]))
        }] }]
      });
      json(join(rp, 'entity/' + name + '.entity.json'), {
        format_version: '1.10.0', 'minecraft:client_entity': { description: {
          identifier: id, materials: { default: 'entity_alphatest' }, geometry: { default: geometry },
          textures: { default: 'textures/aw/' + (target ? 'red' : 'cyan') },
          render_controllers: ['controller.render.aw_ricochet']
        } }
      });
    }
    json(join(rp, 'models/entity/shots.geo.json'), { format_version: '1.16.0', 'minecraft:geometry': shapes });
    json(join(rp, 'render_controllers/shots.json'), {
      format_version: '1.8.0', render_controllers: { 'controller.render.aw_ricochet': {
        geometry: 'Geometry.default', textures: ['Texture.default'], materials: [{ '*': 'Material.default' }]
      } }
    });
    return [def];
  }, [{ pack_id: ricochet, version }]);

  for (const mode of ['tint', 'tintbad', 'tintplain']) {
    const rp = uuid(mode + '/rp');
    scenario(mode, root => {
      const plain = mode === 'tintplain';
      const bp = join(root, 'behavior_packs/tint'), dir = join(root, 'resource_packs/tint');
      const def = plain ? { pack_id: uuid(mode + '/bp'), version } : pack(root, 'tint', 'tint', { mode },
        undefined, version, '2.12.0', [{ uuid: rp, version }], [1, 26, 70], mode);
      if (plain) {
        mkdirSync(bp, { recursive: true });
        json(join(bp, 'manifest.json'), {
          format_version: 2,
          header: { name: 'Wiki trial tintplain', description: 'Score display without scripts',
            uuid: def.pack_id, version, min_engine_version: [1, 26, 70] },
          modules: [{ type: 'data', uuid: uuid(mode + '/data'), version }], dependencies: [{ uuid: rp, version }]
        });
      }
      for (const part of ['entities', 'items']) mkdirSync(join(bp, part));
      for (const part of ['attachables', 'models/entity', 'render_controllers', 'textures/aw']) {
        mkdirSync(join(dir, part), { recursive: true });
      }
      const base = new URL('../../addons/rider-link-kit/bp/entities/player.json', import.meta.url);
      const player = JSON.parse(readFileSync(base, 'utf8'));
      const prop = (sync = true, range = [0, 2]) => ({ type: 'int', range, default: 0, client_sync: sync });
      player['minecraft:entity'].description.properties = plain ? { 'aw:event': prop() } : {
        'aw:dye': prop(), 'aw:event': prop(), 'aw:raw': prop(true, [-100, 100]),
        'aw:preview': prop(), 'aw:hidden': prop(false), 'aw:mod': prop(false)
      };
      const entity = player['minecraft:entity'];
      entity.description.animations = {};
      entity.description.scripts = { animate: plain ? ['event'] : ['event', 'mod'] };
      const controllers = {};
      for (const [name, formula] of [
        ['event', "math.clamp(query.scoreboard('aw_dye'), 0, 2)"],
        ['mod', "math.mod(math.max(0, query.scoreboard('aw_dye')), 3)"]
      ]) {
        if (plain && name === 'mod') continue;
        const id = 'controller.animation.aw.tint_' + name;
        entity.description.animations[name] = id;
        const states = {};
        controllers[id] = { initial_state: 'c0', states };
        for (let i = 0; i < 3; i++) {
          const key = 'aw:' + name + '_' + i;
          entity.events[key] = { set_property: { ['aw:' + name]: i } };
          states['c' + i] = {
            on_entry: ['@s ' + key],
            transitions: [0, 1, 2].filter(j => i !== j).map(j => ({ ['c' + j]: formula + ' == ' + j }))
          };
        }
      }
      mkdirSync(join(bp, 'animation_controllers'));
      json(join(bp, 'animation_controllers/tint.json'), { format_version: '1.20.70', animation_controllers: controllers });
      if (mode === 'tintbad') entity.events['aw:refresh'] = {
        set_property: {
          'aw:event': "math.clamp(query.scoreboard('aw_dye'), 0, 2)",
          'aw:mod': "math.mod(math.max(0, query.scoreboard('aw_dye')), 3)"
        }
      };
      json(join(bp, 'entities/player.json'), player);
      json(join(dir, 'manifest.json'), {
        format_version: 2,
        header: { name: 'Wiki trial ' + mode, description: 'Wearable score display', uuid: rp, version, min_engine_version: [1, 26, 70] },
        modules: [{ type: 'resources', uuid: uuid(mode + '/resources'), version }]
      });
      const colors = ['red', 'green', 'blue'];
      for (const color of colors) {
        const source = '../../addons/re12-probes/fixtures/worn-attachable-controls/rp/textures/wa/' + color + '.png';
        writeFileSync(join(dir, 'textures/aw/' + color + '.png'), readFileSync(new URL(source, import.meta.url)), { flag: 'wx' });
      }
      const queries = ["q.property('aw:dye')", "q.property('aw:event')", "q.property('aw:raw')", "q.property('aw:preview')"];
      if (mode === 'tintbad') {
        queries[2] = "q.scoreboard('aw_dye')";
        queries[3] = "q.property('aw:hidden')";
      }
      for (const [i, slot] of ['head', 'chest', 'legs', 'feet'].entries()) {
        if (plain && slot !== 'chest') continue;
        const id = 'aw:tint_' + slot, geometry = 'geometry.aw.tint_' + slot;
        const controller = 'controller.render.aw.tint_' + slot;
        json(join(bp, 'items/' + slot + '.json'), {
          format_version: '1.21.60', 'minecraft:item': {
            description: { identifier: id, menu_category: { category: 'items' } },
            components: {
              'minecraft:icon': 'stick', 'minecraft:max_stack_size': 1, 'minecraft:wearable': { slot: 'slot.armor.' + slot }
            }
          }
        });
        const face = { uv: [0, 0], uv_size: [16, 16] };
        const uv = Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map(side => [side, face]));
        json(join(dir, 'models/entity/' + slot + '.geo.json'), {
          format_version: '1.16.0', 'minecraft:geometry': [{ description: {
            identifier: geometry, texture_width: 16, texture_height: 16,
            visible_bounds_width: 8, visible_bounds_height: 8, visible_bounds_offset: [0, 2, 0]
          }, bones: [{ name: 'swatch', binding: "'body'", pivot: [0, 0, 0],
            cubes: [{ origin: [plain ? -3 : -15 + 8 * i, 42, 0], size: [6, 7, 0.5], uv }] }] }]
        });
        json(join(dir, 'attachables/' + slot + '.json'), {
          format_version: '1.10.0', 'minecraft:attachable': { description: {
            identifier: id, materials: { default: 'entity_alphatest' },
            textures: Object.fromEntries(colors.map(c => [c, 'textures/aw/' + c])),
            geometry: { default: geometry }, render_controllers: [controller]
          } }
        });
        json(join(dir, 'render_controllers/' + slot + '.json'), {
          format_version: '1.8.0', render_controllers: { [controller]: {
            arrays: { textures: { 'Array.dyes': colors.map(c => 'Texture.' + c) } },
            geometry: 'Geometry.default', materials: [{ '*': 'Material.default' }],
            textures: ['Array.dyes[' + queries[i] + ']']
          } }
        });
      }
      return [def];
    }, [{ pack_id: rp, version }]);
  }

  for (const name of ['rideyaw', 'ridefmt', 'ridenames']) {
    const rideRp = uuid(name + '/rp');
    scenario(name, root => {
      const seats = [
        [null, null], [null, 45], [0, 45], [1, 45], [30, 45],
        [60, 45], [90, 45], [120, 45], [179, 45], [180, 45],
        [180.5, 45], [181, 45], [182, 45], [0, null], [90, 'q.has_rider ? -90 : 90']
      ];
      const formats = ['1.21.90', '1.26.59', '1.26.60', '1.26.69', '1.26.70'];
      const revisions = ['1.21.90', '1.21.100', '1.21.110', '1.21.119', '1.21.120', '1.21.129',
        '1.21.130', '1.21.131', '1.26.0', '1.26.59', '1.26.60', '1.26.70'];
      const def = pack(root, 'rideyaw', 'rideyaw', { seats, revisions }, undefined, version, '2.12.0',
        [{ uuid: rideRp, version }], [1, 26, 70], name);
      const bp = join(root, 'behavior_packs/rideyaw/entities'), rp = join(root, 'resource_packs/rideyaw');
      mkdirSync(bp);
      for (const part of ['entity', 'models/entity', 'render_controllers', 'textures/aw']) {
        mkdirSync(join(rp, part), { recursive: true });
      }
      json(join(rp, 'manifest.json'), {
        format_version: 2,
        header: { name: 'Wiki ' + name, description: 'Seat and passenger axes', uuid: rideRp, version, min_engine_version: [1, 26, 70] },
        modules: [{ type: 'resources', uuid: uuid(name + '/resources'), version }]
      });
      for (const color of ['red', 'green']) {
        const source = '../../addons/re12-probes/fixtures/worn-attachable-controls/rp/textures/wa/' + color + '.png';
        writeFileSync(join(rp, 'textures/aw/' + color + '.png'), readFileSync(new URL(source, import.meta.url)), { flag: 'wx' });
      }
      const face = { uv: [0, 0], uv_size: [16, 16] };
      const uv = Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map(side => [side, face]));
      for (const name of ['seat', 'guest']) {
        const cubes = name === 'seat' ? [
          { origin: [-3, 8, -3], size: [6, 2, 6], uv },
          { origin: [-2, 8, -34], size: [4, 2, 4], uv }
        ] : [{ origin: [-2, 0, -21.2], size: [4, 2, 4], uv }];
        json(join(rp, 'models/entity/' + name + '.geo.json'), {
          format_version: '1.16.0',
          'minecraft:geometry': [{
            description: { identifier: 'geometry.aw.yaw_' + name, texture_width: 16, texture_height: 16,
              visible_bounds_width: 7, visible_bounds_height: 6, visible_bounds_offset: [0, 1, 0] },
            bones: [{ name: 'root', pivot: [0, 0, 0], cubes }]
          }]
        });
      }
      json(join(rp, 'render_controllers/yaw.json'), {
        format_version: '1.8.0', render_controllers: { 'controller.render.aw_yaw': {
          geometry: 'Geometry.default', textures: ['Texture.default'], materials: [{ '*': 'Material.default' }]
        } }
      });
      mkdirSync(join(rp, 'animations'));
      json(join(rp, 'animations/yaw.animation.json'), {
        format_version: '1.8.0', animations: {
          'animation.aw.match_body': { loop: true, bones: { root: {
            rotation: [0, 'q.body_y_rotation - q.ride_body_y_rotation', 0]
          } } },
          'animation.aw.follow_yaw': { loop: true, bones: { root: {
            rotation: [0, 'q.ride_body_y_rotation - q.body_y_rotation', 0]
          } } }
        }
      });
      const passengers = ['guest', 'locked', 'visual', 'head', 'match'];
      for (const [i, [lock, turn]] of [...seats, ...passengers.map(() => [null, null])].entries()) {
        const guest = i >= seats.length, name = guest ? 'guest' : 'seat';
        const key = guest ? passengers[i - seats.length] : 'seat_' + i;
        const id = 'aw:yaw_' + key;
        const components = {
          'minecraft:type_family': { family: [guest ? 'aw_guest' : 'aw_seat'] },
          'minecraft:collision_box': { width: 0.45, height: 0.5 },
          'minecraft:health': { value: 20, max: 20 },
          'minecraft:physics': { has_gravity: false },
          'minecraft:persistent': {}
        };
        if (key === 'locked') components['minecraft:rotation_locked_to_vehicle'] = {};
        if (key === 'head') components['minecraft:body_rotation_always_follows_head'] = {};
        if (!guest) components['minecraft:rideable'] = {
          seat_count: 1, family_types: ['aw_guest', 'player'],
          seats: [{ position: [0, 0.5, 0],
            ...(lock === null ? {} : { lock_rider_rotation: lock }),
            ...(turn === null ? {} : { rotate_rider_by: turn }) }]
        };
        json(join(bp, key + '.json'), {
          format_version: '1.26.70', 'minecraft:entity': {
            description: { identifier: id, is_summonable: true, is_spawnable: false }, components
          }
        });
        json(join(rp, 'entity/' + key + '.entity.json'), {
          format_version: '1.10.0', 'minecraft:client_entity': { description: {
            ...((key === 'visual' || key === 'match') ? {
              animations: { follow: key === 'match' ? 'animation.aw.match_body' : 'animation.aw.follow_yaw' },
              scripts: { animate: [{ follow: 'q.is_riding' }] }
            } : {}),
            identifier: id, materials: { default: 'entity_alphatest' }, geometry: { default: 'geometry.aw.yaw_' + name },
            textures: { default: 'textures/aw/' + (guest ? 'green' : 'red') },
            render_controllers: ['controller.render.aw_yaw']
          } }
        });
      }
      if (name === 'ridenames') for (const [i, format] of revisions.entries()) {
        for (const group of ['body_rotation_locked_to_vehicle', 'rotation_locked_to_vehicle', 'baseline']) {
          const key = group + '_' + i, id = 'aw:yaw_' + key;
          const source = JSON.parse(readFileSync(join(bp, 'guest.json'), 'utf8'));
          source.format_version = format;
          source['minecraft:entity'].description.identifier = id;
          if (group !== 'baseline') source['minecraft:entity'].components['minecraft:' + group] = {};
          json(join(bp, key + '.json'), source);
          const client = JSON.parse(readFileSync(join(rp, 'entity/guest.entity.json'), 'utf8'));
          client['minecraft:client_entity'].description.identifier = id;
          json(join(rp, 'entity/' + key + '.entity.json'), client);
        }
      }
      if (name === 'ridefmt') for (const group of ['fmt', 'old', 'edge']) {
        for (let i = 0; i < seats.length; i++) {
          const key = group + '_' + i, id = 'aw:yaw_' + key;
          const template = 'seat_' + (group === 'old' ? i : group === 'edge' ? [2, 7, 14][Math.floor(i / 5)] : 2);
          const source = JSON.parse(readFileSync(join(bp, template + '.json'), 'utf8'));
          source.format_version = group === 'old' ? '1.26.59' : formats[i % 5];
          source['minecraft:entity'].description.identifier = id;
          const c = source['minecraft:entity'].components;
          if (group === 'fmt' && i >= 5 && i < 10) c['minecraft:rideable'].seats = c['minecraft:rideable'].seats[0];
          if (group === 'fmt' && i >= 10) {
            c['minecraft:input_ground_controlled'] = {};
            c['minecraft:movement'] = { value: 0.3 };
            c['minecraft:movement.basic'] = {};
          }
          json(join(bp, key + '.json'), source);
          const client = JSON.parse(readFileSync(join(rp, 'entity/' + template + '.entity.json'), 'utf8'));
          client['minecraft:client_entity'].description.identifier = id;
          json(join(rp, 'entity/' + key + '.entity.json'), client);
        }
      }
      return [def];
    }, [{ pack_id: rideRp, version }]);
  }

  for (const name of ['pushschema', 'pushlab', 'pushforce', 'pushrange']) scenario(name, root => {
    const split = ['none', 'entity', 'block', 'both'];
    const legacy = ['none', 'empty', 'yes', 'doNot', 'entityOld', 'blockOld'];
    const versions = ['1.21.90', '1.26.0', '1.26.9', '1.26.10', '1.26.11', '1.26.20',
      '1.26.30', '1.26.40', '1.26.59', '1.26.60', '1.26.70'];
    const force = ['1.21.90', '1.26.9', '1.26.10', '1.26.19', '1.26.20', '1.26.29', '1.26.30',
      '1.26.39', '1.26.40', '1.26.49', '1.26.50', '1.26.59', '1.26.60', '1.26.69', '1.26.70'];
    const cases = ['entity', 'loose', 'touch', 'ignore', 'none'];
    const range = ['1.26.39', '1.26.40', '1.26.70'].flatMap(v =>
      (v === '1.26.39' ? ['entity'] : cases).map(key => [v, key]));
    // Keep two additional 1.26.70 controls in the last two lanes for pushforce.
    const matrix = name === 'pushschema' ? versions.flatMap(v => [...legacy, ...split.slice(1)].map(k => [v, k]))
      : name === 'pushrange' ? range
      : name === 'pushforce' ? [...force, '1.26.70', '1.26.70'].map(v => [v, 'entity'])
        : [
          ...legacy.map(k => ['1.26.9', k]),
          ...split.map(k => ['1.26.70', k]),
          ['1.26.70', 'ignore'], ['1.26.70', 'noclip'], ['1.26.70', 'float'],
          ['1.26.9', 'both'], ['1.26.10', 'entity'], ['1.26.10', 'block'], ['1.26.10', 'both']
        ];
    const def = pack(root, name, 'pushlab', { name, matrix }, undefined, version, '2.12.0', [], [1, 26, 70]);
    const bp = join(root, 'behavior_packs', name, 'entities');
    mkdirSync(bp);
    for (const [i, [fmt, key]] of [...matrix, ['1.26.70', 'both']].entries()) {
      const id = i === matrix.length ? 'pusher' : 'case_' + i;
      const c = {
        'minecraft:type_family': { family: ['aw_push_test'] },
        'minecraft:collision_box': { width: 0.6, height: 0.9 },
        'minecraft:health': { value: 80, max: 80 },
        'minecraft:physics': { has_gravity: !['float', 'noclip'].includes(key), has_collision: key !== 'noclip' },
        'minecraft:persistent': {}
      };
      if (key === 'empty') c['minecraft:pushable'] = {};
      if (['yes', 'doNot', 'entityOld', 'blockOld'].includes(key)) c['minecraft:pushable'] = {
        is_pushable: ['yes', 'entityOld'].includes(key), is_pushable_by_piston: ['yes', 'blockOld'].includes(key)
      };
      if (['both', 'entity', 'noclip', 'float'].includes(key)) c['minecraft:pushable_by_entity'] = {};
      if (['both', 'block', 'noclip', 'float'].includes(key)) c['minecraft:pushable_by_block'] = {};
      if (key === 'loose' || key === 'touch') c['minecraft:pushable_by_entity'] = {
        presets: [{ require_collision_overlap: key === 'touch' }]
      };
      if (key === 'ignore') c['minecraft:pushable_by_entity'] = { presets: [{ push_mode: 'none' }] };
      json(join(bp, id + '.json'), {
        format_version: fmt, 'minecraft:entity': {
          description: { identifier: 'aw:push_' + id, is_summonable: true, is_spawnable: false }, components: c
        }
      });
    }
    return [def];
  });

  scenario('citysize', root => [pack(root, 'citysize', 'citysize', {}, undefined, version, '2.12.0', [], [1, 26, 70])]);

  for (const name of ['citysource', 'citytarget']) scenario(name, root => {
    const def = pack(root, name, 'cityrun', { name }, undefined, version, '2.12.0', [], [1, 26, 70]);
    const dir = join(root, 'behavior_packs', name, 'scripts');
    for (const file of ['city-plan', 'city-tiles']) writeFileSync(join(dir, file + '.js'),
      readFileSync(new URL(file + (file === 'city-plan' ? '.mjs' : '.js'), import.meta.url)));
    return [def];
  });

  scenario('statepool', root => {
    const kind = 'aw:petal';
    const state = 'aw:extra_count';
    const values = [0, 1, 2, 3];
    const exact = (n, name = kind) => ({ name, states: { [state]: n } });
    const mix = (weights, name = kind) => weights.map((weight, i) => ({ block: exact(i, name), weight }));
    const equal = [1, 1, 1, 1];
    const cases = [
      ['plain', [{ block: kind, weight: 1 }], true],
      ['fixed', exact(2), true],
      ['equal', mix(equal), true],
      ['heavy', mix([1, 1, 1, 9]), true],
      ['norot', mix(equal), false],
      ['one', mix([0, 0, 0, 1]), false],
      ['current', mix(equal), true, '1.26.70'],
      ['facing', mix(equal, 'aw:compass'), true],
      ['straight', mix(equal, 'aw:compass'), false],
      ['quarter', mix([0.25, 0.25, 0.25, 0.25]), false],
      ['half', mix([0.5, 0.5, 1, 2]), false],
      ['fraction', mix([1.5, 1.5, 1, 2]), false],
      ['scaled', mix([1, 1, 2, 4]), false],
      ['double', mix([3, 3, 2, 4]), false],
      ['reverse', mix([2, 1, 0.5, 0.5]), false],
      ['zero', mix([0, 0, 0, 0]), false]
    ];
    const ids = cases.map(([id]) => id);
    const def = pack(root, 'statepool', 'statepool', { ids }, undefined, version, '2.12.0', [], [1, 26, 70]);
    const dir = join(root, 'behavior_packs/statepool');
    for (const path of ['blocks', 'features', 'feature_rules']) mkdirSync(join(dir, path));
    for (const type of ['petal', 'compass']) {
      const description = { identifier: 'aw:' + type, states: { [state]: values } };
      if (type === 'compass') description.traits = {
        'minecraft:placement_direction': { enabled_states: ['minecraft:cardinal_direction'] }
      };
      const material = i => ({ 'minecraft:material_instances': { '*': {
        texture: ['gold_block', 'iron_block', 'emerald_block', 'diamond_block'][i], render_method: 'opaque'
      } } });
      json(join(dir, 'blocks', type + '.json'), {
        format_version: '1.20.80',
        'minecraft:block': {
          description,
          components: { 'minecraft:geometry': { identifier: 'minecraft:geometry.full_block' }, ...material(0) },
          permutations: values.slice(1).map(i => ({ condition: "q.block_state('" + state + "') == " + i, components: material(i) }))
        }
      });
    }
    for (const [i, [id, places_block, randomize_rotation, format_version = '1.21.40']] of cases.entries()) {
      const name = 'pool_' + id;
      json(join(dir, 'features', name + '.json'), {
        format_version,
        'minecraft:single_block_feature': {
          description: { identifier: 'aw:' + name }, places_block, randomize_rotation,
          enforce_survivability_rules: true, enforce_placement_rules: true
        }
      });
      json(join(dir, 'feature_rules', name + '_rule.json'), {
        format_version: '1.13.0',
        'minecraft:feature_rules': {
          description: { identifier: 'aw:' + name + '_rule', places_feature: 'aw:' + name },
          conditions: { placement_pass: 'surface_pass',
            'minecraft:biome_filter': [{ test: 'has_biome_tag', operator: '!=', value: 'nether' }] },
          distribution: { iterations: 1, coordinate_eval_order: 'zyx', x: 2 + i % 8, y: 286, z: 6 + 4 * Math.floor(i / 8) }
        }
      });
    }
    return [def];
  });

  for (const name of [...outcropModes, 'rockplain']) scenario(name, root => {
    const dir = join(root, 'behavior_packs', name);
    const plain = name === 'rockplain';
    const files = outcropFiles(plain ? 'rockoffset' : name);
    for (const folder of ['features', 'feature_rules']) mkdirSync(join(dir, folder), { recursive: true });
    for (const [path, contents] of Object.entries(files)) json(join(dir, path), contents);
    if (!plain) return [pack(root, name, 'rockpatch', { name }, undefined, version, '2.12.0', [], [1, 26, 70])];
    const id = uuid('outcrop/pack');
    json(join(dir, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial outcrops', description: 'New test terrain only',
        uuid: id, version, min_engine_version: [1, 26, 70] },
      modules: [{ type: 'data', uuid: uuid('outcrop/data'), version }]
    });
    return [{ pack_id: id, version }];
  });
  scenario('rockbench', root => {
    const dir = join(root, 'behavior_packs/rockbench/features');
    mkdirSync(dir, { recursive: true });
    const rules = join(root, 'behavior_packs/rockbench/feature_rules');
    mkdirSync(rules);
    const ids = [];
    const otherStone = ['andesite', 'diorite', 'granite', 'polished_andesite', 'polished_diorite', 'polished_granite']
      .map(id => 'minecraft:' + id);
    const original = outcropFiles()['features/outcrop_stone.json']['minecraft:single_block_feature'];
    for (const [suffix, format_version] of [['a', '1.21.40'], ['b', '1.26.70']]) {
      for (const [label, bottom] of Object.entries({
        stone: ['minecraft:stone'], diorite: ['minecraft:diorite'], rock: ['minecraft:cobblestone'],
        ground: original.may_attach_to.bottom, deny: ['minecraft:stone'],
        empty: [{ name: 'minecraft:stone', states: {} }],
        legacy: [{ name: 'minecraft:stone', states: { stone_type: 'stone' } }]
      })) {
        const id = 'foot_' + label + '_' + suffix;
        ids.push(id);
        json(join(rules, id + '_rule.json'), {
          format_version: '1.13.0',
          'minecraft:feature_rules': {
            description: { identifier: 'aw:' + id + '_rule', places_feature: 'aw:' + id },
            conditions: { placement_pass: 'final_pass', 'minecraft:biome_filter': [
              { test: 'has_biome_tag', operator: '!=', value: 'nether' }
            ] },
            distribution: { iterations: 0, x: 0, y: 286, z: 0 }
          }
        });
        json(join(dir, id + '.json'), {
          format_version,
          'minecraft:single_block_feature': {
            ...original, description: { identifier: 'aw:' + id }, places_block: 'minecraft:gold_block',
            may_attach_to: { bottom, auto_rotate: false },
            ...(label === 'deny' ? { may_not_attach_to: { bottom: otherStone } } : {})
          }
        });
      }
    }
    return [pack(root, 'rockbench', 'rockbench', { ids }, undefined, version, '2.12.0', [], [1, 26, 70])];
  });

  scenario('torchpower', root => {
    const def = pack(root, 'torchpower', 'torchpower', {}, undefined, version, '2.12.0');
    const dir = join(root, 'behavior_packs/torchpower/blocks');
    mkdirSync(dir);
    for (const [key, min_power, propagates_power, conductor] of [
      ['base', 1, false], ['pass', 1, true], ['solid', 1, false, true],
      ['both', 1, true, true], ['zero', 0, false], ['off', 1, false, false]
    ]) {
      json(join(dir, key + '.json'), {
        format_version: '1.26.70',
        'minecraft:block': {
          description: { identifier: 'aw:torch_' + key },
          components: {
            'minecraft:geometry': { identifier: 'minecraft:geometry.full_block' },
            'minecraft:material_instances': { '*': { texture: 'stone', render_method: 'opaque' } },
            'minecraft:redstone_consumer': { min_power, propagates_power },
            ...(conductor === undefined ? {} : { 'minecraft:redstone_conductivity': { redstone_conductor: conductor } }),
            'aw:meter': {}
          }
        }
      });
    }
    return [def];
  });
  scenario('pistontrace', root => {
    const def = pack(root, 'pistontrace', 'pistontrace', {}, undefined, version, '2.12.0');
    const dir = join(root, 'behavior_packs/pistontrace');
    mkdirSync(join(dir, 'blocks'));
    mkdirSync(join(dir, 'loot_tables'));
    json(join(dir, 'loot_tables/probe.json'), {
      pools: [{ rolls: 1, entries: [{ type: 'item', name: 'minecraft:emerald' }] }]
    });
    for (const movement_type of ['popped', 'push_pull', 'immovable']) {
      json(join(dir, 'blocks', movement_type + '.json'), {
        format_version: '1.26.70',
        'minecraft:block': {
          description: { identifier: 'aw:' + movement_type, states: { 'aw:mark': [false, true] } },
          components: {
            'minecraft:geometry': { identifier: 'minecraft:geometry.full_block' },
            'minecraft:material_instances': { '*': { texture: 'stone', render_method: 'opaque' } },
            'minecraft:movable': { movement_type }, 'minecraft:loot': 'loot_tables/probe.json',
            'aw:watch': {}
          },
          permutations: [{ condition: "q.block_state('aw:mark')", components: { 'minecraft:light_emission': 5 } }]
        }
      });
    }
    return [def];
  });
  function fileKit(root, name) {
    const def = pack(root, name, 'wear', {}, undefined, version, '2.12.0');
    const dir = join(root, 'behavior_packs', name);
    for (const sub of ['items', 'blocks', 'recipes']) mkdirSync(join(dir, sub));
    json(join(dir, 'items/file.json'), {
      format_version: '1.26.70',
      'minecraft:item': { description: { identifier: 'aw:file' }, components: {
        'minecraft:icon': 'stick', 'minecraft:max_stack_size': 1,
        'minecraft:durability': { max_durability: 10 }
      } }
    });
    json(join(dir, 'blocks/bench.json'), {
      format_version: '1.26.70',
      'minecraft:block': { description: { identifier: 'aw:bench' }, components: {
        'minecraft:geometry': { identifier: 'minecraft:geometry.full_block' },
        'minecraft:material_instances': { '*': { texture: 'stone', render_method: 'opaque' } },
        'minecraft:crafting_table': { crafting_tags: ['aw:clean'], table_name: 'AW Bench' }
      } }
    });
    return { def, dir };
  }
  scenario('filereturn', root => {
    const { def, dir } = fileKit(root, 'filereturn');
    for (const [key, material, output] of [['table', 'leather_helmet', 'iron_helmet'],
      ['extra', 'leather_boots', 'iron_boots'], ['batch', 'coal', 'diamond']]) {
      const returned = key === 'table' ? { item: 'aw:file' } : { item: 'aw:file', data: 4 };
      json(join(dir, 'recipes', key + '.json'), {
        format_version: '1.20.10',
        'minecraft:recipe_shaped': {
          description: { identifier: 'aw:return_' + key }, tags: ['crafting_table'],
          unlock: { context: 'AlwaysUnlocked' }, pattern: ['FM'],
          key: { F: { item: 'aw:file' }, M: { item: 'minecraft:' + material } },
          result: [{ item: 'minecraft:' + output }, returned]
        }
      });
    }
    return [def];
  });
  scenario('filetool', root => {
    const { def, dir } = fileKit(root, 'filetool');
    for (const [key, material] of [['table', 'leather_helmet'], ['bench', 'leather_helmet'],
      ['extra', 'leather_boots'], ['batch', 'coal']]) {
      const output = { item: 'minecraft:' + (key === 'extra' ? 'iron_boots' : key === 'batch' ? 'diamond' : 'iron_helmet') };
      json(join(dir, 'recipes', key + '.json'), {
        format_version: '1.20.10',
        'minecraft:recipe_shapeless': {
          description: { identifier: 'aw:wear_' + key }, tags: [key === 'bench' ? 'aw:clean' : 'crafting_table'],
          unlock: { context: 'AlwaysUnlocked' },
          ingredients: [{ item: 'aw:file' }, { item: 'minecraft:' + material }],
          result: key === 'extra' ? [output, { item: 'aw:file' }] : output
        }
      });
    }
    return [def];
  });
  scenario('potion', root => {
    const def = pack(root, 'potion', 'potion', {}, undefined, version, '2.12.0');
    const dir = join(root, 'behavior_packs/potion/recipes');
    mkdirSync(dir);
    const base = { item: 'minecraft:potion', data: 12 };
    for (const [key, input, output] of [
      ['pair', base, 'diamond'], ['stick', base, 'emerald'],
      ['sugar', { item: 'minecraft:potion', data: 13 }, 'gold_ingot'],
      ['coal', { item: 'minecraft:potion' }, 'iron_ingot'],
      ['feather', 'minecraft:potion_type:fire_resistance', 'amethyst_shard']
    ]) {
      const shaped = key === 'stick';
      const recipe = {
        description: { identifier: 'aw:pot_' + key }, tags: ['crafting_table'],
        unlock: { context: 'AlwaysUnlocked' },
        ...(shaped ? { pattern: ['PP', 'S '], key: { P: input, S: { item: 'minecraft:stick' } } }
          : { ingredients: [input, input, ...(key === 'pair' ? [] : [{ item: 'minecraft:' + key }])] }),
        result: { item: 'minecraft:' + output }
      };
      json(join(dir, key + '.json'), { format_version: '1.20.10',
        [shaped ? 'minecraft:recipe_shaped' : 'minecraft:recipe_shapeless']: recipe });
    }
    return [def];
  });
  scenario('firepair', root => {
    const def = pack(root, 'firepair', 'potion', {}, undefined, version, '2.12.0');
    const dir = join(root, 'behavior_packs/firepair/recipes');
    mkdirSync(dir);
    for (const [a, b] of [[12, 12], [12, 13], [13, 13]]) {
      const name = 'fire_' + a + '_' + b;
      json(join(dir, name + '.json'), {
        format_version: '1.20.10',
        'minecraft:recipe_shapeless': {
          description: { identifier: 'aw:' + name }, tags: ['crafting_table'],
          unlock: { context: 'AlwaysUnlocked' },
          ingredients: [a, b].map(data => ({ item: 'minecraft:potion', data })),
          result: { item: 'minecraft:diamond' }
        }
      });
    }
    return [def];
  });
  const edges = uuid('edges/rp');
  scenario('edges', root => {
    const dir = join(root, 'resource_packs/edges');
    mkdirSync(join(dir, 'particles'), { recursive: true });
    mkdirSync(join(dir, 'textures'));
    json(join(dir, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial edges', description: 'Spawn and render expressions', uuid: edges, version, min_engine_version: [1, 26, 30] },
      modules: [{ type: 'resources', uuid: uuid('edges/resources'), version }]
    });
    writeFileSync(join(dir, 'textures/edge_white.png'),
      readFileSync(new URL('../../addons/json-ui-claims/rp/textures/entity/juc/white.png', import.meta.url)));
    const index = 'v.n=v.n+1;v.axis=math.floor(v.n/64);v.a=math.mod(math.floor(v.n/16),2);v.b=math.mod(math.floor(v.n/32),2);v.u=math.mod(v.n,16)/15;';
    const x = '(v.axis==0?v.u:v.a)';
    const y = '(v.axis==1?v.u:(v.axis==0?v.a:v.b))';
    const z = '(v.axis==2?v.u:v.b)';
    for (const key of ['late', 'spawn', 'pulse']) {
      const late = key === 'late';
      const pulse = key === 'pulse';
      const size = pulse ? '0.04+v.late*0.13' : 0.019;
      json(join(dir, 'particles', key + '.particle.json'), {
        format_version: '1.10.0',
        particle_effect: {
          description: { identifier: 'aw:' + key, basic_render_parameters: {
            material: 'particles_alpha', texture: 'textures/edge_white'
          } },
          components: {
            'minecraft:emitter_initialization': { creation_expression: 'v.n=-1;v.late=0;v.x=0;v.y=0;v.z=0;' },
            'minecraft:emitter_rate_instant': { num_particles: pulse ? 1 : 192 },
            'minecraft:emitter_lifetime_once': { active_time: 1 },
            ...((pulse || late) ? { 'minecraft:particle_initialization': {
              per_render_expression: pulse ? 'v.late=v.particle_age>3?1:0;' : index + 'v.x=' + x + ';v.y=' + y + ';v.z=' + z + ';'
            } } : {}),
            'minecraft:emitter_shape_point': {
              offset: pulse ? ['v.late*2', 0, 0] : late ? ['v.x', 'v.y', 'v.z'] : [index + 'return ' + x + ';', y, z]
            },
            'minecraft:particle_lifetime_expression': { max_lifetime: 10 },
            'minecraft:particle_appearance_billboard': {
              size: [size, size], facing_camera_mode: 'lookat_xyz',
              uv: { texture_width: 16, texture_height: 16, uv: [0, 0], uv_size: [16, 16] }
            },
            'minecraft:particle_appearance_tinting': {
              color: pulse ? ['1-v.late', 'v.late', 0, 1] : late ? [1, 0.4, 0, 1] : [0, 1, 1, 1]
            }
          }
        }
      });
    }
    return [];
  }, [{ pack_id: edges, version }]);
  function clockActors(root, dir) {
    const bp = join(root, 'behavior_packs/clocks');
    mkdirSync(join(bp, 'entities'), { recursive: true });
    json(join(bp, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki clock actors', description: 'Fixed emitter positions', uuid: uuid('clock/bp'), version, min_engine_version: [1, 26, 30] },
      modules: [{ type: 'data', uuid: uuid('clock/data'), version }]
    });
    for (const folder of ['entity', 'animations', 'models/entity']) mkdirSync(join(dir, folder), { recursive: true });
    json(join(dir, 'models/entity/marker.geo.json'), {
      format_version: '1.12.0',
      'minecraft:geometry': [{
        description: { identifier: 'geometry.aw_clock', texture_width: 16, texture_height: 16,
          visible_bounds_width: 4, visible_bounds_height: 4, visible_bounds_offset: [0, 0, 0] },
        bones: [{ name: 'root', pivot: [0, 0, 0], cubes: [{ origin: [0, -9, 0], size: [1, 1, 1], uv: [0, 0] }] }]
      }]
    });
    json(join(dir, 'animations/clock.animation.json'), { format_version: '1.8.0', animations: {
      'animation.aw.clock': { loop: false, animation_length: 90, particle_effects: { '0.1': { effect: 'clock' } } }
    } });
    for (const i of [0, 1, 2]) {
      const identifier = 'aw:source_' + i;
      json(join(bp, 'entities', i + '.json'), { format_version: '1.21.90', 'minecraft:entity': {
        description: { identifier, is_spawnable: false, is_summonable: true },
        components: { 'minecraft:physics': { has_gravity: false }, 'minecraft:collision_box': { width: 0.2, height: 0.2 } }
      } });
      json(join(dir, 'entity', i + '.entity.json'), { format_version: '1.10.0', 'minecraft:client_entity': {
        description: { identifier, materials: { default: 'entity_alphatest' },
          textures: { default: 'textures/clock_white' }, geometry: { default: 'geometry.aw_clock' },
          particle_effects: { clock: 'aw:clock_' + i }, animations: { emit: 'animation.aw.clock' },
          scripts: { animate: ['emit'] }, render_controllers: ['controller.render.default'] }
      } });
    }
    return [{ pack_id: uuid('clock/bp'), version }];
  }
  const daylight = uuid('daylight/rp');
  for (const mode of ['daylight', 'clockactors', 'cloudfade']) scenario(mode, root => {
    const actors = mode !== 'daylight';
    const dir = join(root, 'resource_packs/daylight');
    mkdirSync(join(dir, 'particles'), { recursive: true });
    mkdirSync(join(dir, 'textures'));
    json(join(dir, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial daylight', description: 'Child emitter clocks', uuid: daylight, version, min_engine_version: [1, 26, 30] },
      modules: [{ type: 'resources', uuid: uuid('daylight/resources'), version }]
    });
    writeFileSync(join(dir, 'textures/clock_white.png'),
      readFileSync(new URL('../../addons/json-ui-claims/rp/textures/entity/juc/white.png', import.meta.url)));
    for (const [index, type] of ['emitter', 'emitter_bound', 'particle'].entries()) {
      for (const child of [false, true]) {
        const key = 'clock_' + index + (child ? '_child' : '');
        const fade = mode === 'cloudfade' && child;
        const manual = child && type === 'particle';
        const trigger = { effect: 'aw:clock_' + index + '_child', type };
        json(join(dir, 'particles', key + '.particle.json'), {
          format_version: '1.10.0',
          particle_effect: {
            description: { identifier: 'aw:' + key, basic_render_parameters: {
              material: fade ? 'particles_blend' : 'particles_alpha', texture: 'textures/clock_white'
            } },
            curves: { 'variable.clock': { type: 'linear', input: 'q.time_of_day', horizontal_range: 1, nodes: fade ? [0, 0.5, 1, 0.5, 0] : [0, 1] } },
            ...(child ? {} : { events: { begin: { particle_effect: trigger } } }),
            components: {
              ...(child ? {} : { 'minecraft:emitter_lifetime_events': { creation_event: 'begin' } }),
              ...(manual ? { 'minecraft:emitter_rate_manual': { max_particles: 8 } }
                : { 'minecraft:emitter_rate_instant': { num_particles: 1 } }),
              'minecraft:emitter_lifetime_once': { active_time: 90 },
              'minecraft:emitter_shape_point': { offset: [0, child ? 0 : 1, 0] },
              'minecraft:particle_lifetime_expression': { max_lifetime: 90 },
              'minecraft:particle_appearance_billboard': {
                size: [0.25, 0.25], facing_camera_mode: 'lookat_xyz',
                uv: { texture_width: 16, texture_height: 16, uv: [0, 0], uv_size: [16, 16] }
              },
              'minecraft:particle_appearance_tinting': { color: fade ? ['0.2+0.8*v.clock', '0.2+0.8*v.clock', 1, '0.1+0.9*v.clock'] : ['v.clock', 'q.time_of_day', child ? 1 : 0.3, 1] }
            }
          }
        });
      }
    }
    return actors ? clockActors(root, dir) : [];
  }, [{ pack_id: daylight, version }]);
  const positions = uuid('positions/rp');
  scenario('positions', root => {
    const dir = join(root, 'resource_packs/positions');
    mkdirSync(join(dir, 'particles'), { recursive: true });
    mkdirSync(join(dir, 'textures'));
    json(join(dir, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial positions', description: 'Particle coordinate sources', uuid: positions, version, min_engine_version: [1, 26, 30] },
      modules: [{ type: 'resources', uuid: uuid('positions/resources'), version }]
    });
    writeFileSync(join(dir, 'textures/clock_white.png'),
      readFileSync(new URL('../../addons/json-ui-claims/rp/textures/entity/juc/white.png', import.meta.url)));
    const actors = clockActors(root, dir);
    for (const [i, key] of ['fixed', 'clock_0', 'script', 'mapped', 'clock_1', 'clock_2'].entries()) {
      const [x, y, z] = key === 'mapped' ? ['v.wx', 'v.wy', 'v.wz'] : ['q.position(0)', 'q.position(1)', 'q.position(2)'];
      json(join(dir, 'particles', key + '.particle.json'), {
        format_version: '1.10.0',
        particle_effect: {
          description: { identifier: 'aw:' + key, basic_render_parameters: {
            material: 'particles_alpha', texture: 'textures/clock_white'
          } },
          components: {
            'minecraft:emitter_rate_instant': { num_particles: 1 },
            'minecraft:emitter_lifetime_once': { active_time: 90 },
            'minecraft:emitter_shape_point': { offset: [1, 2.5 - i, 0] },
            'minecraft:particle_lifetime_expression': { max_lifetime: 90 },
            'minecraft:particle_appearance_billboard': {
              size: [0.25, 0.25], facing_camera_mode: 'lookat_xyz',
              uv: { texture_width: 16, texture_height: 16, uv: [0, 0], uv_size: [16, 16] }
            },
            'minecraft:particle_appearance_tinting': { color: ['0.5+' + x + '/32', '0.5+' + y + '/128', '0.5+' + z + '/32', 1] }
          }
        }
      });
    }
    return [...actors, pack(root, 'positions', 'positions', {}, undefined, version, '2.12.0')];
  }, [{ pack_id: positions, version }]);
  const spin = uuid('spin/rp');
  scenario('spin', root => {
    const def = pack(root, 'spin', 'spin', {}, undefined, version, '2.12.0', [{ uuid: spin, version }]);
    const dir = join(root, 'resource_packs/spin');
    const blocks = join(root, 'behavior_packs/spin/blocks');
    mkdirSync(blocks);
    mkdirSync(join(dir, 'models/blocks'), { recursive: true });
    json(join(dir, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial spin', description: 'Rotation calibration', uuid: spin, version, min_engine_version: [1, 26, 30] },
      modules: [{ type: 'resources', uuid: uuid('spin/resources'), version }]
    });
    const names = ['center', 'spin'];
    json(join(dir, 'models/blocks/spin.geo.json'), {
      format_version: '1.21.0',
      'minecraft:geometry': names.map(name => ({
        description: { identifier: 'geometry.aw_' + name, texture_width: 16, texture_height: 16 },
        bones: [{ name: 'tip', pivot: [0, 0, 0], cubes: [
          { origin: [-1, 15.75, name === 'center' ? -1 : 4], size: [2, 0.25, 2], uv: [0, 0] }
        ] }]
      }))
    });
    for (const name of names) {
      const active = name === 'spin';
      json(join(blocks, name + '.json'), {
        format_version: '1.26.70',
        'minecraft:block': {
          description: {
            identifier: 'aw:' + name,
            ...(active ? { states: { 'aw:q': [0, 1, 2, 3], 'aw:f': Array.from({ length: 15 }, (_, i) => i) } } : {})
          },
          components: {
            'minecraft:geometry': {
              identifier: 'geometry.aw_' + name,
              ...(active ? { n_way_visual_rotation: { y: 'aw:f' } } : {})
            },
            'minecraft:material_instances': { '*': { texture: 'gold_block', render_method: 'opaque' } },
            'minecraft:selection_box': { origin: [-2, 0, -7], size: [4, 16, 4] },
            'minecraft:collision_box': false,
            ...(active ? { 'aw:align': {} } : {})
          },
          ...(active ? { permutations: [1, 2, 3].map(q => ({
            condition: "q.block_state('aw:q') == " + q,
            components: { 'minecraft:transformation': { rotation: [0, q * 90, 0] } }
          })) } : {})
        }
      });
    }
    return [def];
  }, [{ pack_id: spin, version }]);

  const rails = uuid('rails/rp');
  scenario('rails', root => {
    const def = pack(root, 'rails', 'rails', {}, undefined, version, '2.12.0', [{ uuid: rails, version }]);
    const dir = join(root, 'resource_packs/rails');
    const blocks = join(root, 'behavior_packs/rails/blocks');
    mkdirSync(blocks);
    for (const sub of ['block_culling', 'models/blocks']) mkdirSync(join(dir, sub), { recursive: true });
    json(join(dir, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial rails', description: 'Two rail culling controls', uuid: rails, version, min_engine_version: [1, 26, 30] },
      modules: [{ type: 'resources', uuid: uuid('rails/resources'), version }]
    });
    const identifier = 'geometry.aw_rails';
    json(join(dir, 'models/blocks/rails.geo.json'), {
      format_version: '1.21.0',
      'minecraft:geometry': [{
        description: { identifier, texture_width: 16, texture_height: 16 },
        bones: ['first', 'fixed', 'second'].map((name, i) => ({
          name, pivot: [0, 0, 0], cubes: [{ origin: [-6, 0, i * 5 - 6], size: [12, 16, 2], uv: [0, 0] }]
        }))
      }]
    });
    for (const name of ['single', 'pair']) {
      const id = 'aw:' + name;
      json(join(dir, 'block_culling', name + '.json'), {
        format_version: '1.21.80',
        'minecraft:block_culling_rules': {
          description: { identifier: id },
          rules: (name === 'single' ? ['first'] : ['first', 'second']).map(bone => ({
            direction: 'east', condition: 'same_block', geometry_part: { bone }
          }))
        }
      });
      json(join(blocks, name + '.json'), {
        format_version: '1.26.30',
        'minecraft:block': {
          description: { identifier: id, states: { 'aw:turn': [0, 1, 2, 3] } },
          components: {
            'minecraft:geometry': { identifier, culling: id },
            'minecraft:material_instances': { '*': { texture: 'gold_block', render_method: 'opaque' } },
            'minecraft:collision_box': true
          },
          permutations: [1, 2, 3].map(turn => ({
            condition: "q.block_state('aw:turn') == " + turn,
            components: { 'minecraft:transformation': { rotation: [0, turn * 90, 0] } }
          }))
        }
      });
    }
    return [def];
  }, [{ pack_id: rails, version }]);

  const walls = uuid('walls/rp');
  scenario('walls', root => {
    const dir = join(root, 'resource_packs/walls');
    for (const sub of ['particles', 'textures', 'materials']) mkdirSync(join(dir, sub), { recursive: true });
    json(join(dir, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial walls', description: 'Particle depth comparison', uuid: walls, version, min_engine_version: [1, 26, 30] },
      modules: [{ type: 'resources', uuid: uuid('walls/resources'), version }]
    });
    writeFileSync(join(dir, 'textures/wall_white.png'),
      readFileSync(new URL('../../addons/json-ui-claims/rp/textures/entity/juc/white.png', import.meta.url)));
    const materials = { version: '1.0.0' };
    for (const base of ['alpha', 'blend', 'opaque']) {
      for (const [kind, setting] of Object.entries({
        plain: null, disable: { '+states': ['DisableDepthTest'] }, always: { depthFunc: 'Always' },
        greater: { depthFunc: 'Greater' }, write: { '+states': ['DisableDepthWrite'] }
      })) {
        const key = base + '_' + kind;
        if (setting) materials['aw_' + key + ':particles_' + base] = setting;
        const material = setting ? 'aw_' + key : 'particles_' + base;
        json(join(dir, 'particles', key + '.particle.json'), {
          format_version: '1.10.0',
          particle_effect: {
            description: { identifier: 'aw:' + key, basic_render_parameters: { material, texture: 'textures/wall_white' } },
            components: {
              'minecraft:emitter_rate_instant': { num_particles: 1 },
              'minecraft:emitter_lifetime_once': { active_time: 90 },
              'minecraft:emitter_shape_point': { offset: [0, 0, 0] },
              'minecraft:particle_lifetime_expression': { max_lifetime: 90 },
              'minecraft:particle_appearance_billboard': {
                size: [0.25, 0.25], facing_camera_mode: 'lookat_xyz',
                uv: { texture_width: 16, texture_height: 16, uv: [0, 0], uv_size: [16, 16] }
              },
              'minecraft:particle_appearance_tinting': { color: [0, 1, 1, 1] }
            }
          }
        });
      }
    }
    json(join(dir, 'materials/particles.material'), { materials });
    return [];
  }, [{ pack_id: walls, version }]);
  const extra = uuid('extra/rp');
  scenario('extra', root => {
    const dir = join(root, 'resource_packs/extra');
    mkdirSync(join(dir, 'ui'), { recursive: true });
    json(join(dir, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial extra', description: 'Double chest controls', uuid: extra, version, min_engine_version: [1, 26, 30] },
      modules: [{ type: 'resources', uuid: uuid('extra/resources'), version }]
    });
    const controls = [52, 53, 54, 55].map((i, j) => ({
      ['aw_row_' + i]: { type: 'panel', size: [50, 18], offset: [-120, j * 24 - 36], layer: 30, controls: [
        { number: { type: 'label', text: String(i), offset: [-16, 0], localize: false } },
        { item: { type: 'stack_panel', size: [18, 18], offset: [6, 0], collection_name: 'container_items', controls: [
          { ['aw_copy_' + i + '@common.container_item']: { collection_index: i, '$item_collection_name': 'container_items' } }
        ] } }
      ] }
    }));
    json(join(dir, 'ui/chest_screen.json'), {
      namespace: 'chest',
      large_chest_panel: { modifications: [{ array_name: 'controls', operation: 'insert_back', value: controls }] }
    });
    return [pack(root, 'extra', 'extra', {}, undefined, version, '2.12.0', [{ uuid: extra, version }])];
  }, [{ pack_id: extra, version }]);
  const hover = uuid('hover/rp');
  scenario('hover', root => {
    const dir = join(root, 'resource_packs/hover');
    mkdirSync(join(dir, 'ui'), { recursive: true });
    json(join(dir, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial hover', description: 'Chest text comparison', uuid: hover, version, min_engine_version: [1, 26, 30] },
      modules: [{ type: 'resources', uuid: uuid('hover/resources'), version }]
    });
    json(join(dir, 'ui/chest_screen.json'), hoverScreen());
    return [pack(root, 'hover', 'hover', {}, undefined, version, '2.12.0', [{ uuid: hover, version }])];
  }, [{ pack_id: hover, version }]);
  const retain = uuid('retain/rp');
  scenario('retain', root => {
    const dir = join(root, 'resource_packs/retain');
    mkdirSync(join(dir, 'ui'), { recursive: true });
    json(join(dir, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial retain', description: 'Inventory toggle lifetime', uuid: retain, version, min_engine_version: [1, 26, 30] },
      modules: [{ type: 'resources', uuid: uuid('retain/resources'), version }]
    });
    const controls = ['A', 'B', 'C', 'D'].map((letter, i) => {
      const face = on => ({ type: 'label', text: letter + (on ? ' ON' : ' OFF'), color: on ? [0, 1, 0] : [1, 0.5, 0.5], layer: 2 });
      return { ['aw_' + letter]: {
        type: 'toggle', size: [50, 20], offset: [0, i * 22], anchor_from: 'top_left', anchor_to: 'top_left',
        toggle_name: i < 2 ? 'aw_pair' : 'aw_' + letter, toggle_default_state: i === 3,
        toggle_on_button: 'toggle.toggle_on', toggle_off_button: 'toggle.toggle_off',
        checked_control: 'yes', unchecked_control: 'no', checked_hover_control: 'yes', unchecked_hover_control: 'no',
        button_mappings: [{ from_button_id: 'button.menu_select', to_button_id: 'button.menu_select', mapping_type: 'pressed' }],
        controls: [{ yes: face(true) }, { no: face(false) }],
        ...(i === 2 ? { bindings: [{ binding_type: 'view', source_control_name: 'aw_A',
          source_property_name: '#toggle_state', target_property_name: '#toggle_state' }] } : {})
      } };
    });
    json(join(dir, 'ui/inventory_screen.json'), {
      namespace: 'crafting', recipe_inventory_screen_content: { modifications: [{
        array_name: 'controls', operation: 'insert_back', value: [{
          aw_retain: { type: 'panel', size: [50, 88], offset: [3, 12], layer: 100,
            anchor_from: 'top_left', anchor_to: 'top_left', controls }
        }]
      }] }
    });
    return [pack(root, 'retain', 'retain', {}, undefined, version, '2.12.0', [
      { module_name: '@minecraft/server-ui', version: '2.0.0' }, { uuid: retain, version }
    ])];
  }, [{ pack_id: retain, version }]);
  for (const name of ['pinlab', 'xyhud']) {
    const pins = uuid(name + '/rp');
    scenario(name, root => {
      const dir = join(root, 'resource_packs', name);
      mkdirSync(join(dir, 'ui'), { recursive: true });
      json(join(dir, 'manifest.json'), {
        format_version: 2,
        header: { name: name === 'pinlab' ? 'Wiki trial HUD coordinates' : 'Wiki trial XY marker',
          description: 'XY title readout', uuid: pins, version, min_engine_version: [1, 26, 70] },
        modules: [{ type: 'resources', uuid: uuid(name + '/resources'), version }]
      });
      json(join(dir, 'ui/_ui_defs.json'), { ui_defs: ['ui/aw_pin.json'] });
      json(join(dir, 'ui/aw_pin.json'), name === 'pinlab' ? pinScreen() : xyMap);
      json(join(dir, 'ui/hud_screen.json'), name === 'pinlab' ? pinHud : xyHud);
      return [];
    }, [{ pack_id: pins, version }]);
  }
  const alphatest = uuid('alphatest/rp');
  scenario('alphatest', root => {
    const dir = join(root, 'resource_packs/alphatest');
    mkdirSync(join(dir, 'ui'), { recursive: true });
    json(join(dir, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial parent opacity', description: 'Image and child input', uuid: alphatest,
        version, min_engine_version: [1, 26, 70] },
      modules: [{ type: 'resources', uuid: uuid('alphatest/resources'), version }]
    });
    json(join(dir, 'ui/chest_screen.json'), alphaChest());
    return [];
  }, [{ pack_id: alphatest, version }]);
  const valley = valleyTextures();
  for (const name of ['skytrace', 'skystrip', 'skyprops']) {
    const id = uuid(name + '/rp');
    scenario(name, root => {
      const dir = join(root, 'resource_packs', name);
      mkdirSync(join(dir, 'ui'), { recursive: true });
      mkdirSync(join(dir, 'textures/aw'), { recursive: true });
      json(join(dir, 'manifest.json'), {
        format_version: 2,
        header: { name: name === 'skystrip' ? 'Wiki trial valley' : 'Wiki trial cursor',
          description: 'Chest side panel', uuid: id, version, min_engine_version: [1, 26, 70] },
        modules: [{ type: 'resources', uuid: uuid(name + '/resources'), version }]
      });
      json(join(dir, 'ui/chest_screen.json'), name === 'skyprops' ? positionProbe() : valleyChest(name === 'skytrace'));
      for (const [key, data] of Object.entries(name === 'skyprops' ? {} : valley)) {
        writeFileSync(join(dir, 'textures/aw/valley_' + key + '.png'), data, { flag: 'wx' });
      }
      return [];
    }, [{ pack_id: id, version }]);
  }
  const folding = ['giftfold', 'giftmissing', 'giftexpand', 'giftboth', 'giftstore'];
  for (const name of ['giftbase', 'giftvars', 'giftalias', 'giftfit', 'giftmatch', 'giftbare', 'giftkit', 'giftdual', ...folding]) {
    const rp = uuid(name + '/rp');
    const demo = ['giftkit', 'giftbare', 'giftdual', 'giftstore'].includes(name);
    const sizes = name === 'giftstore' ? [27] : demo ? [1, 3, 27] : [1, 3, 5, 9, 10, 18, 22, 26, 27, 28, 54];
    scenario(name, root => {
      const dependencies = [{ uuid: rp, version }];
      let bp;
      if (demo) {
        const dir = join(root, 'behavior_packs/present');
        mkdirSync(dir, { recursive: true });
        bp = { pack_id: uuid(name + '/bp'), version };
        json(join(dir, 'manifest.json'), {
          format_version: 2,
          header: { name: 'Wiki trial ' + name, description: 'Gift inventories', uuid: bp.pack_id,
            version, min_engine_version: [1, 26, 70] },
          modules: [{ type: 'data', uuid: uuid(name + '/data'), version }],
          dependencies
        });
      } else {
        bp = pack(root, 'present', 'present', { sizes, mode: name }, undefined, version, '2.12.0', dependencies, [1, 26, 70]);
      }
      const dir = join(root, 'resource_packs/present');
      const actors = join(root, 'behavior_packs/present/entities');
      for (const p of [actors, join(dir, 'entity'), join(dir, 'models/entity')]) mkdirSync(p, { recursive: true });
      json(join(dir, 'manifest.json'), {
        format_version: 2,
        header: { name: 'Wiki trial ' + name, description: 'Gift inventories', uuid: rp, version, min_engine_version: [1, 26, 70] },
        modules: [{ type: 'resources', uuid: uuid(name + '/resources'), version }]
      });
      json(join(dir, 'models/entity/present.geo.json'), {
        format_version: '1.12.0', 'minecraft:geometry': [{
          description: { identifier: 'geometry.aw.present', texture_width: 64, texture_height: 32,
            visible_bounds_width: 2, visible_bounds_height: 2, visible_bounds_offset: [0, 0.5, 0] },
          bones: [{ name: 'box', pivot: [0, 0, 0], cubes: [
            { origin: [-7, 0, -7], size: [14, 11, 14], uv: [0, 0] },
            { origin: [-8, 11, -8], size: [16, 3, 16], uv: [0, 0] }
          ] }]
        }]
      });
      if (name !== 'giftbase') {
        mkdirSync(join(dir, 'ui'));
        const ui = demo && name !== 'giftdual' ? 'giftmatch' : name;
        json(join(dir, 'ui/chest_screen.json'), folding.includes(name) ? foldedChest(name) : presentUi(ui, sizes));
        if (name === 'giftdual') json(join(dir, 'ui/pocket_containers.json'), pocketPresent());
        if (name === 'giftboth' || name === 'giftstore') json(join(dir, 'ui/pocket_containers.json'), foldedPocket());
      }
      for (const inventory_size of sizes) {
        const identifier = (name === 'giftstore' ? 'aw:store_' : 'aw:present_') + inventory_size;
        json(join(actors, 'present_' + inventory_size + '.json'), {
          format_version: '1.21.90', 'minecraft:entity': {
            description: { identifier, is_spawnable: false, is_summonable: true },
            components: {
              ...(demo && name !== 'giftbare' ? { 'minecraft:nameable': {} } : {}),
              'minecraft:inventory': { container_type: 'container', inventory_size, private: false, can_be_siphoned_from: false },
              'minecraft:collision_box': { width: 1, height: 1 },
              'minecraft:physics': { has_gravity: false, has_collision: false },
              'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false },
              'minecraft:damage_sensor': { triggers: { cause: 'all', deals_damage: 'no' } },
              'minecraft:health': { value: 1, max: 1 }
            }
          }
        });
        json(join(dir, 'entity/present_' + inventory_size + '.entity.json'), {
          format_version: '1.10.0', 'minecraft:client_entity': { description: {
            identifier, materials: { default: 'entity_alphatest' }, textures: { default: 'textures/blocks/gold_block' },
            geometry: { default: 'geometry.aw.present' }, render_controllers: ['controller.render.default']
          } }
        });
      }
      return [bp];
    }, [{ pack_id: rp, version }]);
  }
  const rp = uuid('forms/rp');
  const combinations = Object.keys(overlaps).flatMap(role => ['A' + role, role + 'A']);
  for (const variant of ['none', 'A', 'AB', 'BA', 'legacy', 'readback', ...combinations]) {
    const legacy = variant === 'legacy' || variant === 'readback';
    const roles = variant === 'none' || legacy ? '' : variant;
    const name = 'items-' + variant;
    const id = uuid(name + '/rp');
    scenario(name, root => {
      const dir = join(root, 'resource_packs/icons');
      mkdirSync(join(dir, 'ui'), { recursive: true });
      json(join(dir, 'manifest.json'), {
        format_version: 2,
        header: { name: 'Wiki trial ' + name, description: 'Item ID comparison', uuid: id, version, min_engine_version: [1, 26, 30] },
        modules: [{ type: 'resources', uuid: uuid(name + '/resources'), version }]
      });
      json(join(dir, 'ui/_ui_defs.json'), { ui_defs: ['ui/aw_items.json'] });
      json(join(dir, 'ui/aw_items.json'), itemBoard(roles, legacy, variant === 'readback'));
      json(join(dir, 'ui/hud_screen.json'), itemHud);
      return (roles ? [...roles] : ['none']).map(role => {
        const folder = 'items-' + role;
        const def = pack(root, folder, 'items', { name, role });
        const definitions = items[role] ?? overlaps[role];
        if (definitions) {
          const dest = join(root, 'behavior_packs', folder, 'items');
          mkdirSync(dest);
          for (const [file, item, texture] of definitions) {
            json(join(dest, file + '.json'), {
              format_version: '1.26.30',
              'minecraft:item': {
                description: { identifier: 'aw:' + item, menu_category: { category: 'items' } },
                components: {
                  'minecraft:icon': { textures: { default: texture } },
                  'minecraft:display_name': { value: 'AW ' + item }
                }
              }
            });
          }
        }
        return def;
      });
    }, [{ pack_id: id, version }]);
  }
  scenario('forms', root => {
    const dir = join(root, 'resource_packs/grid');
    mkdirSync(join(dir, 'ui'), { recursive: true });
    json(join(dir, 'manifest.json'), {
      format_version: 2,
      header: { name: 'Wiki trial grid', description: 'AW grid only', uuid: rp, version, min_engine_version: [1, 26, 30] },
      modules: [{ type: 'resources', uuid: uuid('forms/resources'), version }]
    });
    json(join(dir, 'ui/_ui_defs.json'), { ui_defs: ['ui/aw_grid.json'] });
    json(join(dir, 'ui/aw_grid.json'), formDefinitions());
    json(join(dir, 'ui/server_form.json'), serverForm);
    return [pack(root, 'forms', 'forms', {}, undefined, version, '2.6.0', [
      { module_name: '@minecraft/server-ui', version: '2.0.0' }, { uuid: rp, version }
    ])];
  }, [{ pack_id: rp, version }]);
  scenario('both', root => [
    pack(root, 'store', 'storage', { name: 'a' }, storage.seed),
    pack(root, 'second', 'storage', { name: 'b' }, storage.other)
  ]);
  scenario('removed', () => []);
  for (const split of [false, true]) {
    for (const order of ['AB', 'BA']) {
      const name = (split ? 'two-' : 'one-') + order;
      scenario(name, root => (split ? [...order] : [order]).map(roles =>
        pack(root, 'events-' + roles, 'events', { name, roles })
      ));
    }
  }
  scenario('filters', root => [pack(root, 'filters', 'filters', {}, undefined, version, '2.12.0')]);
  scenario('dispatch', root => [pack(root, 'dispatch', 'dispatch', {}, undefined, version, '2.12.0')]);
  for (const dependent of ['none', 'A', 'B']) {
    for (const order of ['AB', 'BA']) {
      const name = 'guard-' + dependent + '-' + order;
      scenario(name, root => [...order].map(role => {
        const other = role === 'A' ? 'B' : 'A';
        const deps = role === dependent ? [{ uuid: uuid('guard/0/guard-' + other), version }] : [];
        return pack(root, 'guard-' + role, 'guard', { name, role }, undefined, version, '2.12.0', deps);
      }));
    }
  }
  for (const order of ['AB', 'BA']) {
    scenario('fault-' + order, root => [...order].map(role =>
      pack(root, 'fault-' + role, 'fault', { role }, undefined, version, '2.12.0')
    ));
  }
  scenario('batch', root => [pack(root, 'batch', 'batch', {}, undefined, version, '2.12.0')]);
  scenario('counts', root => {
    const cases = {
      zero: 0, half: 0.5, one: 1, fixed: 1.5, high: 1.99, two: 2,
      narrow: { min: 0.9, max: 1.1 }, wide: { min: 0.5, max: 2.5 },
      integers: { min: 0, max: 2 }, shifted: { min: 1.9, max: 2.1 },
      same: { min: 1.1, max: 1.9 }, upper: { min: 0.1, max: 2.9 }
    };
    const def = pack(root, 'counts', 'counts', { cases }, undefined, version, '2.12.0');
    const dir = join(root, 'behavior_packs/counts/loot_tables/aw');
    mkdirSync(dir, { recursive: true });
    for (const [name, count] of Object.entries(cases)) {
      const entry = { type: 'item', name: 'minecraft:stone', weight: 1, functions: [{ function: 'set_count', count }] };
      json(join(dir, name + '.json'), { pools: [{ rolls: 1, entries: [entry] }] });
    }
    return [def];
  });
  function rewards(name, cases) {
    scenario(name, root => {
      const def = pack(root, name, 'rewards', { pack: name, names: Object.keys(cases) }, undefined, version, '2.12.0');
      const dir = join(root, 'behavior_packs', name, 'loot_tables/aw');
      mkdirSync(dir, { recursive: true });
      for (const [key, [item, functions, rolls = 1]] of Object.entries(cases)) {
        const entry = { type: 'item', name: 'minecraft:' + item, weight: 1, functions };
        json(join(dir, key + '.json'), { pools: [{ rolls, entries: [entry] }] });
      }
      return [def];
    });
  }
  const amount = count => ({ function: 'set_count', count });
  const stacks = {};
  for (const [item, max] of [['stone', 64], ['ender_pearl', 16], ['iron_pickaxe', 1]]) {
    for (const count of new Set([1, max, max + 1, 2 * max + 1])) {
      stacks[item + '_' + count] = [item, [amount(count)]];
    }
    stacks[item + '_twice'] = [item, [amount(max)], 2];
  }
  stacks.replace = ['stone', [amount(60), amount(10)]];
  stacks.reverse = ['stone', [amount(10), amount(60)]];
  rewards('stacks', stacks);
  const damage = value => ({ function: 'set_damage', damage: value });
  const wear = {};
  for (const item of ['iron_pickaxe', 'diamond_pickaxe']) {
    for (const percent of [0, 1, 25, 50, 75, 99, 100]) {
      wear[item + '_' + percent] = [item, [damage(percent / 100)]];
    }
    wear[item + '_base'] = [item, []];
    wear[item + '_fixed'] = [item, [damage({ min: 0.25, max: 0.25 })]];
    wear[item + '_twice'] = [item, [damage(0.25), damage(0.75)]];
  }
  rewards('wear', wear);
  const title = name => ({ function: 'set_name', name });
  const lore = (...lines) => ({ function: 'set_lore', lore: lines });
  const label = [title('Token'), lore('First', 'Second')];
  rewards('labels', {
    base: ['stone', []],
    both: ['stone', label],
    rename: ['stone', [...label, title('Badge')]],
    rewrite: ['stone', [...label, lore('Third')]],
    empty: ['stone', [...label, lore()]],
    same: ['stone', [...label, amount(1)]],
    small: ['stone', [...label, amount(2)]],
    full: ['stone', [...label, amount(64)]],
    single: ['stone', [amount(1), ...label]],
    repeated: ['stone', [amount(2), ...label, amount(2)]],
    before: ['stone', [...label, amount(65)]],
    after: ['stone', [amount(65), ...label]],
    middle: ['stone', [title('Token'), amount(65), lore('First', 'Second')]],
    pearls: ['ender_pearl', [amount(17), ...label]],
    tools: ['iron_pickaxe', [amount(2), ...label]],
    tools_before: ['iron_pickaxe', [...label, amount(2)]]
  });
  scenario('gates', root => {
    const cases = {};
    const chance = n => ({ condition: 'random_chance', chance: n });
    for (const [key, conditions] of Object.entries({
      off: [chance(0)], on: [chance(1)], mixed: [chance(1), chance(0)], reversed: [chance(0), chance(1)]
    })) {
      for (const level of ['pool', 'entry', 'function', 'last']) {
        const first = amount(3), last = amount(7);
        const entry = { type: 'item', name: 'minecraft:stone', weight: 1, functions: level === 'function' ? [first] : [first, last] };
        const pool = { rolls: 1, entries: [entry] };
        const target = { pool, entry, function: first, last }[level];
        target.conditions = conditions;
        cases[level + '_' + key] = { pools: [pool] };
      }
    }
    const def = pack(root, 'gates', 'rewards', { pack: 'gates', names: Object.keys(cases) }, undefined, version, '2.12.0');
    const dir = join(root, 'behavior_packs/gates/loot_tables/aw');
    mkdirSync(dir, { recursive: true });
    for (const [key, table] of Object.entries(cases)) json(join(dir, key + '.json'), table);
    return [def];
  });
  scenario('reach', root => [pack(root, 'reach', 'reach', {}, undefined, version, '2.12.0')]);
  scenario('brew', root => {
    const cases = [['mix', 1], ['container', 1], ['mix', 64], ['container', 64]];
    const def = pack(root, 'brew', 'brew', { cases }, undefined, version, '2.12.0');
    const dir = join(root, 'behavior_packs/brew');
    for (const sub of ['items', 'recipes']) mkdirSync(join(dir, sub));
    for (const [i, [kind, max]] of cases.entries()) {
      for (const prefix of ['base', 'result']) {
        const name = prefix + i;
        json(join(dir, 'items', name + '.json'), {
          format_version: '1.21.90',
          'minecraft:item': {
            description: { identifier: 'aw:' + name, menu_category: { category: 'items' } },
            components: {
              'minecraft:display_name': { value: 'AWBrew' + name },
              'minecraft:icon': prefix === 'base' ? 'apple' : 'diamond',
              'minecraft:max_stack_size': max
            }
          }
        });
      }
      json(join(dir, 'recipes', 'brew' + i + '.json'), {
        format_version: '1.20.10',
        ['minecraft:recipe_brewing_' + kind]: {
          description: { identifier: 'aw:brew' + i }, tags: ['brewing_stand'],
          input: 'aw:base' + i, reagent: 'minecraft:sugar', output: 'aw:result' + i
        }
      });
    }
    return [def];
  });
  scenario('switchboard', root => {
    const def = pack(root, 'switchboard', 'switchboard', {}, undefined, version, '2.12.0');
    const dir = join(root, 'behavior_packs/switchboard/blocks');
    mkdirSync(dir);
    const config = block('base');
    const data = config['minecraft:block'];
    data.description.identifier = 'aw:switchboard';
    data.description.states['aw:pulse'] = [false, true];
    delete data.permutations;
    delete data.components['aw:a'];
    data.components['aw:switchboard'] = {};
    data.components['minecraft:tick'] = { interval_range: [1, 1], looping: true };
    json(join(dir, 'switchboard.json'), config);
    return [def];
  });
  scenario('timer', root => {
    const def = pack(root, 'timer', 'timer', {}, undefined, version, '2.12.0');
    const dir = join(root, 'behavior_packs/timer/blocks');
    mkdirSync(dir);
    const tick = n => n ? { 'minecraft:tick': { interval_range: [n, n], looping: true } } : {};
    for (const [name, off, on] of [
      ['fast', 3, 3], ['slow', 9, 9], ['switch', 3, 9], ['reverse', 3, 9],
      ['sleep', 0, 9], ['wake', 0, 9], ['pulse', 0, 9], ['steady', 3, 3]
    ]) {
      const config = block('base');
      const data = config['minecraft:block'];
      data.description.identifier = 'aw:' + name;
      delete data.components['aw:a'];
      Object.assign(data.components, { 'aw:timer': {} }, tick(off));
      data.permutations[0].components = tick(on);
      json(join(dir, name + '.json'), config);
    }
    return [def];
  });
  scenario('block-life', root => {
    const def = pack(root, 'life', 'life', { cases: lifeCases }, undefined, version, '2.12.0');
    const dir = join(root, 'behavior_packs/life/blocks');
    mkdirSync(dir);
    for (const name of [...lifeCases, 'clock_block']) {
      const config = block(name === 'clock_block' ? 'base' : name);
      const data = config['minecraft:block'];
      data.components['minecraft:tick'] = { interval_range: [3, 3], looping: true };
      if (name === 'clock_block') {
        data.description = { identifier: 'aw:clock_block' };
        delete data.permutations;
        delete data.components['aw:a'];
        data.components['aw:clock'] = {};
      }
      json(join(dir, name + '.json'), config);
    }
    return [def];
  });
  for (const name of ['base', 'add', 'repeat', 'matrix']) {
    const cases = name === 'matrix' ? Object.keys(layouts) : [name];
    scenario('block-' + name, root => {
      const def = pack(root, 'hooks', 'blocks', { name, cases }, [name, name, name], [1, 0, 0], '2.12.0');
      const dir = join(root, 'behavior_packs/hooks/blocks');
      mkdirSync(dir);
      for (const id of cases) json(join(dir, id + '.json'), block(id));
      return [def];
    });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw new Error('Pass a fresh output directory');
  generate(process.argv[2]);
}
