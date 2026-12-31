// Read a local installation without extracting or executing the game's assets.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');

// The Windows UI archive layout documented in native-notes/ui-input-names.md.
export function menuRecords(bytes, names = ['_ui_defs.json', 'start_screen.json', 'play_screen.json']) {
  if (bytes.length < 16 || bytes.toString('hex', 0, 8) !== '7d2725b1a0527026' ||
      bytes.readUInt32LE(12) !== 1) throw Error('Unknown UI archive header');
  const count = bytes.readUInt32LE(8);
  const base = 16 + count * 256;
  if (base > bytes.length) throw Error('Truncated UI archive directory');
  const wanted = new Set(names);
  const files = new Map();
  for (let p = 16; p < base; p += 256) {
    if (bytes[p] > 247) throw Error('Invalid UI record name');
    const name = bytes.toString('utf8', p + 1, p + 1 + bytes[p]);
    const start = base + bytes.readUInt32LE(p + 248);
    const end = start + bytes.readUInt32LE(p + 252);
    if (end > bytes.length) throw Error('Truncated UI record');
    if (!wanted.has(name)) continue;
    if (files.has(name)) throw Error('Duplicate UI record ' + name);
    files.set(name, JSON.parse(bytes.toString('utf8', start, end)));
  }
  return { count, files };
}

export function inspect(data) {
  const ui = readFileSync(join(data, 'resource_packs/vanilla/__brarchive/ui.brarchive'));
  const { count, files } = menuRecords(ui);
  const start = files.get('start_screen.json');
  const rows = start?.main_buttons_panel?.controls?.find(c => c.stacked_rows)?.stacked_rows.controls ?? [];
  const defs = files.get('_ui_defs.json')?.ui_defs ?? [];
  const sections = join(data, 'resource_packs/vanilla/__brarchive/ui/settings_sections.brarchive');
  const settings = existsSync(sections)
    ? menuRecords(readFileSync(sections), ['general_section.json']).files.get('general_section.json')
    : null;
  const grids = (settings?.ui_debug_section?.controls ?? []).flatMap(Object.values)
    .map(c => c.collection_name).filter(s => /^dev_new_(play|main_menu)_screen_radio$/.test(s));
  const locations = ['gui/dist/hbui', 'ore-ui'].filter(dir => existsSync(join(data, dir, 'routes.json')));
  if (!locations.length) throw Error('No known routes.json under the supplied data directory');
  const menus = locations.map(dir => {
    const root = join(data, dir);
    const routes = JSON.parse(readFileSync(join(root, 'routes.json'), 'utf8')).routes;
    const pages = routes.filter(page => page.fileName.endsWith('/index.html'));
    const paths = pages.flatMap(page => page.supportedRoutes.map(r => r.route))
      .filter(route => route === '/main-menu' || route.startsWith('/play/'));
    const scripts = readdirSync(root).filter(name => /^index-[\da-f]+\.js$/i.test(name));
    return { dir, paths, bundles: scripts.map(name => {
      const js = readFileSync(join(root, name));
      const markers = ['mc-servers-tab-v2', 'mc-servers-tab-title', 'supportsManualAddedServers',
        'externalServerWorlds.length>0', '/play/servers/saved', '/play/servers/add',
        'joinExternalServer(', '.myServers', '.PlayButton.label', 'mc-main-menu-discovery-surface',
        'ClientDrivenRecentlyPlayedFab', 'playScreenWorldLayoutMode', 'worldsPerPage:12',
        'vanilla.menus.localWorldListQuery', 'vanilla.lanWorldList', 'vanilla.friendworldlist'];
      return { name, sha256: hash(js), firstByte: Object.fromEntries(
        markers.map(marker => [marker, js.indexOf(marker)])) };
    }) };
  });
  return {
    evidence: 'Static files only. -1 means that the exact byte sequence was absent.',
    archive: { count, sha256: hash(ui), records: [...files.keys()],
      loadedByDefs: defs.filter(s => /^ui\/(start|play)_screen\.json$/.test(s)) },
    start: {
      serversAction: start?.['servers_button@start.main_button']?.$pressed_button_name ?? null,
      playRow: rows.some(row => 'play@start.play_button_stack' in row),
      usesServersTemplate: JSON.stringify(start ?? {}).includes('@start.servers_button'),
    },
    debugGridDefinitions: grids,
    menus,
  };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (!process.argv[2]) throw Error('Usage: node trials/play-menu/inspect.mjs <Minecraft data directory>');
  console.log(JSON.stringify(inspect(process.argv[2]), null, 2));
}
