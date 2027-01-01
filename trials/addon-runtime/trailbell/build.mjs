import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { zipSync } from 'fflate';
import { visuals } from './art.mjs';
import { colors } from './guide.js';

const [out, mode = 'demo'] = process.argv.slice(2);
if (!out || !['demo', 'lab', 'survey'].includes(mode)) throw Error('Use NEW_DIRECTORY [demo|lab|survey]');
const survey = mode === 'survey';
const lab = mode !== 'demo';
const name = survey ? 'TrailbellSurvey' : lab ? 'TrailbellLab' : 'Trailbell';
const version = [1, 0, 0];
const uuid = index => 'af825c8a-c0eb-43da-a19d-d1bd761171' + (survey ? '1' : lab ? '2' : '3') + index;
const header = (role, index) => ({
  name: name + ' ' + role, uuid: uuid(index), version, min_engine_version: [1, 26, 70],
  description: lab ? 'Disposable test worlds only.' : 'Tap a floor to place a guide, then point it to a new destination.',
});
const bp = {
  'manifest.json': {
    format_version: 2, header: header('BP', 0),
    modules: [
      { type: 'data', uuid: uuid(1), version },
      { type: 'script', language: 'javascript', entry: 'scripts/main.js', uuid: uuid(2), version },
    ],
    dependencies: [{ uuid: uuid(3), version }, { module_name: '@minecraft/server', version: '2.12.0' }],
  },
};
const rp = {
  'manifest.json': {
    format_version: 2, header: header('RP', 3), modules: [{ type: 'resources', uuid: uuid(4), version }],
  },
};
const source = file => readFileSync(new URL(file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');
const entity = (key, marker, family, groups = {}, events = {}, extra = {}) => {
  const identifier = 'trailbell:' + key;
  bp['entities/' + key + '.json'] = {
    format_version: '1.26.70',
    'minecraft:entity': {
      description: { identifier, is_spawnable: false, is_summonable: true },
      components: {
        'minecraft:type_family': { family: [family] },
        'minecraft:collision_box': marker ? { width: 0.1, height: 0.4 } : { width: 0.65, height: 0.92 },
        'minecraft:physics': { has_collision: !marker, has_gravity: !marker },
        'minecraft:health': { value: 12, max: 12 },
        // 1.26.70 uses opt-in pushable_by_entity / pushable_by_block.
        'minecraft:transient': {},
        ...(marker ? {
          'minecraft:damage_sensor': { triggers: [{ cause: 'all', deals_damage: 'no' }] },
        } : {
          'minecraft:movement': { value: 0.22 },
          'minecraft:movement.basic': {},
          'minecraft:navigation.walk': { avoid_water: true, can_path_over_water: false },
          'minecraft:jump.static': {},
          'minecraft:follow_range': { value: 32, max: 32 },
        }),
        ...extra,
      },
      component_groups: groups, events,
    },
  };
  if (survey) {
    rp['entity/' + key + '.entity.json'] = {
      format_version: '1.26.0',
      'minecraft:client_entity': { description: {
        identifier, materials: { default: 'entity_alphatest' },
        textures: { default: 'textures/blocks/' + (marker ? 'gold_block' : 'lapis_block') },
        geometry: { default: 'geometry.trailbell.survey' },
        render_controllers: ['controller.render.default'],
      } },
    };
  }
};

const filter = (index, subject) => ({ test: 'is_family', subject, value: 'trailbell_pin' + index });
const leader = (index, subject) => ({
  'minecraft:behavior.follow_target_leader': {
    priority: 1, follow_distance: 0.5, within_radius: 32, speed_multiplier: 1,
    leader_filters: filter(index, subject), search_cooldown: 4, always_look_for_leader: true,
  },
});
if (survey) {
  bp['scripts/main.js'] = source('survey.js');
  rp['models/entity/survey.geo.json'] = {
    format_version: '1.16.0',
    'minecraft:geometry': [{
      description: { identifier: 'geometry.trailbell.survey', texture_width: 16, texture_height: 16 },
      bones: [{ name: 'body', pivot: [0, 0, 0], cubes: [{ origin: [-2, 0, -2], size: [4, 8, 4], uv: [0, 0] }] }],
    }],
  };
  const mob = (index, subject) => ({
    'minecraft:behavior.follow_mob': {
      priority: 1, search_range: 32, speed_multiplier: 1, stop_distance: 0.5, filters: filter(index, subject),
    },
  });
  const seek = index => ({
    'minecraft:behavior.nearest_attackable_target': {
      priority: 1, within_radius: 32, must_see: false, must_reach: false, scan_interval: 4,
      entity_types: [{ filters: filter(index, 'other'), max_dist: 32 }],
    },
  });
  const groups = [
    leader(0, 'other'), leader(1, 'self'), mob(2, 'other'), mob(3, 'self'),
    { ...seek(4), 'minecraft:behavior.move_towards_target': { priority: 2, speed_multiplier: 1, within_radius: 0 } },
    { ...seek(5), 'minecraft:attack': { damage: 1 },
      'minecraft:behavior.melee_attack': { priority: 2, speed_multiplier: 1, track_target: true } },
  ];
  groups.forEach((group, i) => {
    entity('probe' + i, false, 'trailbell_probe', {}, {}, group);
    entity('pin' + i, true, 'trailbell_pin' + i);
  });
}

const chase = family => ({
  'minecraft:behavior.follow_mob': {
    priority: 1, search_range: 32, speed_multiplier: 1, stop_distance: 0.5,
    filters: { test: 'is_family', subject: 'other', value: family },
  },
});

if (!survey) {
  bp['scripts/main.js'] = source('main.js') + (lab ? "\nimport './lab.js';\n" : '');
  bp['scripts/guide.js'] = source('guide.js');
  if (lab) bp['scripts/lab.js'] = source('lab.js');
  visuals(rp, colors);
  for (const [i, color] of colors.entries()) {
    const family = 'trailbell_' + color + '_pin';
    const flag = color + '_pin';
    const expiry = {
      'minecraft:timer': { time: { min: 45, max: 45 }, looping: false, time_down_event: { event: 'trailbell:retire', target: 'self' } },
    };
    const retire = { 'trailbell:retire': { add: { component_groups: ['trailbell:gone'] } } };
    const gone = { 'trailbell:gone': { 'minecraft:instant_despawn': {} } };
    entity(flag, true, family, gone, retire, expiry);
    entity(color + '_guide', false, 'trailbell_guide', {
      ...gone,
      'trailbell:travel': { ...chase(family), 'minecraft:movement': { value: 0.22 } },
      'trailbell:rest': { 'minecraft:movement': { value: 0 } },
    }, {
      ...retire,
      'trailbell:walk': {
        remove: { component_groups: ['trailbell:rest'] }, add: { component_groups: ['trailbell:travel'] },
      },
      'trailbell:hold': {
        remove: { component_groups: ['trailbell:travel'] }, add: { component_groups: ['trailbell:rest'] },
      },
    });
    const identifier = 'trailbell:' + color;
    bp['items/' + color + '.json'] = {
      format_version: '1.26.70',
      'minecraft:item': {
        description: { identifier, menu_category: { category: 'equipment' } },
        components: {
          'minecraft:icon': 'trailbell_' + color, 'minecraft:max_stack_size': 1,
          'minecraft:display_name': { value: 'trailbell.' + color }, 'minecraft:interact_button': true,
        },
      },
    };
    const ingredients = [{ item: 'minecraft:stick' }, { item: i ? 'minecraft:prismarine_shard' : 'minecraft:copper_ingot' }];
    bp['recipes/' + color + '.json'] = {
      format_version: '1.26.70',
      'minecraft:recipe_shapeless': {
        description: { identifier }, tags: ['crafting_table'],
        ingredients, unlock: [ingredients[1]], result: { item: identifier, count: 1 },
      },
    };
  }
  const phrases = {
    amber: ['Amber Trailbell', '호박빛 길잡이 종'],
    tide: ['Tide Trailbell', '물빛 길잡이 종'],
    placed: ['Guide ready. Use the bell on a destination.', '길잡이가 왔어요. 목적지 바닥에 종을 쓰세요.'],
    go: ['Walking to the flag', '깃발을 향해 이동합니다'],
    changed: ['Destination changed', '목적지를 바꿨어요'],
    arrived: ['Arrived', '도착했어요'],
    cancelled: ['Stopped. Sneak and use again to dismiss.', '멈췄어요. 웅크려 다시 쓰면 돌아갑니다.'],
    packed: ['Guide dismissed', '길잡이를 돌려보냈어요'],
    blocked: ['Choose clear space above a floor', '바닥 위 두 칸이 비어 있는 곳을 고르세요'],
    top: ['Use the bell on the top face of a block', '블록 윗면에 종을 쓰세요'],
    busy: ['Another player is using this color', '다른 플레이어가 이 색을 사용 중입니다'],
    far: ['Choose a destination within 20 blocks of the guide', '길잡이에서 20블록 이내를 고르세요'],
    lost: ['Flag lost. Choose a new destination.', '깃발이 사라졌어요. 목적지를 다시 고르세요.'],
    stalled: ['No progress. Choose a closer stop.', '이동이 멈췄어요. 더 가까운 곳을 고르세요.'],
    none: ['Use the bell on the floor to call a guide', '바닥에 종을 써서 길잡이를 부르세요'],
  };
  const languages = ['en_US', 'ko_KR'];
  rp['texts/languages.json'] = languages;
  languages.forEach((lang, i) => {
    rp['texts/' + lang + '.lang'] = Object.entries(phrases)
      .map(([key, words]) => 'trailbell.' + key + '=' + words[i]).join('\n') + '\n';
  });
}
if (mode === 'lab') {
  // Only the three laboratory controls exercise abort_navigation_on_stop.
  for (const [i, flag] of [undefined, true, false].entries()) {
    const family = 'trailbell_brake_' + i;
    const ai = chase(family);
    if (flag !== undefined) ai['minecraft:behavior.follow_mob'].abort_navigation_on_stop = flag;
    for (const [key, pin] of [['brake', false], ['goal', true]]) {
      const id = key + i;
      entity(id, pin, pin ? family : 'trailbell_test', {}, {}, pin ? {} : ai);
      const skin = structuredClone(rp['entity/amber_' + (pin ? 'pin' : 'guide') + '.entity.json']);
      skin['minecraft:client_entity'].description.identifier = 'trailbell:' + id;
      rp['entity/' + id + '.entity.json'] = skin;
    }
  }
}

const zip = files => zipSync(files, { level: 9, mtime: new Date(2026, 0, 1) });
const archive = {};
mkdirSync(dirname(out), { recursive: true });
mkdirSync(out);
for (const [kind, tag, files] of [['behavior_packs', 'BP', bp], ['resource_packs', 'RP', rp]]) {
  const header = files['manifest.json'].header;
  const pack = {};
  for (const [file, content] of Object.entries(files)) {
    const target = join(out, kind, name + tag, file);
    const bytes = Buffer.isBuffer(content) ? content : Buffer.from(typeof content === 'string' ? content : JSON.stringify(content, null, 2));
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes);
    pack[file] = bytes;
  }
  writeFileSync(join(out, 'world_' + kind + '.json'), JSON.stringify([{ pack_id: header.uuid, version }]));
  archive[name + tag + '.mcpack'] = zip(pack);
}
if (!lab) writeFileSync(join(out, name + '.mcaddon'), zip(archive));
