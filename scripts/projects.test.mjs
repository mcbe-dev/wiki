import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const releases = JSON.parse(readFileSync('projects/releases.json', 'utf8'));
const roots = ['docs/projects', 'i18n/en/docusaurus-plugin-content-docs/current/projects'];

test('every project has a release, a source folder and a listed page in both languages', () => {
  const folders = readdirSync('projects', { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
  assert.deepEqual(folders.sort(), Object.keys(releases).sort());
  for (const id of folders) {
    for (const root of roots) {
      assert.ok(readFileSync(`${root}/${id}.mdx`, 'utf8').includes(`<ProjectDownload id="${id}" />`), `${root}/${id}`);
      assert.ok(readFileSync(`${root}/index.mdx`, 'utf8').includes(`(./${id}.mdx)`), `${root}/index`);
    }
    assert.ok(existsSync(`projects/${id}/README.md`), id);
  }
});

test('release files carry the released version, a size and both labels', () => {
  for (const [id, { version, files }] of Object.entries(releases)) {
    assert.match(version, /^\d+\.\d+\.\d+$/, id);
    for (const { name, size, label } of files) {
      assert.ok(name.includes(version), name);
      assert.match(name, /^[\w.-]+\.(mcworld|mcaddon)$/);
      assert.ok(size > 0, name);
      assert.ok(label.ko && label.en, name);
    }
  }
});
