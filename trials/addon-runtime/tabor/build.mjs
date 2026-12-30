import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { writePair } from '../braid/pack.mjs';
import { castRows, jumpRows, caster, child, dummy, echo, jumper } from './actors.mjs';
import { client, install, labels, meters, motion } from './art.mjs';

import { edge } from './edge.mjs';

import { relay } from './relay.mjs';

const variants = {
  guard: [
    'be86c1ef-cdf0-45b1-95db-4fc2fdd8d6f8',
    '8d5a5d33-691e-4c17-a635-d9a2bb42b89b',
    'e8ffe6e1-c9e9-44ea-8cee-2b7f79611cb6',
    '8a22c9a7-ea7b-409e-8784-b9bafa8b1e23',
    'd17b640a-9526-4e73-bfee-38b88f094254',
  ],
  lantern: [
    'f12c70bf-59a6-4a8c-a31c-27c9554c1638',
    'fa3a54ac-4069-4347-a794-d447ad61bd31',
    '54b30804-441b-4e89-b7b5-817121d7446b',
    'ea8c2d78-797d-4791-b5fa-b37b742e57ce',
  ],
  trace: [
    'cbdcfd3c-d644-48c6-9012-caf265c31ece',
    'dbd67335-aff1-4575-841c-bedaebde5eee',
    '202479fa-3fe6-4fb5-933f-064358c9a78f',
    '511b0a55-442b-46f8-a385-0fa60fdaf432',
    '46e7e46d-b183-49ca-bc87-3c4aae596c05',
  ],
  relay: [
    'd6894b18-2295-4ef7-bc48-7dddc46e7ab6',
    'b3482489-4f9d-40db-8f9e-92655ef83a0b',
    'e97bdce1-c5ea-498f-9299-497cf14268a3',
    'dc77f1d6-6faa-4c78-a080-d9aeef862367',
  ],
  edge: [
    '242bdeaa-2076-449a-92ba-cc950ec96f39',
    'd7fafc7c-e815-445c-900c-e21375c32d7e',
    '2b29864e-42d7-4fea-bf3d-790891bdd2fb',
    'be66a6bf-a8e3-4cc2-b32a-48e5d14051a0',
    '01abcefd-3c2e-4683-837e-6ca564e27205',
  ],
  cast: [
    '17ede571-9078-46ef-91db-0fbdaa1a9d22',
    'df0850ce-3b64-4084-838e-6ee9a5edba95',
    'af65ed13-b6b7-4b12-8862-00b01d3e0bea',
    '676ad304-63ca-4853-a59a-569988a87f95',
    '9dd0bb34-d706-4ac5-a096-f061a5e2f337',
  ],
  jump: [
    '0e9a4e98-47a8-450f-8d05-131278822bd8',
    'ccdaded4-70ab-452b-a2eb-dffd2214da3b',
    '8dabd4f2-b145-4e03-957b-42dc81c50b99',
    '03bb3d07-64b5-426e-b405-f4662888173b',
    'dc99deb4-d708-4314-8de8-2876b448dd6b',
  ],
};
function stageSet(bp, rp, stage) {
  if (stage === 'edge') return edge(bp, rp);
  if (['trace', 'relay', 'guard', 'lantern'].includes(stage)) return relay(bp, rp, stage);
  const jump = stage === 'jump',
    rows = jump ? jumpRows : castRows;
  install(rp);
  meters(rp, jump);
  labels(rp);
  bp('entities/dummy.json', dummy());
  const commands = [
    'tp @s 0.5 83 0.5 0 0',
    'fill -14 81 -15 15 104 14 black_concrete hollow',
    'fill -12 89 -14 13 89 6 black_concrete',
    'fill -10 101 2 11 101 6 sea_lantern',
    'hud @s hide all',
    'camera @s set minecraft:free pos 0.5 93.58 11.5 rot 0 180',
  ];
  for (const [i, s] of rows.entries()) {
    const id = s.id;
    bp('entities/' + id + '.json', jump ? jumper(s) : caster(s));
    motion(rp, { id, link: jump ? 'jump' : s.link }, true);
    if (!jump) {
      const labelX = 0.5 + ((s.x - 0.5) * 10) / 11;
      commands.push('particle tabor:tag_' + i + ' ' + labelX.toFixed(4) + ' 90.4 1.5');
      for (const blue of [false, true]) {
        const k = child(id, blue);
        bp('entities/' + k + '.json', echo(k));
        client(rp, k, 'small');
      }
    }
  }
  if (jump)
    for (const [i, x] of [-4.5, 1.5, 4.5].entries())
      commands.push(
        'setblock ' + Math.floor(x) + ' 89 0 ' + ['orange', 'lime', 'light_blue'][i] + '_concrete',
      );
  bp('functions/tabor/board.mcfunction', commands.join('\n') + '\n');
  bp(
    'scripts/cases.js',
    '/** @type {string} */\nexport const stage = ' +
      JSON.stringify(stage) +
      ';\nexport const rows = ' +
      JSON.stringify(rows.map(({ id, x = -4.5 }) => ({ id, x }))) +
      ';\n',
  );
  bp('scripts/main.js', readFileSync(new URL('main.js', import.meta.url)));
}
export function build(stage, out) {
  const keys = variants[stage];
  if (!Array.isArray(keys)) throw Error('Unknown Tabor variant');
  writePair(out, 'tabor', stage, keys.slice(0, 4), (bp, rp) => stageSet(bp, rp, stage), stage, {
    description: !keys[4] ? 'Winged lantern and target' : 'Summoning and teleport motion bench',
    ...(keys[4] && { script: { uuid: keys[4], version: '2.12.0' } }),
  });
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4)
    throw Error('Usage: node build.mjs <cast|jump|edge|trace|relay|guard|lantern> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
