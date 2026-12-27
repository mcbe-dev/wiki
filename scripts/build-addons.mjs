// Packs addons/<id> with bp/rp, or an opted-in bp-main/rp-main pair into static/downloads/[mcbe-dev-wiki]<id>_v<version>.mcaddon and lists them in src/data/addons.json.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { zipSync } from 'fflate';

const here = path.dirname(fileURLToPath(import.meta.url));
const PACKS = ['bp', 'rp'];
function packLayout(dir) {
  const hasPair = (suffix) => PACKS.every((kind) => fs.existsSync(path.join(dir, kind + suffix, 'manifest.json')));
  if (hasPair('')) return '';
  // Older experimental folders are not implicitly published by the site build.
  const optIn = path.join(dir, 'build.json');
  if (fs.existsSync(optIn) && readJson(optIn).packLayout === 'main' && hasPair('-main')) return '-main';
}
const ZIP_MTIME = new Date('2026-01-01T00:00:00Z');
const LAUNCHER_TAG = 'bwiki:test_launcher';

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

function listFiles(dir, base = dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))
    .flatMap((d) => {
      const p = path.join(dir, d.name);
      return d.isDirectory() ? listFiles(p, base) : [path.relative(base, p).replace(/\\/g, '/')];
    });
}

export function readAddon(dir) {
  const id = path.basename(dir);
  const layout = packLayout(dir);
  if (layout === undefined) throw new Error(id + ': no complete behavior/resource pack pair');
  const packs = Object.fromEntries(PACKS.map((p) => [p, readJson(path.join(dir, p + layout, 'manifest.json'))]));
  const script = path.join(dir, 'bp' + layout, 'scripts', 'main.js');
  const itemsDir = path.join(dir, 'bp' + layout, 'items');
  const items = fs.existsSync(itemsDir) ? listFiles(itemsDir).map((f) => readJson(path.join(itemsDir, f))['minecraft:item']) : [];
  return {
    id,
    dir,
    layout,
    packs,
    scriptVersion: fs.existsSync(script) ? fs.readFileSync(script, 'utf8').match(/PACK_VERSION = "([^"]+)"/)?.[1] : undefined,
    items: items.map((it) => it.description.identifier),
    launchers: items
      .filter((it) => it.components?.['minecraft:tags']?.tags?.includes(LAUNCHER_TAG))
      .map((it) => it.description.identifier),
  };
}

const versionOf = (m) => m.header.version.join('.');

export function validate(addons) {
  const errors = [];
  const uuids = new Map();
  const items = new Map();
  for (const a of addons) {
    const v = versionOf(a.packs.bp);
    for (const [kind, m] of Object.entries(a.packs)) {
      if (versionOf(m) !== v) errors.push(`${a.id}: ${kind} version ${versionOf(m)} differs from bp ${v}`);
      const expectedName = `[mcbe-dev-wiki]${a.id}-${kind}_v${v}`;
      if (m.header.name !== expectedName) errors.push(`${a.id}: ${kind} name ${m.header.name}, expected ${expectedName}`);
      if (!m.header.description.startsWith(`v${v} - `)) errors.push(`${a.id}: ${kind} description must start with "v${v} - "`);
      for (const u of [m.header.uuid, ...m.modules.map((x) => x.uuid)]) {
        if (uuids.has(u)) errors.push(`${a.id}: uuid ${u} also used by ${uuids.get(u)}`);
        uuids.set(u, a.id);
      }
    }
    const dep = a.packs.bp.dependencies?.find((d) => d.uuid === a.packs.rp.header.uuid);
    if (!dep) errors.push(`${a.id}: bp does not depend on rp`);
    else if (dep.version.join('.') !== v) errors.push(`${a.id}: bp depends on rp ${dep.version.join('.')}, expected ${v}`);
    if (a.scriptVersion !== undefined && a.scriptVersion !== `v${v}`) errors.push(`${a.id}: PACK_VERSION ${a.scriptVersion}, expected v${v}`);
    for (const it of a.items) {
      if (items.has(it)) errors.push(`${a.id}: item ${it} also defined by ${items.get(it)}`);
      items.set(it, a.id);
    }
  }
  return errors;
}

export function pack(addon) {
  const entries = {};
  for (const p of PACKS) {
    const root = path.join(addon.dir, p + addon.layout);
    for (const rel of listFiles(root)) entries[`${addon.id}_${p}/${rel}`] = [fs.readFileSync(path.join(root, rel)), { mtime: ZIP_MTIME }];
  }
  return zipSync(entries, { level: 9 });
}

export function addonIds(addonsDir) {
  return fs
    .readdirSync(addonsDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && packLayout(path.join(addonsDir, d.name)) !== undefined)
    .map((d) => d.name).sort();
}

export function addonMetadata(a) {
  const version = versionOf(a.packs.bp);
  const file = `[mcbe-dev-wiki]${a.id}_v${version}.mcaddon`;
  const mev = a.packs.bp.header.min_engine_version;
  const modules = (a.packs.bp.dependencies ?? []).filter((d) => d.module_name).map((d) => `${d.module_name} ${d.version}`);
  return {
    version,
    file,
    name: `[mcbe-dev-wiki]${a.id}`,
    items: a.launchers,
    minEngine: Array.isArray(mev) ? mev.join('.') : mev ?? null,
    modules,
    source: `addons/${a.id}`,
  };
}

export function build(addonsDir, outDir, dataFile) {
  const addons = addonIds(addonsDir).map(id => readAddon(path.join(addonsDir, id)));
  const errors = validate(addons);
  if (errors.length) throw new Error(errors.join('\n'));
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  const data = {};
  for (const a of addons) {
    const metadata = addonMetadata(a);
    const bytes = pack(a);
    fs.writeFileSync(path.join(outDir, metadata.file), bytes);
    data[a.id] = { ...metadata, size: bytes.length };
  }
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  fs.writeFileSync(dataFile, JSON.stringify(data, null, 1));
  return data;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  try {
    const data = build(path.resolve(here, '../addons'), path.resolve(here, '../static/downloads'), path.resolve(here, '../src/data/addons.json'));
    for (const [id, a] of Object.entries(data)) console.log(`packed ${a.file} (${a.size} bytes) for ${id}`);
  } catch (e) {
    console.error(e.message);
    process.exit(1);
  }
}
