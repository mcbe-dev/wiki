import { readFileSync } from 'node:fs';
import { dummy, jumper, jumpRows } from './actors.mjs';
import { install, meters, motion } from './art.mjs';

export const probabilities = {
  still: [0, 0],
  light: [1, 0],
  dark: [0, 1],
  both: [1, 1],
};
export function controlled(row, light = 0, dark = 0) {
  const spec = jumper(row);
  const root = spec['minecraft:entity'];
  const scope = row.delay ? root.component_groups['tabor:active'] : root.components;
  const component = scope['minecraft:teleport'];
  if (component) {
    scope['minecraft:teleport'] = {
      ...component,
      light_teleport_chance: light,
      dark_teleport_chance: dark,
    };
    // The direct control also carries the inactive group. Give each copy
    // the same probabilities without mutating the shared default template.
    if (!row.delay) root.component_groups['tabor:active']['minecraft:teleport'] = scope['minecraft:teleport'];
  }
  return spec;
}

export function edge(bp, rp) {
  install(rp);
  meters(rp, true);
  bp('entities/dummy.json', dummy());
  for (const row of jumpRows) {
    bp('entities/' + row.id + '.json', controlled(row));
    motion(rp, { ...row, link: 'jump' }, true);
  }
  for (const [id, [light, dark]] of Object.entries(probabilities)) {
    const spec = controlled({ id, delay: false }, light, dark);
    bp('entities/' + id + '.json', spec);
    motion(rp, { id, link: 'jump' }, true);
  }
  bp(
    'functions/tabor/board.mcfunction',
    [
      'tp @s 0.5 83 0.5 0 0',
      'fill -14 81 -15 15 104 14 black_concrete hollow',
      'fill -12 89 -14 13 89 6 black_concrete',
      'setblock -5 89 0 orange_concrete',
      'setblock 1 89 0 lime_concrete',
      'setblock 4 89 0 light_blue_concrete',
      'hud @s hide all',
      'camera @s set minecraft:free pos 0.5 93.58 12.5 rot 0 180',
    ].join('\n') + '\n',
  );
  bp('functions/tabor/sun.mcfunction', 'fill -13 100 -14 14 104 13 air\n');
  bp('functions/tabor/roof.mcfunction', 'fill -13 104 -14 14 104 13 black_concrete\n');
  bp('scripts/main.js', readFileSync(new URL('edge.js', import.meta.url)));
}
