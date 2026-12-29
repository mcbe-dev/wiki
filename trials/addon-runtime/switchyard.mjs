import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { owlTexture } from './owl-files.mjs';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';

export function switchyardFiles(mode = 'demo') {
  if (!['lab', 'demo'].includes(mode)) throw Error('Choose lab or demo');
  const lab = mode === 'lab',
    files = new Map();
  const id = !lab ? '7dc1c614-c7aa-441f-aac4-5fd62f8bd223' : '8c608a12-e635-4f17-a2db-9cd7b39e5c6b',
    rid = !lab ? '49970b9a-752c-4053-a2ec-b3620ad18896' : '7ae54043-3a26-4778-823e-392d8c8ca12a';
  const version = [1, 0, 0];
  const app = (n, u) => ({
    name: (lab ? 'AW Switchyard ' : 'Sentry Drill ') + n,
    description: 'Sentry reactions',
    uuid: u,
    version,
    min_engine_version: [1, 26, 70],
  });
  const bp = 'behavior_packs/switchyard/',
    rp = 'resource_packs/switchyard/';
  function put(file, data) {
    files.set(file, Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data, null, 2) + '\n'));
  }
  put(bp + 'manifest.json', {
    format_version: 2,
    header: app('B', id),
    modules: lab
      ? [
          { type: 'data', uuid: '614fb028-3d09-4a60-908d-4771a46a1f7a', version },
          {
            type: 'script',
            language: 'javascript',
            uuid: '2263ca11-9770-430c-85fd-003ccb8c54f8',
            version,
            entry: 'scripts/main.js',
          },
        ]
      : [{ type: 'data', uuid: '68cb89a4-a0c2-4bbd-9f54-3993dab113cc', version }],
    dependencies: lab
      ? [
          { module_name: '@minecraft/server', version: '2.12.0' },
          { uuid: rid, version },
        ]
      : [{ uuid: rid, version }],
  });
  put(rp + 'manifest.json', {
    format_version: 2,
    header: app('R', rid),
    modules: [
      {
        type: 'resources',
        uuid: !lab ? '170f7acb-0966-4e32-9075-2434a40900bd' : 'ce6202a3-af60-44ad-92d3-c94267f3e417',
        version,
      },
    ],
  });
  put('world_behavior_packs.json', [{ pack_id: id, version }]);
  put('world_resource_packs.json', [{ pack_id: rid, version }]);
  if (lab)
    put(
      bp + 'scripts/main.js',
      Buffer.from(
        readFileSync(new URL('./switchyard-lab.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n'),
      ),
    );
  const hdr = { format_version: '1.26.70' };
  const physics = {
    'minecraft:physics': { has_collision: true, has_gravity: true },
    'minecraft:collision_box': { width: 0.8, height: 1.6 },
    'minecraft:health': { value: lab ? 100 : 1024, max: lab ? 100 : 1024 },
    'minecraft:knockback_resistance': { value: 1 },
    'minecraft:persistent': {},
  };
  const mat = { default: 'entity_alphatest' };
  function file(name, shape, family, properties = {}, components = {}, events = {}, groups = {}) {
    const identifier = 'aw:' + name;
    put(bp + 'entities/' + name + '.json', {
      ...hdr,
      'minecraft:entity': {
        description: {
          identifier,
          is_summonable: true,
          is_spawnable: false,
          ...(Object.keys(properties).length ? { properties } : {}),
        },
        components: { ...physics, 'minecraft:type_family': { family }, ...components },
        events,
        component_groups: groups,
      },
    });
    put(rp + 'entity/' + name + '.entity.json', {
      format_version: '1.10.0',
      'minecraft:client_entity': {
        description: {
          identifier,
          materials: mat,
          textures: { default: 'textures/switchyard' },
          geometry: { default: 'geometry.aw_' + shape },
          ...(shape === 'mast'
            ? { animations: { turn: 'animation.aw.pivot' }, scripts: { animate: ['turn'] } }
            : {}),
          render_controllers: ['controller.render.default'],
        },
      },
    });
  }

  if (lab) {
    const trials = ['plain', 'again', 'pulse', 'mark', 'near', 'search', 'timer', 'inline', 'delay'];
    const flag = { type: 'bool', default: false, client_sync: true };
    const entries = ['a', 'b', 'p', 'has', 'lock'];
    const props = Object.fromEntries(entries.map((k) => ['aw:' + k, flag]));
    const target = 'target';
    const tagged = (name, subject = 'other') => ({ test: 'has_tag', subject, value: 'aw_' + name });
    const kind = (value, subject = 'other') => ({ test: 'is_family', subject, value });
    const signals = {
      a: tagged('a', target),
      b: tagged('b', target),
      p: kind('player', target),
      has: { test: 'has_target', subject: 'self', value: true },
    };
    const sense = {
      sequence: Object.entries(signals).flatMap(([k, c]) => [
        { filters: c, set_property: { ['aw:' + k]: true } },
        { filters: { none_of: [c] }, set_property: { ['aw:' + k]: false } },
      ]),
    };
    for (const n of trials) {
      const hurt = { priority: 1 };
      if (['again', 'mark'].includes(n))
        hurt.entity_types = [
          {
            filters: n === 'mark' ? tagged('current') : { any_of: [kind('lamp'), kind('player')] },
            reevaluate_description: true,
            cooldown: 0,
            max_dist: 16,
          },
        ];
      const behavior = { 'minecraft:behavior.hurt_by_target': hurt };
      const nearest = {
        priority: 1,
        must_see: false,
        reselect_targets: true,
        scan_interval: 10,
        entity_types: [{ filters: tagged('current'), max_dist: 16, reevaluate_description: n !== 'near' }],
      };
      const components = {
        'minecraft:movement': { value: 0.27 },
        'minecraft:movement.basic': {},
        'minecraft:navigation.walk': { avoid_water: true },
        'minecraft:follow_range': { value: 20 },
        'minecraft:attack': { damage: 2 },
        'minecraft:behavior.look_at_target': {
          priority: 3,
          probability: 1,
          look_distance: 16,
          look_time: { min: 10, max: 10 },
        },
        'minecraft:on_target_acquired': { event: 'aw:found', target: 'self' },
        'minecraft:on_target_escape': { event: 'aw:lost', target: 'self' },
        ...(['pulse', 'timer', 'inline', 'delay'].includes(n)
          ? {}
          : ['near', 'search', 'fixed'].includes(n)
            ? { 'minecraft:behavior.nearest_attackable_target': nearest }
            : behavior),
      };
      const groups = {
        'aw:live': {
          'minecraft:behavior.melee_attack': { priority: 2, speed_multiplier: 1, track_target: true },
        },
      };
      const events = {
        'aw:found': { set_property: { 'aw:lock': true } },
        'aw:lost': { set_property: { 'aw:lock': false } },
        'aw:sense': sense,
        'aw:go': { add: { component_groups: ['aw:live'] } },
      };
      if (['pulse', 'timer', 'inline', 'delay'].includes(n)) {
        groups['aw:react'] = behavior;
        events['aw:join'] = { add: { component_groups: ['aw:react'] } };
        events['aw:leave'] = { remove: { component_groups: ['aw:react'] } };
      }
      if (['timer', 'inline', 'delay'].includes(n)) {
        components['minecraft:damage_sensor'] = {
          triggers: [{ cause: 'entity_attack', on_damage: { event: 'aw:leave', target: 'self' } }],
        };
        events['minecraft:entity_spawned'] = { add: { component_groups: ['aw:react'] } };
        if (n === 'inline')
          events['aw:leave'] = {
            sequence: [
              { remove: { component_groups: ['aw:react'] } },
              { add: { component_groups: ['aw:react'] } },
            ],
          };
        else {
          groups['aw:wait'] = {
            'minecraft:timer': {
              time: { min: n === 'delay' ? 0.4 : 0.1, max: n === 'delay' ? 0.4 : 0.1 },
              looping: false,
              time_down_event: { event: 'aw:join', target: 'self' },
            },
          };
          events['aw:leave'] = {
            remove: { component_groups: ['aw:react'] },
            add: { component_groups: ['aw:wait'] },
          };
          events['aw:join'] = {
            remove: { component_groups: ['aw:wait'] },
            add: { component_groups: ['aw:react'] },
          };
        }
      }
      file('sentry_' + n, 'mast', ['watchman', 'mob'], props, components, events, groups);
    }
    file('lamp_a', 'west', ['lamp', 'mob']);
    file('lamp_b', 'east', ['lamp', 'mob']);
  } else {
    const tracking = { 'minecraft:behavior.hurt_by_target': { priority: 1 } };
    const react = { add: { component_groups: ['aw:react'] } };
    const response = {
      'minecraft:entity_spawned': react,
      'aw:reconsider': { sequence: [{ remove: { component_groups: ['aw:react'] } }, react] },
    };
    const sensor = (name) => ({
      'minecraft:damage_sensor': {
        triggers: [
          {
            cause: 'entity_attack',
            on_damage: { event: 'aw:' + name, target: 'self' },
          },
        ],
      },
    });
    const move = {
      'minecraft:movement': { value: 0.27 },
      'minecraft:movement.basic': {},
      'minecraft:navigation.walk': { avoid_water: true },
      'minecraft:follow_range': { value: 20 },
      'minecraft:attack': { damage: 2 },
      'minecraft:behavior.melee_attack': { priority: 2, speed_multiplier: 1, track_target: true },
    };
    const family = ['aw_drill', 'aw_sentry', 'mob'];
    file('sentinel_first', 'mast', family, {}, { ...move, ...tracking });
    file('sentinel_last', 'mast', family, {}, { ...move, ...sensor('reconsider') }, response, {
      'aw:react': tracking,
    });
    for (const [name, shape] of [
      ['orange', 'west'],
      ['cyan', 'east'],
    ]) {
      file('striker_' + name, shape, ['aw_drill', 'mob'], {}, {});
    }
    const fn = (name, lines) =>
      put(bp + 'functions/switchyard/' + name + '.mcfunction', Buffer.from(lines.join('\n') + '\n'));
    const clear = 'kill @e[family=aw_drill,r=24]';
    fn('clear', [clear]);
    for (const n of ['first', 'last'])
      fn(n, [
        clear,
        'summon aw:striker_orange ~-4 ~ ~8.4 0 0',
        'summon aw:striker_cyan ~4 ~ ~8.4 0 0',
        'summon aw:sentinel_' + n + ' ~ ~ ~6 0 0',
      ]);
    for (const n of ['orange', 'cyan'])
      fn(n, [
        'damage @e[family=aw_sentry,r=24,c=1] 1 entity_attack entity @e[type=aw:striker_' + n + ',r=24,c=1]',
      ]);
  }
  put(rp + 'textures/switchyard.png', owlTexture());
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
  const plate = (color) => [
    box(0, 0, 0, 13, 2, 13, 1),
    box(0, 2, 0, 11, 2, 11, 3),
    box(0, 4, 0, 4, 10, 4, 1),
    box(0, 14, 0, 12, 2, 12, 1),
    box(0, 16, 0, 10, 9, 10, color),
    box(0, 25, 0, 13, 2, 13, 1),
    box(0, 27, 0, 9, 2, 9, color),
    box(0, 29, 0, 3, 1, 3, 6),
  ];
  const lamps = ['west', 'east'].map((id, i) => ({
    description: {
      identifier: 'geometry.aw_' + id,
      texture_width: 128,
      texture_height: 256,
      visible_bounds_width: 4,
      visible_bounds_height: 4,
      visible_bounds_offset: [0, 1, 0],
    },
    bones: [{ name: 'lamp', pivot: [0, 0, 0], cubes: plate(i ? 5 : 4) }],
  }));
  put(rp + 'models/entity/switchyard.geo.json', {
    format_version: '1.12.0',
    'minecraft:geometry': [
      ...lamps,
      {
        description: {
          identifier: 'geometry.aw_mast',
          texture_width: 128,
          texture_height: 256,
          visible_bounds_width: 5,
          visible_bounds_height: 4,
          visible_bounds_offset: [0, 1, 0],
        },
        bones: [
          { name: 'stand', pivot: [0, 0, 0], cubes: plate(0).slice(0, 4) },
          {
            name: 'pin',
            parent: 'stand',
            pivot: [0, 18, 0],
            cubes: [box(0, 16, 0, 12, 8, 12, 7), box(0, 19, -9, 5, 4, 8, 2), box(0, 21, -14, 2, 2, 4, 6)],
          },
          ...(!lab
            ? []
            : [
                { name: 'a', parent: 'stand', pivot: [0, 25, 0], cubes: [box(0, 25, 0, 10, 3, 10, 4)] },
                { name: 'b', parent: 'stand', pivot: [0, 25, 0], cubes: [box(0, 25, 0, 10, 3, 10, 5)] },
                { name: 'p', parent: 'stand', pivot: [0, 25, 0], cubes: [box(0, 25, 0, 10, 3, 10, 6)] },
              ]),
        ],
      },
    ],
  });
  put(rp + 'animations/pivot.animation.json', {
    format_version: '1.8.0',
    animations: {
      'animation.aw.pivot': {
        loop: true,
        animation_length: 1,
        bones: {
          pin: { rotation: [0, 'q.has_target ? q.target_y_rotation : 0', 0] },
          ...Object.fromEntries(
            (lab ? ['a', 'b', 'p'] : []).map((k) => [k, { scale: "q.property('aw:" + k + "') ? 1 : 0" }]),
          ),
        },
      },
    },
  });
  return files;
}

export function writeSwitchyard(out, mode = 'demo') {
  const files = switchyardFiles(mode);
  if (out.endsWith('.mcaddon')) {
    if (mode !== 'demo') throw Error('Use a fresh folder for lab worlds');
    const parts = {};
    for (const [name, bytes] of files) {
      if (!name.includes('/')) continue;
      parts[
        name
          .replace('behavior_packs/switchyard/', 'SentryBP/')
          .replace('resource_packs/switchyard/', 'SentryRP/')
      ] = bytes;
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
  if (!process.argv[2]) throw Error('Usage: node switchyard.mjs <new folder or .mcaddon> [lab|demo]');
  writeSwitchyard(process.argv[2], process.argv[3]);
}
