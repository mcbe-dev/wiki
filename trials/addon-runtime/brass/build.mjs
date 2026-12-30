import { pathToFileURL } from 'node:url';
import { writePair } from '../braid/pack.mjs';
import { bench } from './bench.mjs';
import { tap } from './tap.mjs';
const variants = {
  long: [
    'd35e3fe9-5114-4a12-8eec-6b01b514e583',
    'aa285acf-5a2a-4cf8-81a7-c821517c3851',
    '91dadd59-0be7-4a39-8c9a-69eed097a950',
    'e28623ec-ac79-4daf-b51f-8adac9603db0',
  ],
  fountain: [
    'cc2004a5-2aad-4a26-915a-31075e82d553',
    '2b97a0c6-8652-4a8c-9df0-cc689b547adb',
    '6b433507-7f96-40a0-b64d-c21669eb51b8',
    'f4ff92c7-279a-4a1b-9b0d-d028fed8d20d',
  ],
  world: [
    'f98bad8c-1dc3-4fd8-8d7d-9a9c5f86df50',
    'cc132432-ee4f-4a7d-9335-a30bf616a3e4',
    '8a7daec9-4704-431a-b550-7e3df04de7c2',
    'bcb59ee3-dd5d-40a9-9af0-2a536153b0a5',
  ],
  bound: [
    '98a700f4-cfb7-4c9e-94ef-198075210bb2',
    '722c4e06-dea2-416e-9961-44bd44b89d0e',
    'aa5a0464-3363-4c1c-90d0-aa6201adfb22',
    '19a9724f-a59b-4996-8869-1eed076a304d',
  ],
  witness: [
    'e0b92468-00a3-4cf8-8ecf-e509b7400ca5',
    '35315efa-343f-4965-bb93-800959f86f70',
    'a659d6a7-2bdc-48fb-a4e6-48f993a5bc44',
    '23aa636a-3ad2-4806-9ab7-0235bf1b062b',
  ],
  tap: [
    '80b5636f-0248-48bc-9995-3521d63f8cd4',
    '40ea512d-3947-4023-b5e5-8ee6ae63c84b',
    'c275e01b-b6be-4255-83c8-26e192241c31',
    '56eafe32-636e-481c-835e-f4fc14829f9c',
  ],
  bench: [
    'e3acf1a2-1fab-4de7-b928-e0e41b4822fd',
    'bac0deb9-8e2c-46dd-ac2e-ff5bbc6a8e22',
    '90edf94d-3705-4b75-a808-b4ca85da9960',
    '2aa88a75-879d-4365-aff8-50482ca66899',
  ],
  local: [
    '391c2c1c-8ed6-438c-b562-4ee702ef864d',
    '40150e9d-517e-4101-94f6-f15baebc9421',
    'c20ffdcf-f9cb-4060-aefa-ed192372fd59',
    '9a5a7308-e83f-4ea7-bd38-ce33ca3b94d7',
  ],
};
export function build(stage, out) {
  const make = ['tap', 'fountain'].includes(stage) ? tap : bench;
  writePair(out, 'brass', stage, variants[stage], (bp, rp) => make(bp, rp, stage));
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4)
    throw Error('Usage: node build.mjs <bench|local|witness|world|bound|long|tap|fountain> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
