import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';

// Only for the little-endian level.dat layout used by these disposable Windows worlds.
function offset(buffer, type, name) {
  const tag = Buffer.concat([Buffer.from([type, name.length, 0]), Buffer.from(name)]);
  const i = buffer.indexOf(tag, 8);
  if (i < 0 || i !== buffer.lastIndexOf(tag)) throw Error('Missing or ambiguous level.dat tag ' + name);
  return i + tag.length;
}

function enableUpcoming(data) {
  const start = offset(data, 10, 'experiments');
  const flag = (key, value) => Buffer.concat([Buffer.from([1, key.length, 0]), Buffer.from(key), Buffer.from([value])]);
  const flags = value => [flag('experiments_ever_used', value), flag('saved_with_toggled_experiments', value)];
  const before = Buffer.concat([...flags(0), Buffer.from([0])]);
  if (!data.subarray(start, start + before.length).equals(before)) throw Error('Unexpected experiment tags');
  return Buffer.concat([data.subarray(0, start), ...flags(1), flag('upcoming_creator_features', 1),
    data.subarray(start + before.length - 1)]);
}

function level(source, title, option) {
  let data = readFileSync(join(source, 'level.dat'));
  if (data.readUInt32LE(4) !== data.length - 8) throw Error('Unknown level.dat format');
  for (const key of ['LANBroadcast', 'LANBroadcastIntent', 'MultiplayerGame', 'MultiplayerGameIntent',
    'experiments_ever_used', 'saved_with_toggled_experiments']) {
    if (data[offset(data, 1, key)] !== 0) throw Error('Expected off in the test world: ' + key);
  }
  if (data[offset(data, 1, 'commandsEnabled')] !== 1 || data.readInt32LE(offset(data, 3, 'GameType')) !== 1) {
    throw Error('Expected a Creative test world with commands enabled');
  }
  if (option === '--upcoming') data = enableUpcoming(data);
  if (option === '--terrain' || option?.startsWith('--terrain=')) {
    data.writeInt32LE(1, offset(data, 3, 'Generator'));
    const seed = option === '--terrain' ? 122871n : BigInt(option.slice('--terrain='.length));
    data.writeBigInt64LE(seed, offset(data, 4, 'RandomSeed'));
  }
  data.writeBigInt64LE(BigInt(Math.floor(Date.now() / 1000)), offset(data, 4, 'LastPlayed'));
  const at = offset(data, 8, 'LevelName');
  const end = at + 2 + data.readUInt16LE(at);
  if (end > data.length) throw Error('Invalid LevelName');
  const length = Buffer.alloc(2);
  length.writeUInt16LE(title.length);
  const copy = Buffer.concat([data.subarray(0, at), length, title, data.subarray(end)]);
  copy.writeUInt32LE(copy.length - 8, 4);
  return copy;
}

export function archive(scenario, source, output, option) {
  if (option && !['--copy-db', '--terrain', '--upcoming'].includes(option) && !/^--terrain=-?\d{1,19}$/.test(option)) {
    throw Error('Unknown world option');
  }
  if (!output.endsWith('.mcworld')) throw Error('Use a new .mcworld path');
  const title = Buffer.from(basename(output, '.mcworld'));
  if (!title.length || title.length > 100) throw Error('Choose a short file name for the world');
  const files = Object.create(null);
  files['level.dat'] = level(source, title, option);
  files['levelname.txt'] = title;
  function collect(root, dir) {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      const key = dir + '/' + entry.name;
      if (entry.isDirectory()) collect(root, key);
      else if (entry.isFile() && entry.name !== 'LOCK') files[key] = readFileSync(join(root, key));
    }
  }
  for (const type of ['behavior_packs', 'resource_packs']) {
    const file = 'world_' + type + '.json';
    files[file] = readFileSync(join(scenario, file));
    if (JSON.parse(files[file].toString()).length) collect(scenario, type);
  }
  if (option === '--copy-db') {
    collect(source, 'db');
    if (!files['db/CURRENT']) throw Error('Missing saved database');
  }
  writeFileSync(output, zipSync(files, { level: 5 }), { flag: 'wx' });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [scenario, source, output, option, ...extra] = process.argv.slice(2);
  if (!output || extra.length) {
    throw Error('Usage: node world.mjs <generated-scenario> <closed-lab-world> <new.mcworld> [--copy-db|--terrain[=seed]|--upcoming]');
  }
  archive(scenario, source, output, option);
}
