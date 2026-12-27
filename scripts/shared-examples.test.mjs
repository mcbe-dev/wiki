import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {compileSync} from '@mdx-js/mdx';

const read = file => readFileSync(file, 'utf8').replaceAll('\r', '');
const roots = ['docs', 'i18n/en/docusaurus-plugin-content-docs/current'];

test('shared MDX examples compile and are rendered at each import site', () => {
  const examples = new Map();
  for (const file of readdirSync('src/examples').filter(f => f.endsWith('.mdx'))) {
    const path = 'src/examples/' + file;
    const source = read(path);
    assert.match(source, /^```[^\n]*\n[\s\S]+\n```\s*$/, path);
    compileSync(source);
    examples.set(path, new Set());
  }
  for (const root of roots) {
    for (const name of readdirSync(root, {recursive: true}).filter(f => f.endsWith('.mdx'))) {
      const source = read(root + '/' + name);
      for (const [, component, file] of source.matchAll(/^import (\w+) from ['"]@site\/(src\/examples\/[^'"]+)['"]/gm)) {
        assert.ok(examples.has(file), name + ' imports missing ' + file);
        assert.ok(source.includes('<' + component + ' />'), name + ' does not render ' + component);
        examples.get(file).add(root + '/' + name);
      }
    }
  }
  for (const [file, sites] of examples) assert.ok(sites.size, 'Unused example: ' + file);
});

test('surface example handles deferred property errors without swallowing other errors', () => {
  const snippet = read('src/examples/ReadSurface.mdx').split('\n').slice(1, -2).join('\n');
  const readSurface = Function(snippet + '\nreturn readSurface;')();
  const probe = getTopmostBlock => readSurface({ getTopmostBlock }, 5, 7, 210);
  assert.deepEqual(probe(() => undefined), {state: 'empty'});
  assert.deepEqual(probe(({x,z}, y) => {
    assert.deepEqual([x,z,y], [5,7,210]);
    return {y, typeId: 'minecraft:gold_block'};
  }), {state: 'found', y: 210, typeId: 'minecraft:gold_block'});
  const unloaded = Object.assign(new Error(), {name: 'LocationInUnloadedChunkError'});
  assert.deepEqual(probe(() => ({get typeId() { throw unloaded; }})), {state: 'unloaded'});
  assert.throws(() => probe(() => { throw new RangeError(); }), RangeError);
});
