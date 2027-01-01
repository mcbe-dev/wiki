import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';

const releases = JSON.parse(readFileSync('projects/releases.json', 'utf8'));
const roots = ['docs/showcase', 'i18n/en/docusaurus-plugin-content-docs/current/showcase'];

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
  for (const [id, { version, files, editions }] of Object.entries(releases)) {
    assert.match(version, /^\d+\.\d+\.\d+$/, id);
    assert.equal(new Set(files.map(file => file.name)).size, files.length, id);
    assert.deepEqual(new Set(files.map(file => file.edition)), new Set(editions ? Object.keys(editions) : [undefined]), id);
    for (const { title, detail } of Object.values(editions ?? {})) {
      assert.ok(title.ko && title.en && detail.ko && detail.en, id);
    }
    for (const { name, size, label } of files) {
      assert.ok(name.includes(version), name);
      assert.match(name, /^[\w.-]+\.(mcworld|mcaddon)$/);
      assert.ok(size > 0, name);
      assert.ok(label.ko && label.en, name);
    }
  }
});

test('each STARWELL edition offers both world modes and a standalone add-on', () => {
  const { version, files } = releases.starwell;
  for (const edition of ['standard', 'lite']) {
    const base = 'Starwell-' + version + (edition === 'lite' ? '-lite' : '');
    assert.deepEqual(files.filter(f => f.edition === edition).map(f => f.name),
      [base + '-beta.mcworld', base + '-stable.mcworld', base + '.mcaddon']);
  }
});
