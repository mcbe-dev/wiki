import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';

const [out, mode = 'demo'] = process.argv.slice(2);
if (!out || !['demo', 'pair', 'lab', 'locale', 'separate'].includes(mode)) throw Error('Use NEW_DIRECTORY [demo|pair|lab|locale|separate]');
const separate = mode === 'separate';
const locale = mode === 'locale';
const lab = mode === 'lab' || locale;
const name = lab ? 'RouteBadgeLab' : 'RouteBadge';
const id = i => '6ac3c0ea-60b2-4dda-a8bb-e299281203' + (locale ? '2' : lab ? '1' : '0') + i;
const version = [1, 0, 0];
const json = x => Buffer.from(JSON.stringify(x, null, 2));
const put = (path, data) => {
  const target = join(out, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, data);
};
if (mode === 'demo') {
  mkdirSync(dirname(out), { recursive: true });
  mkdirSync(out);
  put('world_behavior_packs.json', '[]');
} else {
  const builder = fileURLToPath(new URL('../signalbox/build.mjs', import.meta.url));
  execFileSync(process.execPath, [builder, out, lab ? 'lab' : 'demo']);
}
const files = {
  'manifest.json': json({
    format_version: 2, header: {
      name, uuid: id(0), version, min_engine_version: [1, 26, 70],
      description: '1.26.71.1 Classic UI compatibility test. May break on update.',
    },
    modules: [{ type: 'resources', uuid: id(1), version }],
  }),
  ...(separate ? { 'ui/_ui_defs.json': json({ ui_defs: ['ui/routebadge.json'] }) } : {}),
  [separate ? 'ui/routebadge.json' : 'ui/data_driven_container_screen.json']: json(JSON.parse(readFileSync(new URL('routebadge.json', import.meta.url), 'utf8'))),
  'texts/languages.json': json(['en_US', 'ko_KR']),
  'texts/en_US.lang': Buffer.from('routebadge.hint=Power  1 <-> 9\n'),
  'texts/ko_KR.lang': Buffer.from('routebadge.hint=전력  1 <-> 9\n'),
};
if (lab) {
  // A distinct, test-only BP. The extra block deliberately shares a title with the relay.
  const bp = 'behavior_packs/SignalboxLab/';
  const get = path => JSON.parse(readFileSync(join(out, bp, path), 'utf8'));
  const manifest = get('manifest.json');
  manifest.header.name = 'RouteBadge fixture';
  manifest.header.uuid = id(2);
  manifest.modules.forEach((m, i) => { m.uuid = id(i + 3); });
  put(bp + 'manifest.json', json(manifest));
  put('world_behavior_packs.json', json([{ pack_id: id(2), version }]));
  const other = get('blocks/control.json');
  const block = other['minecraft:block'];
  block.description.identifier = 'routebadge:other';
  block.components['minecraft:display_name'] = 'Other';
  block.components['minecraft:block_entity'].container.title = 'Signal Box';
  put(bp + 'blocks/other.json', json(other));
  if (locale) {
    // Two distinct translation keys deliberately produce the same displayed title.
    const path = 'ui/data_driven_container_screen.json';
    const patch = JSON.parse(files[path]);
    const controls = patch.panel_top_half.modifications[0].value;
    for (const [suffix, key, label] of [
      ['first', 'routebadge.box.one', 'KEY 1'],
      ['second', 'routebadge.box.two', 'KEY 2'],
      ['vanilla', 'tile.chest.name', 'VANILLA KEY'],
    ]) {
      block.description.identifier = 'routebadge:' + suffix;
      block.components['minecraft:block_entity'].container.title = key;
      put(bp + 'blocks/' + suffix + '.json', json(other));
      controls.push({ ['routebadge_' + suffix]: {
        ...controls[0].routebadge_hint,
        ignored: "(not ($routebadge_title = '" + key + "'))",
        text: label, localize: false, color: [0.04, 0.37, 0.19],
      } });
    }
    files[path] = json(patch);
    for (const lang of ['ko_KR', 'en_US']) {
      const file = 'texts/' + lang + '.lang';
      files[file] = Buffer.concat([files[file], Buffer.from('routebadge.box.one=Signal Box\nroutebadge.box.two=Signal Box\n')]);
    }
  }
  files['ui/chest_screen.json'] = json({
    namespace: 'chest',
    small_chest_panel_top_half: {
      modifications: [{ array_name: 'controls', operation: 'insert_back', value: [{
        routebadge_chest: {
          type: 'label', text: 'CHEST', localize: false, color: [0.58, 0.09, 0.11],
          anchor_from: 'top_right', anchor_to: 'top_right', offset: [-18, -1], layer: 6,
        },
      }] }],
    },
  });
}
for (const [path, data] of Object.entries(files)) put('resource_packs/' + name + '/' + path, data);
put('world_resource_packs.json', json([{ pack_id: id(0), version }]));
if (!lab && !separate) put('RouteBadge.mcpack', zipSync(files, { level: 9, mtime: new Date(2026, 0, 1) }));
