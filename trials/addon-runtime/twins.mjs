import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';
import { zipSync } from 'fflate';

const version = [1, 0, 0];
const header = side => ({ name: 'Twins ' + side, description: 'Check adjacent chest pairs with a survey key.',
  uuid: randomUUID(), min_engine_version: [1, 26, 70], version });
// Two cabinet fronts and a shared keyhole, drawn directly onto a 16 px grid.
function icon() {
  const word = x => { const b = Buffer.alloc(4); b.writeUInt32BE(x); return b; };
  const chunk = (name, data) => {
    const part = Buffer.concat([Buffer.from(name), data]);
    return Buffer.concat([word(data.length), part, word(crc32(part))]);
  };
  const scan = Buffer.alloc(65 * 16);
  for (let y = 3; y <= 12; y++) {
    for (let x = 0; x < 16; x++) {
      const edge = x === 0 || x === 15 || y === 3 || y === 12 || y === 7;
      let color = edge ? 0x1c2a40 : x < 8 ? 0x21c6c1 : 0xffac45;
      if (y === 4 && !edge) color = x < 8 ? 0x91efec : 0xffe0a3;
      if (x >= 6 && x <= 9 && y > 4 && y < 11)
        color = x === 6 || x === 9 || y === 5 || y === 10 ? 0x1c2a40 : 0xffffff;
      scan.writeUInt32BE(color * 256 + 255, 1 + y * 65 + 4 * x);
    }
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', Buffer.concat([word(16), word(16), Buffer.from([8, 6, 0, 0, 0])])),
    chunk('IDAT', deflateSync(scan)), chunk('IEND', Buffer.alloc(0))]);
}

export function files(lab) {
  const b = header('BP'), r = header('RP');
  const bp = 'behavior_packs/probe/', rp = 'resource_packs/probe/';
  const entries = {};
  function file(path, data) {
    entries[path] = Buffer.isBuffer(data) ? data : Buffer.from(JSON.stringify(data, null, 2) + '\n');
  }
  const manifest = { format_version: 2, header: b, modules: [
    { type: 'data', uuid: randomUUID(), version },
    { type: 'script', language: 'javascript', entry: 'scripts/twins' + (lab ? '-lab' : '') + '.js',
      uuid: randomUUID(), version }
  ], dependencies: [{ uuid: r.uuid, version }, { module_name: '@minecraft/server', version: '2.12.0' }] };
  file(bp+'manifest.json', manifest);
  file(rp+'manifest.json', { format_version: 2, header: r, modules: [{type:'resources',uuid: randomUUID(),version}] });
  file('world_behavior_packs.json', [{pack_id:b.uuid, version}]);
  file('world_resource_packs.json', [{pack_id:r.uuid, version}]);
  file(bp+'scripts/twins.js',readFileSync(new URL('twins.js',import.meta.url)));
  if (lab) file(bp+'scripts/twins-lab.js',readFileSync(new URL('twins-lab.js',import.meta.url)));
  file(rp+'texts/languages.json',['en_US','ko_KR']);
  for (const [locale, name, pair, single, wait] of [
    ['en_US', 'Survey key', 'Shared chest', '27 slots', 'Pair uncertain. Check again.'],
    ['ko_KR', '상자 짝 열쇠', '큰 상자', '27칸', '짝이 불분명합니다. 다시 확인하세요.']
  ]) {
    const labels = ['item.aw:twin_key.name=' + name, 'aw.twins.pair=' + pair,
      'aw.twins.single=' + single, 'aw.twins.unknown=' + wait];
    file(rp + 'texts/' + locale + '.lang', Buffer.from(labels.join('\n') + '\n'));
  }
  file(rp + 'textures/aw/twin_key.png', icon());
  file(rp + 'textures/item_texture.json', { resource_pack_name: 'twins', texture_name: 'atlas.items',
    texture_data: { aw_twin_key: { textures: 'textures/aw/twin_key' } } });
  file(bp + 'items/twin_key.json', { format_version: '1.26.70', 'minecraft:item': {
    description: { identifier: 'aw:twin_key' }, components: {
      'minecraft:icon': 'aw_twin_key', 'minecraft:max_stack_size': 1,
      'minecraft:display_name': { value: 'item.aw:twin_key.name' }
    }
  } });
  return entries;
}

export function generate(out, demo = false) {
  const entries = files(!demo);
  if (demo) {
    const archive = {};
    for (const [name, prefix] of [['BP', 'behavior_packs/probe/'], ['RP', 'resource_packs/probe/']]) {
      const pack = Object.fromEntries(Object.entries(entries).filter(([p]) => p.startsWith(prefix))
        .map(([p, data]) => [p.slice(prefix.length), data]));
      archive['Twins-' + name + '.mcpack'] = zipSync(pack);
    }
    writeFileSync(out, zipSync(archive), { flag: 'wx' });
    return;
  }
  mkdirSync(out);
  for (const [path, data] of Object.entries(entries)) {
    const dest = join(out, path);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, data, { flag: 'wx' });
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  generate(process.argv[2], process.argv[3] === '--demo');
}
