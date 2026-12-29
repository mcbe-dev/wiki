import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { owlTexture } from './owl-files.mjs';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';

export function pactFiles(mode = 'demo') {
  if (!['lab', 'demo', 'timing', 'hold'].includes(mode)) throw Error('Choose lab, demo, timing or hold');
  const lab = mode === 'lab',
    hold = mode === 'hold',
    timing = mode === 'timing' || hold,
    files = new Map();
  const id = hold
      ? 'e3c1a552-d135-4807-a862-d5297df6955f'
      : timing
        ? '9a53eb59-b329-4e4a-943e-c42e02c763b0'
        : !lab
          ? '9abbed0f-fe14-42e1-9723-096ea9bdf9a2'
          : '439cb1e8-0976-4739-9190-f73a57a0929f',
    rid = hold
      ? 'ac48566a-67ea-441d-acbf-4a4df5113a84'
      : timing
        ? '99a44d4f-34c9-470b-ba0f-f01d5de33545'
        : !lab
          ? 'bee2b826-e9f4-4a62-a748-43757f44258a'
          : 'ceb4c0ac-98f9-4071-a26f-e0d6bf743090';
  const version = [1, 0, 0];
  const app = (n, u) => ({
    name: (lab || timing ? 'AW Pact ' : 'Pact Drill ') + n,
    description: 'Matching factions',
    uuid: u,
    version,
    min_engine_version: [1, 26, 70],
  });
  const bp = 'behavior_packs/pact/',
    rp = 'resource_packs/pact/';
  function put(file, data) {
    files.set(file, Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data, null, 2) + '\n'));
  }
  put(bp + 'manifest.json', {
    format_version: 2,
    header: app('B', id),
    modules:
      lab || timing
        ? [
            {
              type: 'data',
              uuid: hold
                ? '4c82cbab-dd9b-4bc0-aaba-d9f4913bb5c7'
                : timing
                  ? 'b603f358-208d-4f6e-9315-e1c1becbffed'
                  : '9511ca84-482e-465f-a63d-c5a22ef5dceb',
              version,
            },
            {
              type: 'script',
              language: 'javascript',
              uuid: hold
                ? '67895ad9-646e-46ac-a549-daf6e643a73a'
                : timing
                  ? '23fb0ec3-d283-4fa4-9156-4a3dd885f0c7'
                  : '9e65818d-e2e8-465b-8ba6-a9aadd5b4f6f',
              version,
              entry: 'scripts/main.js',
            },
          ]
        : [{ type: 'data', uuid: 'c4d30689-aa64-430f-b210-afe345820a50', version }],
    dependencies:
      lab || timing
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
        uuid: hold
          ? 'ecc32290-f230-4005-85ef-a488361fe985'
          : timing
            ? '744a78ae-a8a5-454d-8693-1ecdcf701ef8'
            : !lab
              ? '6e0c13a8-7e22-4108-a6f5-62ab66bdbbfd'
              : '02016ff0-83b6-402d-b795-b8fe13b104c9',
        version,
      },
    ],
  });
  put('world_behavior_packs.json', [{ pack_id: id, version }]);
  put('world_resource_packs.json', [{ pack_id: rid, version }]);
  if (lab || timing)
    put(
      bp + 'scripts/main.js',
      Buffer.from(
        readFileSync(
          new URL(hold ? './pact-hold.js' : timing ? './pact-timing.js' : './pact-lab.js', import.meta.url),
          'utf8',
        ).replace(/\r\n/g, '\n'),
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
          textures: { default: 'textures/pact' },
          geometry: { default: 'geometry.aw_' + shape },
          ...(!!properties['aw:focus']
            ? { animations: { turn: 'animation.aw.pact' }, scripts: { animate: ['turn'] } }
            : {}),
          render_controllers: ['controller.render.default'],
        },
      },
    });
  }

  for (const [id, name, rival] of [
    ['a', 'amber', 'aw_blue'],
    ['b', 'blue', 'aw_amber'],
  ]) {
    const neg = (c) => ({ none_of: [c] });
    const all = (...c) => ({ all_of: c });
    const family = (value, subject) => ({ test: 'is_family', subject, value });
    const bool = (name, subject = 'self', value = true) => ({
      test: 'bool_property',
      subject,
      domain: 'aw:' + name,
      value,
    });
    const has = { test: 'has_target', subject: 'self', value: true };
    const target = (subject) => ({ test: 'is_target', subject, value: true });
    const match = (subject) => family(rival, subject);
    const ready = all(has, match('target'));
    const mirror = (key) => all(match(key), neg(all(bool('focus'), bool('focus', key))));
    if (lab) {
      const tests = {
        open: null,
        closed: match('damager'),
        other: match('other'),
        has: all(match('damager'), neg(has)),
        family: all(match('damager'), neg(ready)),
        exact: all(match('damager'), neg(target('damager'))),
        actor: all(match('other'), neg(target('other'))),
        focus: all(match('damager'), neg(bool('focus'))),
        mirror: mirror('damager'),
        twin: mirror('other'),
        acquired: all(match('damager'), neg(bool('target'))),
        direct: all(match('other'), neg(all(bool('lock'), bool('lock', 'other')))),
        flag: all(match('damager'), neg(all(bool('lock'), bool('lock', 'damager')))),
      };
      const props = Object.fromEntries(
        ['lock', 'target', 'other', 'focus', 'valid'].map((k) => [
          'aw:' + k,
          { type: 'bool', default: false, client_sync: true },
        ]),
      );
      const set = (k, v) => ({ set_property: { ['aw:' + k]: v } });
      const events = {
        'aw:gain': {
          sequence: [
            set('lock', true),
            { filters: match('target'), ...set('target', true) },
            { filters: match('other'), ...set('other', true) },
          ],
        },
        'aw:lose': { set_property: { 'aw:lock': false, 'aw:target': false, 'aw:other': false } },
        'aw:lit': set('focus', true),
        'aw:off': set('focus', false),
        'aw:on': set('valid', true),
        'aw:out': set('valid', false),
        'aw:move': { add: { component_groups: ['aw:melee'] } },
        'aw:blocked': {},
      };
      const groups = {
        'aw:melee': {
          'minecraft:behavior.melee_attack': { priority: 2, speed_multiplier: 1, track_target: true },
        },
      };
      for (const [k, f] of Object.entries(tests)) {
        if (!f) {
          events['aw:' + k] = {};
          continue;
        }
        const key = 'aw:case_' + k;
        groups[key] = {
          'minecraft:damage_sensor': {
            triggers: [
              {
                cause: 'entity_attack',
                on_damage: { filters: f, event: 'aw:blocked', target: 'self' },
                deals_damage: 'no',
              },
            ],
          },
        };
        events['aw:' + k] = { add: { component_groups: [key] } };
      }
      const main = {
        'minecraft:movement': { value: 0.25 },
        'minecraft:movement.basic': {},
        'minecraft:navigation.walk': { avoid_water: true },
        'minecraft:follow_range': { value: 20 },
        'minecraft:attack': { damage: 2 },
        'minecraft:behavior.nearest_attackable_target': {
          priority: 1,
          must_see: false,
          scan_interval: 10,
          reselect_targets: true,
          entity_types: [
            {
              filters: { test: 'has_tag', subject: 'other', value: 'pact_for_' + id },
              reevaluate_description: true,
              max_dist: 16,
            },
          ],
        },
        'minecraft:on_target_acquired': { target: 'self', event: 'aw:gain' },
        'minecraft:on_target_escape': { target: 'self', event: 'aw:lose' },
        'minecraft:environment_sensor': {
          triggers: [
            { filters: all(bool('focus', 'self', false), ready), event: 'aw:lit' },
            { filters: all(bool('focus'), neg(ready)), event: 'aw:off' },
            { filters: all(bool('valid', 'self', false), has), event: 'aw:on' },
            { filters: all(bool('valid'), neg(has)), event: 'aw:out' },
          ],
        },
      };
      file('pact_' + name, 'pact_' + name, ['aw_pact', 'aw_' + name, 'mob'], props, main, events, groups);
    } else {
      const running = (subject) => ({ test: 'has_tag', subject, operator: '!=', value: 'pact_hold' });
      const sides = all(
        bool('focus'),
        bool('focus', 'damager'),
        ...(mode === 'timing' ? [] : [running('self'), running('damager')]),
      );
      const stats = { type: 'int', range: [0, 2], default: 0, client_sync: true };
      const show = (n) => ({ set_property: { 'aw:notice': n } });
      const on = (filter) => ({ filters: filter, event: 'aw:lit' });
      const filters = [
        on(all(bool('focus', 'self', false), ready)),
        { filters: all(bool('focus'), neg(ready)), event: 'aw:off' },
      ];
      const deny = all(match('damager'), neg(sides));
      const allow = all(match('damager'), sides);
      const sensor = {
        triggers: [
          {
            cause: 'entity_attack',
            on_damage: { filters: deny, event: 'aw:block', target: 'self' },
            deals_damage: 'no',
          },
          {
            cause: 'entity_attack',
            on_damage: { filters: allow, event: 'aw:hit', target: 'self' },
            deals_damage: 'yes',
          },
        ],
      };
      const props = { 'aw:focus': { type: 'bool', default: false, client_sync: true }, 'aw:notice': stats };
      const events = {
        'aw:lit': { set_property: { 'aw:focus': true } },
        'aw:off': { set_property: { 'aw:focus': false } },
        'aw:block': show(1),
        'aw:hit': show(2),
        'aw:clear': show(0),
        'aw:go': { add: { component_groups: ['aw:melee'] } },
      };
      const groups = {
        'aw:melee': {
          'minecraft:behavior.melee_attack': { priority: 2, speed_multiplier: 1, track_target: true },
        },
      };
      const main = {
        'minecraft:movement': { value: 0.25 },
        'minecraft:movement.basic': {},
        'minecraft:navigation.walk': { avoid_water: true },
        'minecraft:follow_range': { value: 20 },
        'minecraft:attack': { damage: 2 },
        'minecraft:behavior.nearest_attackable_target': {
          priority: 1,
          must_see: false,
          scan_interval: 10,
          reselect_targets: true,
          entity_types: [
            {
              filters: { test: 'has_tag', subject: 'other', value: 'pact_for_' + id },
              reevaluate_description: true,
              max_dist: 16,
            },
          ],
        },
        'minecraft:environment_sensor': { triggers: filters },
        'minecraft:damage_sensor': sensor,
      };
      file(
        'pact_' + name,
        'pact_' + name,
        ['aw_pact', 'aw_unit', 'aw_' + name, 'mob'],
        props,
        main,
        events,
        groups,
      );
    }
  }
  file('pact_neutral', 'pact_white', ['aw_pact', 'aw_white', 'mob']);
  if (lab) file('pact_decoy', 'pact_blue', ['aw_pact', 'aw_blue', 'mob']);
  else {
    const fn = (name, cmds) =>
      put(bp + 'functions/pact/' + name + '.mcfunction', Buffer.from(cmds.join('\n') + '\n'));
    const clear = 'kill @e[family=aw_pact,r=24]';
    const id = (s) => '@e[type=aw:pact_' + s + ',r=24,c=1]';
    const tag = (who, n) => 'tag ' + id(who) + ' add pact_for_' + n;
    const clearNotices = 'event entity @e[family=aw_unit,r=24] aw:clear';
    const reset = [
      'tag @e[family=aw_pact,r=24,tag=pact_for_a] remove pact_for_a',
      'tag @e[family=aw_pact,r=24,tag=pact_for_b] remove pact_for_b',
      clearNotices,
    ];
    fn('clear', [clear]);
    fn('start', [
      clear,
      'summon aw:pact_amber ~-3 ~ ~6 0 0',
      'summon aw:pact_blue ~3 ~ ~6 0 0',
      'summon aw:pact_neutral ~ ~ ~10 0 0',
      tag('blue', 'a'),
      tag('neutral', 'b'),
    ]);
    fn('one', [...reset, tag('blue', 'a'), tag('neutral', 'b')]);
    fn('both', [...reset, tag('blue', 'a'), tag('amber', 'b')]);
    fn('none', reset);
    if (mode !== 'timing') {
      fn('hold', ['tag @e[family=aw_unit,r=24] add pact_hold', clearNotices]);
      fn('resume', ['tag @e[family=aw_unit,r=24] remove pact_hold', clearNotices]);
    }
    fn('test', [
      'damage ' + id('amber') + ' 2 entity_attack entity ' + id('blue'),
      'damage ' + id('blue') + ' 2 entity_attack entity ' + id('amber'),
    ]);
    fn('melee', ['event entity ' + id('amber') + ' aw:go']);
  }
  put(rp + 'textures/pact.png', owlTexture());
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

  const shapes = ['amber', 'blue', 'white'].map((name, i) => {
    const tint = [4, 5, 0][i];
    const shell = [
      box(0, 0, 0, 12, 2, 10, 1),
      box(0, 2, 0, 10, 3, 8, tint),
      box(0, 5, 0, 6, 9, 6, 7),
      box(0, 13, 0, 12, 8, 10, 1),
      box(0, 15, 0, 13, 3, 11, tint),
      box(0, 21, 0, 9, 2, 8, tint),
      box(0, 16, -6, 5, 2, 2, 6),
      box(-5, 21, 0, 2, 4, 3, 3),
      box(5, 21, 0, 2, 4, 3, 3),
    ];
    return {
      description: {
        identifier: 'geometry.aw_pact_' + name,
        texture_width: 128,
        texture_height: 256,
        visible_bounds_width: 4,
        visible_bounds_height: 5,
        visible_bounds_offset: [0, 1, 0],
      },
      bones: [
        { name: 'shell', pivot: [0, 0, 0], cubes: shell },
        ...(i === 2
          ? []
          : [
              ...(lab
                ? [
                    {
                      name: 'light',
                      parent: 'shell',
                      pivot: [0, 25, 0],
                      cubes: [box(0, 24, 0, 4, 4, 4, 6), box(0, 25, 0, 8, 2, 8, tint)],
                    },
                  ]
                : [
                    {
                      name: 'light',
                      parent: 'shell',
                      pivot: [0, 25, 0],
                      cubes: [
                        box(0, 25, 0, 3, 6, 3, 6),
                        box(0, 31, 0, 8, 2, 8, tint),
                        box(0, 33, 0, 4, 2, 4, 6),
                      ],
                    },
                    ...(!lab
                      ? [
                          {
                            name: 'blocked',
                            parent: 'shell',
                            pivot: [0, 39, 0],
                            cubes: [
                              { ...box(0, 37, 0, 16, 4, 2, 4), pivot: [0, 39, 0], rotation: [0, 0, 45] },
                              { ...box(0, 37, 0, 16, 4, 2, 4), pivot: [0, 39, 0], rotation: [0, 0, -45] },
                            ],
                          },
                          {
                            name: 'passed',
                            parent: 'shell',
                            pivot: [0, 39, 0],
                            cubes: [
                              box(0, 37, 0, 14, 4, 3, 5),
                              box(0, 32, 0, 4, 14, 3, 5),
                              box(0, 38, 0, 2, 2, 4, 6),
                            ],
                          },
                        ]
                      : []),
                  ]),
            ]),
      ],
    };
  });
  put(rp + 'models/entity/pact.geo.json', { format_version: '1.12.0', 'minecraft:geometry': shapes });
  put(rp + 'animations/pact.animation.json', {
    format_version: '1.8.0',
    animations: {
      'animation.aw.pact': {
        loop: true,
        animation_length: 1,
        bones: {
          light: { scale: "q.property('aw:focus') ? 1 : 0" },
          ...(!lab
            ? {
                blocked: { scale: "q.property('aw:notice') == 1 ? 1 : 0" },
                passed: { scale: "q.property('aw:notice') == 2 ? 1 : 0" },
              }
            : {}),
        },
      },
    },
  });
  return files;
}

export function writePact(out, mode = 'demo') {
  const files = pactFiles(mode);
  if (out.endsWith('.mcaddon')) {
    if (mode !== 'demo') throw Error('Use a fresh folder for lab worlds');
    const parts = {};
    for (const [name, bytes] of files) {
      if (!name.includes('/')) continue;
      parts[name.replace('behavior_packs/pact/', 'PactBP/').replace('resource_packs/pact/', 'PactRP/')] =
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
  if (!process.argv[2]) throw Error('Usage: node pact.mjs <new folder or .mcaddon> [lab|demo|timing|hold]');
  writePact(process.argv[2], process.argv[3]);
}
