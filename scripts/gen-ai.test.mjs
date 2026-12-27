import test from 'node:test';
import assert from 'node:assert/strict';
import { catalogErrors, downloadIds, route } from './gen-ai.mjs';
import remarkJsonFragments from '../src/plugins/remark-json-fragments.mjs';

test('doc routes preserve chapter names and handle locale roots', () => {
  assert.equal(route('index', 'ko'), '');
  assert.equal(route('index', 'en'), 'en/');
  assert.equal(route('design/index', 'ko'), 'design/');
  assert.equal(route('internals/findings-index', 'en'), 'en/internals/findings-index/');
});

test('download inventory ignores code samples and MDX comments', () => {
  const text = [
    '<AddonDownload id="real" />', '<AddonDownload\n id="real" />',
    '`<AddonDownload id="inline" />`', '{/* <AddonDownload id="comment" /> */}',
    '```mdx', '<AddonDownload id="example" />', '```',
  ].join('\r\n');
  assert.deepEqual(downloadIds(text), ['real']);
});

test('both language indexes and articles cover exactly the published packs', () => {
  const row = { id: 'design/index', ko: { addons: ['a'] }, en: { addons: ['a'] } };
  const indexes = { ko: '`a`', en: '`a`' };
  assert.deepEqual(catalogErrors(['a'], [row], indexes), []);
  row.en.addons = ['old'];
  const errors = catalogErrors(['a', 'b'], [row], indexes).join('\n');
  assert.match(errors, /missing AddonDownload for a/);
  assert.match(errors, /missing b in design/);
  assert.match(errors, /unknown AddonDownload old/);
  assert.match(errors, /translated download IDs differ/);
});

test('object members get localized labels without editing code or explicit titles', () => {
  for (const en of [false, true]) {
    const fragment = { type: 'code', lang: 'jsonc', value: '"a": 1 // note' };
    const complete = { type: 'code', lang: 'json', value: '{"a": 1}' };
    const titled = { ...fragment, meta: 'title="Original"' };
    remarkJsonFragments({ en })({ children: [fragment, complete, titled] });
    assert.match(fragment.meta, en ? /Object members/ : /객체 속성/);
    assert.equal(fragment.value, '"a": 1 // note');
    assert.equal(complete.meta, undefined);
    assert.equal(titled.meta, 'title="Original"');
  }
});
