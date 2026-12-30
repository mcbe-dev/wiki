import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build, primary, ui } from '../trials/addon-runtime/first-ink.mjs';

const file = path => readFileSync(new URL('../' + path, import.meta.url));
const source = path => file(path).toString().replaceAll('\r\n', '\n');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const script = source('trials/addon-runtime/first-ink.js');
const records = JSON.parse(source('trials/addon-runtime/results/first-ink.json'));
const forms = run => records.forms.filter(f => f.run === run);

function model() {
  const callbacks = [], replies = [], messages = [];
  let handle, leave;
  const p = { typeId: 'minecraft:player', isValid: true, id: 'test', sendMessage: text => messages.push(text) };
  const system = {
    afterEvents: { scriptEventReceive: { subscribe(fn) { handle = fn; } } },
    runTimeout(fn, delay) { assert.equal(delay, 6); callbacks.push(fn); },
  };
  const world = { afterEvents: { playerLeave: { subscribe(fn) { leave = fn; } } } };
  class ModalFormData {
    fields = [];
    title(s) { this.caption = s; return this; }
    textField(s) { this.fields.push(s); return this; }
    toggle(s) { this.fields.push(s); return this; }
    submitButton(s) { this.submit = s; return this; }
    show(player) {
      assert.equal(player, p);
      return new Promise(resolve => replies.push({ form: this, resolve }));
    }
  }
  const body = script.replace(/^import \{ (.*) \} from '.*';$/gm, 'const { $1 } = api;')
    .replace('export function read', 'function read');
  const read = new Function('api', body + '\nreturn read;')({ system, world, ModalFormData });
  const issue = message => {
    handle({ id: 'aw:ink', message, sourceEntity: p });
    callbacks.shift()();
  };
  return { issue, read, messages, replies, leave: () => leave({ playerId: p.id }) };
}

test('The initial control follows the stock list and only the first field is a listener', () => {
  const patch = ui.custom_form_scrolling_content.modifications[0];
  assert.equal(patch.operation, 'insert_after');
  assert.equal(patch.control_name, 'generated_form');
  const row = patch.value[0].ink_entry;
  assert.equal(row.collection_name, 'custom_form');
  assert.equal(row.factory, undefined);
  assert.equal(row.controls[1]['ink_line@common.text_edit_box'], primary);
  assert.equal(primary.always_listening, true);
  assert.equal(primary.$text_box_name, 'custom_input');
  assert.equal(primary.collection_index, 0);
  assert.equal(primary.$text_edit_box_content_binding_name, '#custom_input_text');
  assert.equal(primary.$text_edit_box_binding_condition, 'visible');
  assert.equal(primary.$text_edit_box_placeholder_binding_condition, 'visible');
  assert.deepEqual(primary.bindings.slice(2).map(b => b.target_property_name), ['#visible','#enabled']);
  assert.equal(primary.bindings[2].source_property_name, primary.bindings[3].source_property_name);
  assert.equal(row.bindings.at(-1).source_property_name, primary.bindings[2].source_property_name);
  const gate = row.controls[2].more;
  assert.equal(gate.factory.control_name, 'server_form.paper_field');
  assert.equal(gate.bindings.at(-1).target_property_name, '#collection_length');
  assert.match(gate.bindings.at(-1).source_property_name, /Two lines\|Check ink/);
  const second = ui.paper_field.controls[1]['paper_line@common.text_edit_box'];
  assert.equal(second.collection_index, 1);
  assert.equal(second.always_listening, undefined);
  const sample = source('src/examples/FirstInk.mdx').split('```json\n')[1].split('\n```')[0];
  assert.deepEqual(JSON.parse(sample), { 'ink_line@common.text_edit_box': primary });
});

test('The script and UI agree on captions and row positions', async () => {
  const m = model();
  for (const [mode, name, submit, fields, values] of [
    ['open','First Ink','Check ink',['Ink'],['Ink']],
    ['pair','Two lines','Check ink',['Ink','Paper'],['Blue','Red']],
    ['same','First Ink','Done',['Ink'],['']],
    ['stock','Stock card','Check ink',['Ink'],['']],
    ['toggle','Plain switch','Check ink',['Light'],[false]],
  ]) {
    m.issue(mode);
    const { form, resolve } = m.replies.at(-1);
    assert.deepEqual([form.caption, form.submit, form.fields], [name, submit, fields]);
    const route = primary.bindings.at(-1).source_property_name;
    assert.equal(route.includes(name + '|' + submit), mode === 'open' || mode === 'pair');
    resolve({ canceled: false, formValues: values });
    await Promise.resolve();
  }
  assert.deepEqual(m.messages, ['Ink | Ink','Ink | Blue | Red','Ink | (empty)','Ink | (empty)','Light | false']);
});

test('Reject malformed input and ignore duplicate, canceled and stale form replies', async () => {
  const m = model();
  for (const a of [undefined, [], [1], ['abc','def'], ['Any1'], ['X'.repeat(13)], [null]]) {
    assert.equal(m.read(a, 1), undefined);
  }
  assert.equal(m.read(['A'.repeat(12)], 1), 'A'.repeat(12));
  m.issue('open');
  m.issue('pair');
  assert.equal(m.replies.length, 1);
  m.replies[0].resolve({ canceled: true, formValues: ['Ink'] });
  await Promise.resolve();
  m.issue('open');
  m.leave();
  m.replies[1].resolve({ canceled: false, formValues: ['Ink'] });
  await Promise.resolve();
  assert.deepEqual(m.messages, ['Card closed']);
});

