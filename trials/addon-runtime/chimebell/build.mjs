import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { writePair } from '../braid/pack.mjs';
import { art } from './art.mjs';
import { bell, legacy, matrix, probe, schema } from './cases.mjs';

const variants = {
  matrix: [
    '3e193452-34fd-49e1-a0fd-61ce9d9d3ce0',
    'e42d06a3-64ca-4dd9-b211-9a40ef521faf',
    'c64ff201-a15c-4878-b756-f438644054b6',
    '509d4461-8dbb-4925-ae0e-69a4384c5c15',
    'af05a17c-8461-433e-8abf-c7bcc6229d23',
  ],
  schema: [
    '74c5709f-700c-4c3a-8a36-d0630a7eac38',
    '6c30b96f-3ee4-4b5a-af6c-e82ed6efe47c',
    '4080374f-fadd-4288-90c9-a8ee190afab1',
    '2726c983-e91e-472e-863f-13d152e4e2a1',
    '1e06b35f-2531-4757-8536-0eba2a76eb96',
  ],
  legacy: [
    '4bb49286-2b7a-4f8f-896f-eadd11fdca89',
    'be74ca73-df59-454b-841a-e0174dcb0a0e',
    'f535cb6e-05e3-4ee4-ac6e-bd330336e534',
    '46ba8474-ef3a-4d7f-bc6c-7160bf880dcc',
    'e22005aa-a2cf-405a-80db-5e918d2f14e3',
  ],
  use: [
    '99361492-bd89-41e4-97e8-b1ebb01728bd',
    'a1424ccc-9eb9-4bc7-a389-33f794a3e8e0',
    '423a55cf-1e11-4bc1-bc9b-763d78c08a34',
    '65fe8084-74bd-419e-9959-659ed0bbc994',
    '09604779-75d8-4d1f-9639-214cd4cd7371',
  ],
  bell: [
    '85761e4b-f789-4f68-bb94-b2d71d867aa0',
    '395112a4-3266-4f42-a4a7-dfe39c517b7b',
    '6ebf5a60-6291-4408-8e24-5bf0145f59f9',
    '08642328-f438-4d92-9491-c548a429e030',
  ],
};
export const users = ['bell', 'watch'].map((id) => ({
  id,
  plan: [
    [5, 'use'],
    [25, 'use'],
    [55, 'use'],
    [100, 'use'],
  ],
}));

export function build(stage, out) {
  const keys = variants[stage];
  if (!Array.isArray(keys)) throw Error('Unknown Chime variant');
  const demo = stage === 'bell' || stage === 'use';
  const rows = demo ? users : { matrix, schema, legacy }[stage];
  const options = { description: 'Entity timer trial' };
  if (stage !== 'bell') options.script = { uuid: keys[4], version: '2.12.0' };
  writePair(
    out,
    'chime',
    stage,
    keys.slice(0, 4),
    (bp, rp) => {
      if (options.script) {
        const list = rows.map(({ id, plan }) => ({ id, plan }));
        bp(
          'scripts/cases.js',
          '/** @type {string} */\nexport const stage = ' +
            JSON.stringify(stage) +
            ';\nexport const rows = ' +
            JSON.stringify(list) +
            ';\n',
        );
        bp('scripts/main.js', readFileSync(new URL('main.js', import.meta.url)));
      }
      for (const row of rows) bp('entities/' + row.id + '.json', demo ? bell(row.id) : probe(row));
      art(
        rp,
        rows.map((r) => r.id),
        demo,
      );
    },
    stage,
    options,
  );
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4)
    throw Error('Usage: node build.mjs <matrix|schema|legacy|use|bell> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
