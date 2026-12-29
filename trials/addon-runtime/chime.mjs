import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';
import { owlTexture } from './owl-files.mjs';

export function chimeFiles(mode = 'demo') {
  const files = new Map();

  const demo = mode === 'demo';
  if (!['a', 'b', 'demo'].includes(mode)) throw Error('Use a, b, or demo');
  const label = demo ? 'Counter Bell' : 'Bell lab ' + mode.toUpperCase();
  const id = demo ? '34f40f43-12a0-449f-bb09-eaedb313e393' : 'de3f0b4e-e635-4f17-a2db-9cd7b39e5c6b',
    rid = demo ? '27f3db8d-afba-433e-b1dd-46daffb17c39' : 'cd6700c2-3a26-4778-823e-392d8c8ca12a';
  const version = mode === 'b' ? [1, 1, 0] : [1, 0, 0];
  const app = (n, u) => ({
    name: demo ? label + ' ' + n : 'AW Bell bench ' + (mode === 'b' ? 'B ' : '') + n,
    description: 'Interactions and cue routing',
    uuid: u,
    version,
    min_engine_version: [1, 26, 70],
  });
  const bp = 'behavior_packs/chime/',
    rp = 'resource_packs/chime/';
  function put(file, data) {
    files.set(file, Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data, null, 2) + '\n'));
  }
  put(bp + 'manifest.json', {
    format_version: 2,
    header: app('B', id),
    modules: demo
      ? [{ type: 'data', uuid: 'b24d5381-42c9-4cd7-a080-b72f3d2b27e5', version }]
      : [
          { type: 'data', uuid: 'b34eb9ad-3d09-4a60-908d-4771a46a1f7a', version },
          {
            type: 'script',
            language: 'javascript',
            uuid: '6824e439-9770-430c-85fd-003ccb8c54f8',
            version,
            entry: 'scripts/main.js',
          },
        ],
    dependencies: demo
      ? [{ uuid: rid, version }]
      : [
          { module_name: '@minecraft/server', version: '2.12.0' },
          { uuid: rid, version },
        ],
  });
  put(rp + 'manifest.json', {
    format_version: 2,
    header: app('R', rid),
    modules: [
      {
        type: 'resources',
        uuid: demo ? '1bde09b2-8bda-4558-842d-ef2b9a472882' : '132b4a29-af60-44ad-92d3-c94267f3e417',
        version,
      },
    ],
  });
  put('world_behavior_packs.json', [{ pack_id: id, version }]);
  put('world_resource_packs.json', [{ pack_id: rid, version }]);
  if (!demo)
    put(
      bp + 'scripts/main.js',
      Buffer.from(
        readFileSync(new URL('./chime-lab.js', import.meta.url), 'utf8')
          .replace(/\r\n/g, '\n')
          .replace(/\/\/ begin b\n([\s\S]*?)\/\/ end b\n/, mode === 'b' ? '$1' : ''),
      ),
    );
  const vs = demo
    ? { bell: { play: ['vault.open_shutter'] } }
    : mode === 'a'
      ? {
          quiet: {},
          direct: { delegate: 'vault.open_shutter' },
          string: { play: 'vault.open_shutter' },
          array: { play: ['vault.open_shutter'] },
          bare: { play: 'vault.open' },
          barearr: { play: ['vault.open'] },
          custom: { delegate: 'vault.open' },
          tap: { play: ['milk'] },
          tapstr: { play: 'milk' },
          hint: { play: ['milk'], text: true },
          inert: { play: ['milk'], omit: true },
          scale: { play: 'vault.open', big: true },
          spell: { play: 'vault.open', hide: true },
          original: { play: 'vault.open', hide: true, big: true },
          fallback: { delegate: 'vault.open_shutter', hide: true, big: true },
          visible: { delegate: 'vault.open_shutter', big: true },
        }
      : {
          quiet: {},
          direct: { delegate: 'vault.open_shutter' },
          string: { play: 'vault.open_shutter' },
          array: { play: ['vault.open_shutter'] },
          bare: { play: 'vault.open' },
          barearr: { play: ['vault.open'] },
          own: { play: ['aw.chime'] },
          script: {},
          pair: { play: ['milk'] },
          route: { play: ['milk'] },
          call: { delegate: 'milk' },
          empty: { play: ['milk'] },
          inert: { play: ['milk'], omit: true },
          alt: { play: ['milk'], text: true },
          original: { play: 'vault.open', hide: true, big: true },
          fixed: { play: ['vault.open_shutter'], hide: true, big: true },
          fallback: { delegate: 'vault.open_shutter', hide: true, big: true },
          overlay: { delegate: 'vault.open_shutter' },
          visible: { play: ['vault.open_shutter'], big: true },
          small: { play: ['vault.open_shutter'], hide: true },
        };
  for (const [k, opt] of Object.entries(vs)) {
    const ident = demo ? 'aw:counter_bell' : 'aw:chime_' + k;
    const it = {
      ...(opt.play ? { play_sounds: opt.play } : {}),
      ...(demo
        ? { interact_text: 'action.interact.aw_ring' }
        : opt.text
          ? { interact_text: 'action.interact.open' }
          : {}),
      ...(!opt.omit ? { on_interact: { target: 'self', event: 'aw:press' } } : {}),
    };
    const components = {
      'minecraft:type_family': { family: demo ? ['aw_counter_bell'] : ['npc', 'mob'] },
      'minecraft:health': { value: 100, max: 100 },
      'minecraft:rotation_axis_aligned': {},
      'minecraft:renders_when_invisible': {},
      'minecraft:physics': { has_gravity: false, has_collision: true },
      'minecraft:collision_box': { width: 1, height: 3 },
      'minecraft:scale': { value: opt.big ? 3 : 1 },
      'minecraft:pushable': { is_pushable: false, is_pushable_by_piston: false },
      ...(opt.hide
        ? {
            'minecraft:spell_effects': {
              add_effects: [{ duration: 'infinite', effect: 'invisibility', visible: false }],
            },
          }
        : {}),
      'minecraft:interact': { interactions: [it] },
      'minecraft:is_collidable': {},
    };
    put(bp + 'entities/' + k + '.json', {
      format_version: '1.21.90',
      'minecraft:entity': {
        description: {
          identifier: ident,
          is_summonable: true,
          is_spawnable: false,
          properties: { 'aw:pressed': { type: 'bool', default: false, client_sync: true } },
        },
        components,
        events: {
          'aw:press': {
            set_property: { 'aw:pressed': demo ? "!q.property('aw:pressed')" : true },
            ...(opt.delegate ? { play_sound: { sound: opt.delegate } } : {}),
          },
        },
      },
    });
    put(rp + 'entity/' + k + '.entity.json', {
      format_version: '1.10.0',
      'minecraft:client_entity': {
        description: {
          identifier: ident,
          materials: { default: 'entity_alphatest' },
          textures: { default: 'textures/aw_chime' },
          geometry: { default: 'geometry.aw_chime' },
          animations: { signal: 'animation.aw.chime' },
          scripts: { animate: ['signal'] },
          render_controllers: ['controller.render.default'],
        },
      },
    });
  }
  put(rp + 'textures/aw_chime.png', owlTexture());
  // Lab A accidentally faced away. Keep that run reproducible.
  const sign = mode === 'a' ? -1 : 1;
  const box = (x, y, z, w, h, d, c) => ({
    origin: [x - w / 2, y, z * sign - d / 2],
    size: [w, h, d],
    uv: Object.fromEntries(
      ['north', 'south', 'east', 'west', 'up', 'down'].map((face) => [
        face,
        { uv: [3, c * 32 + 3], uv_size: [4, 4] },
      ]),
    ),
  });
  put(rp + 'models/entity/chime.geo.json', {
    format_version: '1.12.0',
    'minecraft:geometry': [
      {
        description: {
          identifier: 'geometry.aw_chime',
          texture_width: 128,
          texture_height: 256,
          visible_bounds_width: 6,
          visible_bounds_height: 8,
          visible_bounds_offset: [0, 2, 0],
        },
        bones: [
          {
            name: 'body',
            pivot: [0, 0, 0],
            cubes: [
              box(0, 0, 0, 16, 3, 12, 1),
              box(0, 3, 0, 12, 2, 9, 2),
              box(0, 5, 0, 6, 12, 6, 1),
              box(0, 17, 0, 12, 2, 9, 2),
              box(0, 19, 0, 15, 14, 12, 1),
              box(0, 33, 0, 14, 3, 10, 4),
              box(0, 36, 0, 10, 2, 9, 2),
              box(0, 38, 0, 5, 2, 4, 4),
              box(0, 40, 0, 2, 3, 2, 1),
              box(0, 43, 0, 4, 3, 4, 2),
              box(0, 20, 6.25, 12, 12, 1, 7),
              box(0, 22, 7, 8, 8, 1, 4),
              box(0, 23, 7.5, 6, 6, 1, 2),
            ],
          },
          {
            name: 'lit',
            parent: 'body',
            pivot: [0, 26, 8 * sign],
            cubes: [box(0, 23, 8, 8, 6, 1, 5), box(0, 22, 8, 6, 8, 1, 5), box(0, 24, 9, 4, 4, 1, 6)],
          },
        ],
      },
    ],
  });
  put(rp + 'animations/chime.animation.json', {
    format_version: '1.8.0',
    animations: {
      'animation.aw.chime': {
        loop: true,
        animation_length: 1,
        bones: { lit: { scale: "q.property('aw:pressed') ? 1 : 0" } },
      },
    },
  });
  if (mode === 'a') {
    put(rp + 'sounds/sound_definitions.json', {
      format_version: '1.14.0',
      sound_definitions: {
        'vault.open': {
          category: 'block',
          subtitle: 'subtitles.block.vault.open_shutter',
          sounds: ['sounds/random/orb'],
        },
      },
    });
    put(rp + 'sounds.json', {
      entity_sounds: {
        entities: Object.fromEntries(
          Object.keys(vs).map((k) => [
            'aw:chime_' + k,
            { events: { milk: { sound: 'mob.cow.milk', volume: 1, pitch: 1 } }, volume: 1, pitch: 1 },
          ]),
        ),
      },
    });
  } else {
    put(rp + 'sounds/aw_chime.ogg', readFileSync(new URL('./chime.ogg', import.meta.url)));
    const cue = { category: 'block', subtitle: 'subtitles.aw.chime', sounds: ['sounds/aw_chime'] };
    const names = { 'aw.chime': cue };
    if (!demo) names['vault.open'] = { ...cue, subtitle: 'subtitles.aw.vault' };
    put(rp + 'sounds/sound_definitions.json', { format_version: '1.14.0', sound_definitions: names });
    put(rp + 'texts/languages.json', ['en_US', 'ko_KR']);
    put(
      rp + 'texts/ko_KR.lang',
      Buffer.from(
        'subtitles.aw.chime=종이 울린다\n' +
          (demo ? 'action.interact.aw_ring=종 울리기\n' : 'subtitles.aw.vault=작은 종이 울린다\n'),
      ),
    );
    put(
      rp + 'texts/en_US.lang',
      Buffer.from(
        'subtitles.aw.chime=Bell rings\n' +
          (demo ? 'action.interact.aw_ring=Ring bell\n' : 'subtitles.aw.vault=Chime rings\n'),
      ),
    );
    const entities = demo
      ? {
          'aw:counter_bell': {
            events: { 'vault.open_shutter': { sound: 'aw.chime', volume: 1, pitch: 1 } },
            volume: 1,
            pitch: 1,
          },
        }
      : Object.fromEntries(
          ['route', 'call', 'alt', 'inert', 'overlay', 'pair'].map((k) => [
            'aw:chime_' + k,
            {
              events: {
                [k === 'overlay' ? 'vault.open_shutter' : 'milk']: {
                  sound: k === 'pair' ? 'mob.cow.milk' : 'aw.chime',
                  volume: 1,
                  pitch: 1,
                },
              },
              volume: 1,
              pitch: 1,
            },
          ]),
        );
    put(rp + 'sounds.json', { entity_sounds: { entities } });
  }

  return files;
}

export function writeChime(out, mode = 'demo') {
  const files = chimeFiles(mode);
  if (out.endsWith('.mcaddon')) {
    if (mode !== 'demo') throw Error('Use a fresh folder for lab worlds');
    const parts = {};
    for (const [name, bytes] of files) {
      if (!name.includes('/')) continue;
      parts[name.replace('behavior_packs/chime/', 'BellBP/').replace('resource_packs/chime/', 'BellRP/')] =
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
  if (!process.argv[2]) throw Error('Usage: node chime.mjs <new folder or .mcaddon> [a|b|demo]');
  writeChime(process.argv[2], process.argv[3]);
}
