import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { writePair } from '../braid/pack.mjs';
import { colors, rows } from './rows.mjs';
import { media, coding, background, mediaRows } from './media.mjs';
import { target, caster, echo } from './cast.mjs';
import { board, support, client } from './art.mjs';

import { dual, swaps, dualRows, syntaxRows } from './dual.mjs';
import { modes, panel } from './modes.mjs';
import { beacon } from './beacon.mjs';
export const versions = ['1.21.50', '1.26.30', '1.26.40', '1.26.70'].flatMap((version, i) =>
  [[255, 0, 0], '#FF0000', [255, 0, 0, 255]].map((input, j) => ({
    version,
    id: 'age_' + i + '_' + j,
    input,
    rgb: [255, 0, 0],
    x: 0.5 + (3 * i + j - 5.5) * 1.55,
  })),
);
const variants = {
  versions: [
    'd3a65267-7889-4b28-b481-968409c58303',
    'e136a920-10e4-4c07-8e44-64be771c36ce',
    '8e8451aa-28ba-4074-9ac6-5c3155edebf8',
    'e3299e10-0d0d-4f25-a2b8-19c57fba7624',
    'ec9b3535-c1de-4941-a3cc-0b952c03884a',
  ],
  beacon: [
    '236aa8bc-5476-415f-9ced-3ec25b97f9f4',
    '5ac5c5a3-bf94-4a3f-87a1-2f67bf57f4f0',
    'c8b84ffb-1b53-4c7d-a1e4-4f460f27dd26',
    'a4950bc2-8c64-4618-b757-23dead356a6a',
  ],
  matched: [
    '199e033e-a8d5-4453-b3fc-79b8df1afbf6',
    '9667ea00-051f-406e-9c33-37869534eaa7',
    'a6bc1c87-772d-49d3-bbb4-4736dea07b1b',
    '5304f101-f797-4734-b382-426796aa68a1',
    '27ce52ee-d0f2-495d-9513-6895b20988e6',
  ],
  deferred: [
    '1b94087f-6be2-4bcc-98d1-67d70c6bd156',
    'eb2ed90b-9421-424d-8e14-90deb75414cd',
    'da62ff49-b17c-4b1a-b94d-c07ef06e6e8d',
    '4658a45e-0a88-454a-86e8-023f04b4c1e7',
    '9794fbc1-a83c-4781-86c9-fcbf4f242b58',
  ],
  change: [
    '4fb6beed-ad45-4828-a91e-f805b8c8bc6c',
    'b6e95f33-c042-44cd-abce-2479492adb84',
    'd64cf8cd-49dd-478d-a55d-88b322296a0a',
    '56b82974-59f2-4ab6-a86c-7589d9d59346',
    'd079f2ed-8726-4ffc-afeb-f0d51d175363',
  ],
  syntax: [
    'a90dfe83-7738-4011-869e-4071c53ac19d',
    'e918f3eb-4c96-45cd-99e0-b37dcf9b7053',
    'e92e4930-17e3-454b-a790-6465d2243c98',
    'ec6e1d43-f42c-4aaa-991b-9280f789b145',
    'd0c139cf-2349-45e0-8097-998b6e1f151f',
  ],
  media: [
    '76fbe185-85fd-47f3-a61a-de5d230b7546',
    '75404764-b3e7-400f-a03b-697b80b718ac',
    '5a76f4e5-b36f-41ca-b182-9a46f3895097',
    'c7bc8ca0-dbfe-4543-a27b-bf112dd81c42',
    'b35aa119-8e0d-45a5-b7f8-2483192ad3f1',
  ],
  coding: [
    '7c50b148-14c5-4f84-b04c-2116e7ce3326',
    '1a1370ce-a69b-459b-b25d-6530a15f625c',
    '5082d3f4-9c9c-46b6-a94d-65a1c8d19fae',
    'db8b32d4-cd07-4fd7-aff6-168d7f111746',
    '1a487ec3-f0ad-48eb-a148-b4089f8b3bd5',
  ],
  channels: [
    'acc099ff-3ca2-461d-895e-00972a66100d',
    '6501d922-0f6b-46bd-b8c9-d61516dbb5b4',
    '46334f62-51ad-447b-9ff1-a262a7926119',
    '93128661-f57d-4451-ae88-815f58c34ad3',
    '5f41630b-659c-437d-8fd7-494e436a05cb',
  ],
};
export function build(stage, out) {
  const keys = variants[stage];
  if (!Array.isArray(keys)) throw Error('Unknown Gleam variant');
  if (stage === 'beacon')
    return writePair(
      out,
      'gleam',
      stage,
      keys,
      (bp, rp) => {
        support(rp);
        beacon(bp, rp);
      },
      stage,
      { description: 'Two-lens spell lamp' },
    );
  const actors =
    stage === 'channels'
      ? colors.map((s) => ({ ...s, interval: 2 }))
      : { versions, media, matched: media, deferred: media, coding, change: swaps, syntax: swaps }[stage];
  const options = {
    pbr: stage === 'deferred',
    description: 'Spell colour comparison',
    script: { uuid: keys[4], version: '2.12.0' },
  };
  writePair(
    out,
    'gleam',
    stage,
    keys.slice(0, 4),
    (bp, rp) => {
      support(rp);
      bp('entities/dummy.json', target());
      client(rp, 'dummy', 'small');
      for (const s of actors) {
        const actor = stage === 'change' ? dual(s) : caster(s);
        if (s.version) actor.format_version = s.version;
        bp('entities/' + s.id + '.json', actor);
        if (stage === 'change') {
          bp('entities/echo_' + s.id + '_rose.json', echo(s.id + '_rose'));
          client(rp, 'echo_' + s.id + '_rose', 'small');
        }
        bp('entities/echo_' + s.id + '.json', echo(s.id));
        client(rp, 'echo_' + s.id, 'small');
      }
      const list = actors.map(({ id, x }) => ({ id, x }));
      bp(
        'scripts/cases.js',
        'export const stage = ' +
          JSON.stringify(stage) +
          ';\nexport const actors = ' +
          JSON.stringify(list) +
          ';\n',
      );
      bp('scripts/main.js', readFileSync(new URL('main.js', import.meta.url)));
      if (stage === 'matched' || stage === 'deferred') {
        modes(bp, rp);
        board(bp, rp, actors, mediaRows, panel);
      } else if (stage === 'media') board(bp, rp, actors, mediaRows, background);
      else board(bp, rp, actors, { syntax: syntaxRows, change: dualRows }[stage] ?? rows);
    },
    stage,
    options,
  );
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4)
    throw Error(
      'Usage: node build.mjs <channels|media|coding|change|syntax|matched|deferred|beacon|versions> <new-folder>',
    );
  build(process.argv[2], process.argv[3]);
}
