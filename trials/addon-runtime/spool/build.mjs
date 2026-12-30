import { pathToFileURL } from 'node:url';
import { writePair } from '../braid/pack.mjs';
import { probe } from './probe.mjs';
import { compare, arm } from './facing.mjs';

const variants = {
  ready: [
    '0a89aea5-a2b3-4bb6-a432-1378bffababd',
    'd73eb62d-4230-46fc-b763-34fb23a5e7d6',
    '9b7ecc40-9877-46be-8727-350f4ba1583e',
    '913dda7f-ac38-42ea-aed0-1e61f06e6e26',
  ],
  early: [
    'f69c5d24-9381-4e7b-88bb-1902e81dd5eb',
    'a91cf07d-9980-4415-9eda-ac79b48ee168',
    'dbfde51a-c023-4a2a-b976-1a90f14236b0',
    '9c6393a9-1044-49cb-8967-e11cb1baab25',
  ],
  syntax: [
    '06e99bc3-9238-4d30-9c48-cb17b5040a46',
    '06f92f12-8585-4a9f-88f6-457cc7893026',
    'bfe983ba-53f6-4a3e-b0e3-5531c8499416',
    'a2ee22d1-7f20-4ff5-89a9-f2a242a24cef',
  ],
  facing: [
    '60a8508d-2f3c-46f8-9de4-b80ee621e3fd',
    'd21501ab-bbb5-402b-9156-3535521aff27',
    'c8c9e210-433b-44e5-bb14-919e9daf6f5d',
    '50229145-d1a6-497c-9d86-e40308899e80',
  ],
  arm: [
    '8e348851-bb0b-4341-8feb-780793dfc3b0',
    '0748b4b9-70b0-45d2-8461-5c2d9520f84d',
    '2de22621-4124-443c-b65d-8146f9b371df',
    '31dd3f6c-a421-4e03-873b-9d054aac4071',
  ],
  probe: [
    'daf7f69f-fe01-4e6b-9b51-5d74f56f4ddd',
    'a9f6e6d4-d5c0-4464-90b8-57888f1a4ad9',
    '151aca86-b57c-4c68-a02d-5b43b2277720',
    'd89cf40c-7d15-4470-9577-421cdde33dce',
  ],
};

export function build(stage, out) {
  const make = { probe, syntax: compare, facing: compare, arm, ready: arm, early: arm }[stage];
  writePair(out, 'spool', stage, variants[stage], (bp, rp) => make(bp, rp, stage));
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4)
    throw Error('Usage: node build.mjs <probe|syntax|facing|arm|ready|early> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