test('Rebuild the distributed pack and compare the diagnostic variants to the recorded files', t => {
  const root = mkdtempSync(join(tmpdir(), 'first-ink-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const out = join(root, 'build');
  build(out);
  assert.throws(() => build(out), { code: 'EEXIST' });
  const read = (...path) => readFileSync(join(out, ...path));
  const zip = unzipSync(read('FirstInk.mcaddon'));
  assert.equal(Object.keys(zip).length, 7);
  for (const [key, bytes] of Object.entries(zip)) {
    const [prefix, ...path] = key.split('/');
    const type = prefix === 'InkBP' ? 'behavior_packs' : 'resource_packs';
    assert.deepEqual(Buffer.from(bytes), read('ink', type, 'ink', ...path));
  }
  assert.equal(Buffer.from(zip['InkBP/scripts/main.js']).toString(), script);
  assert.match(script, /const diagnostic = false;/);
  for (const [folder, run] of [['ink','release'], ['trace','stable'], ['stock','stock']]) {
    const entry = records.runs.find(r => r.run === run);
    const bp = name => read(folder, 'behavior_packs', folder, name);
    const rp = name => read(folder, 'resource_packs', folder, name);
    assert.equal(digest(bp('scripts/main.js')), entry.script);
    const manifest = JSON.parse(bp('manifest.json'));
    assert.equal(manifest.header.uuid, entry.ids[0]);
    assert.deepEqual(manifest.dependencies.slice(0, 2), [
      { module_name: '@minecraft/server', version: '2.12.0' },
      { module_name: '@minecraft/server-ui', version: '2.4.0' },
    ]);
    if (folder === 'stock') {
      assert.equal(entry.ui, null);
      assert.deepEqual(JSON.parse(read(folder, 'world_resource_packs.json')), []);
    } else {
      const header = JSON.parse(rp('manifest.json')).header;
      assert.equal(header.uuid, entry.ids[1]);
      assert.equal(manifest.dependencies[2].uuid, header.uuid);
      assert.equal(digest(rp('ui/server_form.json')), entry.ui);
    }
  }
});

test('Separate the pilot layouts and compare their actual one-input replies', () => {
  const rows = forms('pilot');
  assert.equal(rows.length, 34);
  assert.deepEqual(rows.map(f => f.row[0]), [
    '', '', 'Ink', '', '', '', '', '',
    'Ink', '', '', '', 'Blue',
    'Ink', 'Blue', 'Red', 'Ink', 'Ink',
    'Ink', '', 'Red', '',
    'Ink', 'Blue', '', '',
    'Ink', 'Blue', '', '',
    'Ink', 'Blue', '', 'Ink',
  ]);
  for (const f of rows) assert.deepEqual(f.kinds, ['input']);
  assert.equal(rows[4].title, 'Combined card');
  assert.equal(rows[12].op, 'move away, Up, type Blue');
});

test('Recorded submissions keep unrelated forms independent of the listener', () => {
  assert.equal(records.forms.length, 46);
  const stable = forms('stable');
  assert.deepEqual(stable.map(f => f.row), [['Ink'], ['Blue'], ['Blue','Red'], ['Ink'], [''], [''], [false], null]);
  assert.equal(stable[7].cancel, 0);
  assert.equal(stable[7].api.reason, 'UserClosed');
  assert.deepEqual(stable[7].op, 'type Mint, Esc twice');
  assert.equal(stable[5].title, stable[0].title);
  assert.notEqual(stable[5].submit, stable[0].submit);
  assert.deepEqual(stable[6].kinds, ['toggle']);
  assert.deepEqual(forms('stock').map(f => f.row), [['Ink'], ['']]);
  assert.deepEqual(forms('release').map(f => f.row), [['Blue'], ['Ink','Red']]);
  for (const f of records.forms) {
    assert.ok(f.request < f.response);
    if (f.run === 'release') assert.equal(f.api, undefined);
    else assert.deepEqual(f.api.values, f.row);
  }
});

test('All public captures are linked in both languages and match the recorded request or chat control', () => {
  const tags = new Set(records.screens.map(shot => shot.tag));
  assert.equal(tags.size, records.screens.length);
  for (const shot of records.screens) {
    const bytes = file('static/img/design/addon-runtime/first-ink-' + shot.tag + '.jpg');
    assert.equal(digest(bytes), shot.sha256);
    assert.equal(bytes.length, shot.bytes);
    if (shot.run === 'chat') {
      assert.equal(shot.request, null);
      assert.equal(shot.tag, 'pilot-chat');
    } else {
      assert.ok(forms(shot.run).some(f => f.request === shot.request && f.id === shot.id));
    }
  }
  for (const dir of ['docs','i18n/en/docusaurus-plugin-content-docs/current']) {
    const guide = source(dir + '/server-ui/reskinning-server-forms.mdx');
    assert.match(guide, /### First Ink/);
    assert.match(guide, /<FirstInk \/>/);
    const links = Array.from(guide.matchAll(/\/img\/design\/addon-runtime\/first-ink-([-\w]+)\.jpg/g), m => m[1]);
    assert.deepEqual(new Set(links), tags);
    assert.match(source(dir + '/server-ui/modal-forms.mdx'), /reskinning-server-forms.mdx#first-ink/);
  }
});
