import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { writePair } from '../braid/pack.mjs';
import { png } from '../lumen/art.mjs';
import { art } from './art.mjs';

const variants = {
  board: [
    '59a26ea3-ae2b-4c33-8735-2e2367dde838',
    '01d6ca65-630c-475a-ae6c-1f586dcff729',
    '21396094-082f-46c7-b2fb-ee773542422c',
    'c4486b47-4725-4489-b29a-a5497630c379',
    '3afb015b-c952-422c-a914-b39617f33d55',
  ],
  preview: [
    '84e66961-428b-45de-a592-06c2c23cc487',
    '80bbc022-0e7a-4e92-96b6-dcc092ec07ed',
    '9105da67-eed7-4f66-a5de-eb724ae5b971',
    'a3714c92-7e33-4bcf-8fc4-8bc518a89f09',
    '34aaf840-0140-4193-9bec-05f6fe4375f7',
  ],
  matrix: [
    '68a7f55a-6c60-4f2d-808d-77d7e6759a5d',
    'd611fd16-7e2c-4a5c-9406-39b6a1ef7c84',
    'f1c555db-2c7c-40ec-a0e0-0da3a900f3eb',
    '0c96d2f1-d2c3-43c3-ba46-3b1977078205',
    '9ef374e8-4a38-4312-9e0f-779caf23d78c',
  ],
  world: [
    '65efc66e-c9e3-45ad-bb9e-c2498ee71173',
    'f935d583-754f-49fe-abe7-7c95a7f9e013',
    'df5c58ca-8640-41f2-a16b-775362a81dc1',
    'd497210f-8af3-4b06-983f-b336674374b3',
    'cbe146ce-616b-4789-a6c1-1bec3056a0b2',
  ],
};
function icon() {
  return png(64, (x, y) => {
    const i = Math.floor((x - 8) / 6),
      j = Math.floor((y - 8) / 6);
    return [
      ...(i < 0 || i >= 8 || j < 0 || j >= 8
        ? [16, 31, 48]
        : i === 2 && j === 5
          ? [255, 222, 74]
          : (i === 2 && j >= 1 && j <= 4) || (j === 5 && i > 2 && i < 7)
            ? [43, 193, 176]
            : (i === 1 && j === 1) || (i === 3 && j === 1) || (i === 2 && j === 0)
              ? [255, 107, 61]
              : x % 6 === 2 || y % 6 === 2
                ? [46, 77, 102]
                : [28, 48, 71]),
      255,
    ];
  });
}
export function build(stage, out) {
  const keys = variants[stage];
  if (!Array.isArray(keys)) throw Error('Unknown Plumb variant');
  writePair(
    out,
    'plumb',
    stage,
    keys.slice(0, 4),
    (bp, rp) => {
      bp('pack_icon.png', icon());
      rp('pack_icon.png', icon());
      if (stage === 'board' || stage === 'preview') {
        const script = (name) => readFileSync(new URL(name, import.meta.url));
        bp('scripts/main.js', script(stage + '.js'));
        bp('scripts/tile.js', script('tile.js'));
        bp('scripts/placement.js', script('placement.mjs'));
        art(rp, stage === 'board');
        return;
      }
      bp('scripts/cases.js', '/** @type {string} */\nexport const stage = ' + JSON.stringify(stage) + ';\n');
      bp('scripts/main.js', readFileSync(new URL('probe.js', import.meta.url)));
    },
    stage,
    { description: 'Structure rotation survey', script: { uuid: keys[4], version: '2.12.0' } },
  );
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4)
    throw Error('Usage: node build.mjs <matrix|world|board|preview> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
