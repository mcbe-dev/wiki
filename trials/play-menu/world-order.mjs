// Create an offline fixture. Never edit a real profile or change an existing world.
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, utimesSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { unzipSync } from 'fflate';
import { archive } from '../addon-runtime/world.mjs';

export const samples = [
  // folder, title, seconds since LastPlayed, seconds since file write
  ['Winter31A', 'North Finch', 600, 120],
  ['Winter31B', 'Amber Lake', 1200, 480],
  ['Winter31C', 'Zinc Tower', 300, 240],
  ['Winter31D', 'Birch Reef', 900, 360],
];

export function fixture(source, output, now = Math.floor(Date.now() / 1000)) {
  mkdirSync(output);
  const work = mkdtempSync(join(output, 'staging-'));
  for (const kind of ['behavior', 'resource']) {
    writeFileSync(join(work, 'world_' + kind + '_packs.json'), '[]');
  }
  for (const [folder, title, played, written] of samples) {
    const target = join(output, folder);
    const name = join(work, title + '.mcworld');
    archive(work, source, name);
    const files = unzipSync(readFileSync(name));
    const data = Buffer.from(files['level.dat']);
    const tag = Buffer.from('\x04\x0a\x00LastPlayed');
    const index = data.indexOf(tag, 8);
    if (index < 0 || data.lastIndexOf(tag) !== index) throw Error('Unexpected LastPlayed');
    data.writeBigInt64LE(BigInt(now - played), index + tag.length);
    files['level.dat'] = data;
    mkdirSync(target);
    for (const file of ['level.dat', 'levelname.txt', 'world_behavior_packs.json', 'world_resource_packs.json']) {
      const path = join(target, file);
      writeFileSync(path, files[file], {flag:'wx'});
      utimesSync(path, now - written, now - written);
    }
    utimesSync(target, now - written, now - written);
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [source, output] = process.argv.slice(2);
  if (!source || !output) throw Error('Use <closed disposable creative lab world> <new output directory>');
  fixture(source, output);
}
