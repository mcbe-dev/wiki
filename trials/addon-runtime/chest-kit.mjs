// Companion to packs.mjs. Generate opt-in comparisons from a local upstream checkout.
// Chest-UI by Herobrine64 and LeGend077. Pattern by Aex66. CC BY 4.0.
// https://github.com/Herobrine643928/Chest-UI/tree/115d95c8239a0ee2f578a9a7710699a8f6627f26
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const revision = '115d95c8239a0ee2f578a9a7710699a8f6627f26';
const dep = ['constants.js', 'forms.js', 'typeIds.js'];
const rpFiles = ['manifest.json', 'pack_icon.png', 'textures/ui/d_b.json', 'textures/ui/d_b.png',
  'textures/ui/d_g.json', 'textures/ui/d_g.png', 'textures/ui/item_background.json', 'textures/ui/item_background.png',
  'ui/_global_variables.json', 'ui/_ui_defs.json', 'ui/chest_inventory_system.json',
  'ui/chest_server_form.json', 'ui/furnace_server_form.json', 'ui/server_form.json'];

export function makeChest(checkout, out) {
  const cache = new Map();
  function source(file) {
    if (!cache.has(file)) cache.set(file, execFileSync('git',
      ['-C', checkout, 'show', revision + ':' + file], { windowsHide: true }));
    return cache.get(file);
  }
  const license = source('License');
  const manifest = JSON.parse(source('BP/manifest.json'));
  const resources = JSON.parse(source('RP/manifest.json'));
  mkdirSync(out);
  for (const variant of ['picktwo', 'pickmodern', 'pick27old', 'pick27', 'pickquote', 'pickfixed', 'pickaux', 'pickclean', 'pickdemo']) {
    const root = join(out, variant), old = ['picktwo', 'pick27old'].includes(variant);
    const demo = variant === 'pickdemo';
    const rp = structuredClone(resources);
    if (demo) {
      rp.header.name = 'Wiki two chest menus RP';
      rp.header.min_engine_version = [1, 26, 70];
      rp.header.uuid = 'e564935a-3d61-45b8-bcc8-65307dc1ef80';
      rp.modules[0].uuid = '6b6b23ca-9e72-4db0-9c0b-3bdcff196cce';
      delete rp.dependencies;
    }
    const enable = demo || ['pick27old', 'pick27', 'pickfixed', 'pickaux', 'pickclean'].includes(variant);
    const quote = demo || ['pickquote', 'pickfixed', 'pickclean'].includes(variant);
    const aux = demo || ['pickaux', 'pickclean'].includes(variant);
    const file = (name, data) => writeFileSync(join(root, name),
      Buffer.isBuffer(data) ? data : JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
    for (const dir of ['behavior_packs/picktwo/scripts/extensions', 'resource_packs/picktwo/textures/ui',
      'resource_packs/picktwo/ui']) mkdirSync(join(root, dir), { recursive: true });
    for (const f of rpFiles) {
      if (demo && f === 'manifest.json') {
        file('resource_packs/picktwo/' + f, rp);
        continue;
      }
      let data = source('RP/' + f);
      const amend = (from, to) => {
        const text = data.toString('utf8');
        if (text.split(from).length !== 2) throw Error(f + ': expected one source match');
        data = Buffer.from(text.replace(from, () => to));
      };
      if (enable && f === 'ui/_global_variables.json') {
        amend('"$disable_27_slots_layout": true', '"$disable_27_slots_layout": false');
      }
      if (quote && f === 'ui/chest_server_form.json') {
        for (const n of [14, 12]) amend('(%.' + n + 's *', "('%." + n + "s' *");
      }
      if (aux && ['ui/chest_server_form.json', 'ui/chest_inventory_system.json', 'ui/furnace_server_form.json'].includes(f)) {
        amend('((#form_button_texture - (#form_button_texture % 65536)) / 65536)', '(#form_button_texture - 0)');
      }
      file('resource_packs/picktwo/' + f, data);
    }
    for (const f of dep) file('behavior_packs/picktwo/scripts/extensions/' + f, source('BP/scripts/extensions/' + f));
    for (const dir of ['resource_packs', 'behavior_packs']) {
      file(dir + '/picktwo/License', license);
      file(dir + '/picktwo/CREDITS.txt', Buffer.from([
        'Chest-UI by Herobrine64 and LeGend077, pattern by Aex66. CC BY 4.0.',
        'https://github.com/Herobrine643928/Chest-UI/tree/' + revision,
        'https://creativecommons.org/licenses/by/4.0/',
        'This test keeps the UI and builder, replaces the entry point and BP identifiers and varies script APIs.',
        ...(enable ? ['The 27-slot layout has been enabled in this build.'] : []),
        ...(quote ? ['This build quotes the two durability format strings.'] : []),
        ...(aux ? ['This build converts the packed icon value by subtracting zero.'] : []),
        ...(demo ? ['The example uses its own pack identifiers and a one-way BP dependency on the example RP.'] : [])
      ].join('\n') + '\n'));
    }
    const bp = structuredClone(manifest);
    bp.header.name = 'Wiki form handoff ' + variant;
    bp.header.uuid = '5b444e8a-a6d7-4739-a7a8-96c1130170f1';
    bp.modules[0].uuid = '9a15a8f2-559f-497a-a146-22d4ff9b9561';
    bp.modules[1].uuid = 'e2062368-98fe-45ca-9c50-ab0a0bfd8849';
    if (demo) {
      bp.header.name = 'Wiki two chest menus BP';
      bp.header.uuid = 'a4fd51de-41d4-4944-b383-1dac92017ff0';
      bp.modules[0].uuid = '96769b76-9591-4560-91fc-970404b33931';
      bp.modules[1].uuid = '74c7e1cf-a593-4a6f-aa2c-b6ae64559039';
      bp.dependencies.find(x => x.uuid === resources.header.uuid).uuid = rp.header.uuid;
    }
    if (!old) {
      bp.header.min_engine_version = [1, 26, 70];
      bp.dependencies.find(x => x.module_name === '@minecraft/server').version = '2.12.0';
      bp.dependencies.find(x => x.module_name === '@minecraft/server-ui').version = '2.0.0';
    }
    file('behavior_packs/picktwo/manifest.json', bp);
    file('behavior_packs/picktwo/scripts/index.js', readFileSync(new URL('./picktwo.js', import.meta.url)));
    file('behavior_packs/picktwo/scripts/confirm-flow.js', readFileSync(new URL('./confirm-flow.mjs', import.meta.url)));
    const active = data => [{ pack_id: data.header.uuid, version: data.header.version }];
    file('world_behavior_packs.json', active(bp));
    file('world_resource_packs.json', active(rp));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [checkout, output, ...rest] = process.argv.slice(2);
  if (!output || rest.length) throw Error('Usage: node chest-kit.mjs <Chest-UI checkout> <new directory>');
  makeChest(checkout, output);
}
