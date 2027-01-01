import { pathToFileURL } from 'node:url';
import { writePair } from './pack.mjs';
import { make } from './signal.mjs';
import { chart } from './chart.mjs';
import { axis } from './axis.mjs';

const ids = {
  strict: [
    '21e5f5c1-1b71-458e-b2c9-803e293b0cca',
    '390f4ee0-b2c2-4267-b358-af08e458d98f',
    '4afb4d62-27f5-487d-9cad-5dd013a51fac',
    '84f09126-cdba-43c2-891b-76ef2f64c0f4',
  ],
  axis: [
    '81102bfa-d70f-4210-9f18-34ded9b2cf36',
    '42d62ba3-2f32-4cc3-a139-11bb85b0f56a',
    '790fdec4-6f20-49ec-94c7-7347ec4aa5b5',
    'f0999c53-778f-44d4-b68c-67bcad03d96a',
  ],
  bright: [
    '313d6224-f5fd-4d62-ab88-738cc1271afc',
    '88913987-dc64-49b7-9709-876317eeaae5',
    '5278f0bc-659d-42f1-912a-8312c2be6438',
    '603a9996-0f96-4e39-a345-a7723826d230',
  ],
  bench: [
    '80c82020-41cd-4497-96df-bd75ce59a123',
    '5d3772bb-c6c8-4b6f-ad27-6afe5bf580df',
    'f6f20d1f-aeb0-40d3-87bd-597053c1df99',
    'b688fc52-8abb-4523-97f8-602c524edc56',
  ],
  lamp: [
    '710bba28-acbc-4a1d-a51a-551ce8326839',
    'c54605cb-a938-498a-8ce2-38953c20476a',
    'a6c00c14-c4e7-4640-9f35-5ac403fe1299',
    '396b7788-336a-46a0-a845-3913801c8c06',
  ],
  scalar: [
    'be747294-1114-4522-8e01-91152f00b6da',
    '5f781a1c-0a32-4eee-9a4c-618118bc33dc',
    'fec82d83-9b13-42d5-a195-fa3063ba8db0',
    '12ad44d4-51d3-4fa4-b3b0-d25b0dad641e',
  ],
};

export function build(stage, directory) {
  writePair(
    directory,
    'braid',
    stage,
    ids[stage],
    (bp, rp) => {
      if (stage === 'axis') return axis(bp, rp);
      make(bp, rp, stage);
      if (stage !== 'lamp' && stage !== 'scalar') chart(bp, rp, stage !== 'bench');
    },
    stage === 'scalar' ? 'lamp' : stage,
  );
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  if (process.argv.length !== 4)
    throw Error('Usage: node build.mjs <bench|axis|bright|strict|scalar|lamp> <new-folder>');
  build(process.argv[2], process.argv[3]);
}
