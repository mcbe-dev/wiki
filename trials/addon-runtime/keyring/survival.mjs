import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { zipSync, unzipSync } from 'fflate';
import { archive } from '../world.mjs';

// Create a fresh database on first play. Never edit an existing save.
const [scenario, template, out, mode = 'normal'] = process.argv.slice(2);
if (!out || !['normal', 'limited', 'off', 'both'].includes(mode)) {
  throw Error('SCENARIO CLOSED_CREATIVE_FLAT NEW.mcworld [normal|limited|off|both]');
}
const temp = mkdtempSync(join(tmpdir(), 'keyring-'));
try {
  const file = join(temp, basename(out));
  archive(scenario, template, file);
  const files = unzipSync(readFileSync(file));
  if (Object.keys(files).some(path => path.startsWith('db/'))) throw Error('Existing player data');
  const level = Buffer.from(files['level.dat']);
  const address = (type, name) => {
    const tag = Buffer.concat([Buffer.from([type, name.length, 0]), Buffer.from(name)]);
    const i = level.indexOf(tag, 8);
    if (i < 0 || i !== level.lastIndexOf(tag)) throw Error('Missing or ambiguous field ' + name);
    return i + tag.length;
  };
  level.writeInt32LE(0, address(3, 'GameType'));
  level[address(1, 'recipesunlock')] = Number(mode !== 'off' && mode !== 'both');
  level[address(1, 'dolimitedcrafting')] = Number(mode === 'limited' || mode === 'both');
  files['level.dat'] = level;
  writeFileSync(out, zipSync(files), { flag: 'wx' });
} finally {
  rmSync(temp, { recursive: true, force: true });
}
