import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import remarkEnglishHeadingIds from '../src/plugins/remark-english-heading-ids.mjs';

const heading = (depth, value) => ({ type: 'heading', depth, children: [{ type: 'text', value }] });

function run(korean, english) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ids-'));
  const [root, enRoot] = ['ko', 'en'].map((l) => path.join(d, l));
  fs.mkdirSync(root);
  fs.mkdirSync(enRoot);
  fs.writeFileSync(path.join(enRoot, 'a.mdx'), english);
  const tree = { type: 'root', children: korean };
  remarkEnglishHeadingIds({ root, enRoot })(tree, { path: path.join(root, 'a.mdx') });
  return tree.children.map((n) => (n.type === 'heading' ? n.data.hProperties.id : 'old:' + n.attributes[0].value));
}

test('Korean headings take the English ID and keep the old one as an anchor', () => {
  const ids = run([heading(1, '제목'), heading(2, '예시'), heading(2, '예시'), heading(2, 'API')], '# Title\n## Sample\n## Sample\n## API\n');
  assert.deepEqual(ids, ['title', 'old:예시', 'sample', 'old:예시-1', 'sample-1', 'api']);
});

test('a different outline stops the build', () => {
  assert.throws(() => run([heading(2, '가')], '### A\n'), /headings do not match/);
});
