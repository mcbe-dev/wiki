import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';

// Ship only these files. Keep diagnostic markers and client data out of the RP.
export function pack() {
  const paths = [
    'manifest.json', 'ui/start_screen.json', 'texts/languages.json',
    'texts/en_US.lang', 'texts/ko_KR.lang',
  ];
  const files = Object.fromEntries(paths.map(path => [
    path, readFileSync(new URL('rp/' + path, import.meta.url)),
  ]));
  return zipSync(files, { level: 9, mtime: new Date(2026, 0, 1) });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const out = new URL(process.argv[2] === '--site'
    ? '../../static/downloads/ServerShortcut.mcpack'
    : 'build/ServerShortcut.mcpack', import.meta.url);
  mkdirSync(new URL('.', out), { recursive: true });
  writeFileSync(out, pack());
  console.log(fileURLToPath(out));
}
