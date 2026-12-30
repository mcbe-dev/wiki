import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build, fields, ui } from '../trials/addon-runtime/twin-signals.mjs';

const file = path => readFileSync(new URL('../' + path, import.meta.url));
const source = path => file(path).toString().replaceAll('\r\n', '\n');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const main = source('trials/addon-runtime/twin-signals.js');
const data = JSON.parse(source('trials/addon-runtime/results/twin-signals.json'));
const pairs = (a = 'Pine', n = 2, b = 'Lake', m = 8) => [null, a, n, null, null, b, m];
const byRun = run => data.forms.filter(item => item.run === run);
const edited = pairs('Echo', 9, 'Rose', 3);
const types = ['header','input','slider','divider','label','input','slider'];

function model() {
  const messages = [], requests = [], callbacks = [];
  const player = { id: 'local', typeId: 'minecraft:player', isValid: true, sendMessage: t => messages.push(t) };
  let handle, leave;
  const system = {
    afterEvents: { scriptEventReceive: { subscribe: f => { handle = f; } } },
    runTimeout(fn, ticks) { assert.equal(ticks, 6); callbacks.push(fn); },
  };
  const world = { afterEvents: { playerLeave: { subscribe: f => { leave = f; } } } };
  class ModalFormData {
    rows = [];
    title(s) { this.caption = s; return this; }
    submitButton(s) { this.submit = s; return this; }
    header() { this.rows.push(['header']); return this; }
    label() { this.rows.push(['label']); return this; }
    divider() { this.rows.push(['divider']); return this; }
    textField(name, placeholder, options) { this.rows.push(['input', options?.defaultValue]); return this; }
    slider(name, min, max, options) {
      assert.deepEqual([min, max], [0, 10]);
      this.rows.push(['slider', options.defaultValue]);
      return this;
    }
    show(p) {
      assert.equal(p, player);
      return new Promise((resolve, reject) => requests.push({ form: this, resolve, reject }));
    }
  }
  const local = main.replace(/^import \{ (.*?) \} from '.*';$/gm, 'const { $1 } = api;')
    .replace('export function decode', 'function decode');
  const decode = new Function('api', local + '\nreturn decode;')({ system, world, ModalFormData });
  const issue = message => {
    handle({ id: 'aw:twin', message, sourceEntity: player });
    callbacks.shift()();
  };
  return { requests, messages, decode, issue, leave: () => leave({ playerId: player.id }) };
}

test('The shipped editor reserves seven original positions and keeps UI selection independent', () => {
  const m = model();
  m.issue('open');
  const f = m.requests[0].form;
  assert.deepEqual(f.rows.map(r => r[0]), types);
  assert.deepEqual(f.rows.map(r => r[1] ?? null), pairs());
  assert.equal(f.caption + '|' + f.submit, 'Twin Signals 7|Save both');
  const gate = ui.tw_gate;
  assert.equal(gate.factory.control_name, 'server_form.tw_fields');
  assert.equal(gate.bindings.at(-1).target_property_name, '#collection_length');
  assert.match(gate.bindings.at(-1).source_property_name, /Twin Signals 7\|Save both/);
  assert.deepEqual(gate.bindings.slice(0,2).map(c => c.binding_name), ['#title_text','#submit_text']);
  assert.equal(ui.generated_contents.modifications[0].value.at(-1).target_property_name, '#visible');
  assert.equal(ui.custom_form_scrolling_content.modifications[0].operation, 'insert_front');
  assert.equal(JSON.stringify(ui).includes('button.submit_custom_form'), false);
});

test('Each per-column stack reads a different pair of original input and slider rows', () => {
  const blue = fields.controls[0].blue_column, amber = fields.controls[2].amber_column;
  for (const [col, index] of [[blue, 5],[amber, 1]]) {
    assert.equal(col.collection_name, 'custom_form');
    const [tag, level] = col.controls.slice(1).map(row => Object.values(row)[0]);
    assert.deepEqual([tag.collection_index, level.collection_index], [index, index + 1]);
    for (const binding of [tag,level]) assert.equal(binding.$label_bindings[0].binding_condition, 'always');
    assert.equal(tag.$text_edit_box_binding_condition, 'always');
    assert.equal(level.$slider_binding_condition, 'always');
  }
  const example = source('src/examples/TwinSignals.mdx');
  const excerpt = example.split('```json\n')[1].split('\n```')[0];
  assert.deepEqual(JSON.parse(excerpt), { ...blue, controls: blue.controls.slice(1) });
  assert.ok(main.includes(example.split('```js\n')[1].split('\n```')[0]));
});

test('Only complete submissions with valid tags and numeric values are accepted', () => {
  const { decode } = model();
  const good = pairs('Rose', 0, 'Sky', 10);
  assert.deepEqual(decode(good), { amber: 'Rose', amberLevel: 0, blue: 'Sky', blueLevel: 10 });
  assert.deepEqual(decode(good.map(x => x ?? undefined)), decode(good));
  for (const bad of [null, {}, [], [...good, undefined], good.slice(1)]) assert.equal(decode(bad), undefined);
  for (const [indices, bad] of [
    [[1,5], ['', 'X1', 'NineWords', '  ', 123, null]],
    [[2,6], [-1, 11, 2.5, Infinity, NaN, '2', true, undefined]],
    [[0,3,4], ['injected', 0, false]],
  ]) for (const index of indices) for (const value of bad) {
    const copy = good.slice();
    copy[index] = value;
    assert.equal(decode(copy), undefined);
  }
});

test('Closing, rejected input, duplicate requests and a stale answer after leave preserve session boundaries', async () => {
  const m = model();
  m.issue('open');
  m.issue('open');
  assert.equal(m.requests.length, 1);
  m.requests[0].resolve({ canceled: false, formValues: edited });
  await Promise.resolve();
  assert.match(m.messages.at(-1), /Amber Echo 9 .* Blue Rose 3/);
  for (const response of [
    { canceled: true, formValues: pairs() },
    { canceled: false, formValues: pairs('Echo', 4, 'X1', 3) },
    { canceled: false, formValues: undefined },
  ]) {
    m.issue('open');
    m.requests.at(-1).resolve(response);
    await Promise.resolve();
    m.issue('read');
    assert.equal(m.messages.at(-1), 'Amber Echo 9 | Blue Rose 3');
  }
  m.issue('open');
  const pending = m.requests.at(-1);
  m.leave();
  m.issue('same');
  const single = m.requests.at(-1);
  assert.equal(single.form.rows.length, 1);
  assert.equal(single.form.submit, 'Done');
  pending.resolve({ canceled: false, formValues: edited });
  await Promise.resolve();
  single.resolve({ canceled: false, formValues: ['Test'] });
  await Promise.resolve();
  m.issue('read');
  assert.equal(m.messages.at(-1), 'Amber Pine 2 | Blue Lake 8');
});

test('The archive and the contrasting worlds reproduce the final measured files', t => {
  const root = mkdtempSync(join(tmpdir(), 'twin-signals-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const out = join(root, 'build');
  build(out);
  assert.throws(() => build(out), { code: 'EEXIST' });
  const read = (...path) => readFileSync(join(out, ...path));
  const kit = unzipSync(read('TwinSignals.mcaddon'));
  assert.deepEqual(Object.keys(kit).sort(), [
    'TwinBP/manifest.json', 'TwinBP/pack_icon.png', 'TwinBP/scripts/main.js',
    'TwinRP/manifest.json', 'TwinRP/pack_icon.png', 'TwinRP/textures/aw_twin/amber.png',
    'TwinRP/textures/aw_twin/blue.png', 'TwinRP/ui/server_form.json',
  ]);
  for (const [key, bytes] of Object.entries(kit)) {
    const [prefix, ...path] = key.split('/');
    const group = prefix === 'TwinBP' ? 'behavior_packs' : 'resource_packs';
    assert.deepEqual(Buffer.from(bytes), read('twin', group, 'twin', ...path));
  }
  assert.equal(Buffer.from(kit['TwinBP/scripts/main.js']).toString(), main);
  assert.match(main, /const diagnostic = false;/);
  for (const [folder, run] of [['twin','release'], ['scope','stable'], ['stock','stock']]) {
    const record = data.runs.find(item => item.run === run);
    const bp = name => read(folder, 'behavior_packs', folder, name);
    const rp = name => read(folder, 'resource_packs', folder, name);
    const behavior = JSON.parse(bp('manifest.json'));
    assert.equal(behavior.header.uuid, record.ids[0]);
    assert.deepEqual(behavior.dependencies.slice(0, 2), [
      { module_name: '@minecraft/server', version: '2.12.0' },
      { module_name: '@minecraft/server-ui', version: '2.4.0' },
    ]);
    assert.equal(digest(bp('scripts/main.js')), record.script);
    if (folder === 'stock') {
      assert.deepEqual(JSON.parse(read(folder, 'world_resource_packs.json')), []);
      assert.equal(behavior.dependencies.length, 2);
      assert.equal(record.ui, null);
    } else {
      const resources = JSON.parse(rp('manifest.json'));
      assert.equal(resources.header.uuid, record.ids[1]);
      assert.deepEqual(behavior.dependencies[2], { uuid: record.ids[1], version: resources.header.version });
      assert.equal(digest(rp('ui/server_form.json')), record.ui);
    }
  }
});

test('Preserve packet, typed API and session observations as separate checks', () => {
  assert.equal(data.forms.length, 35);
  for (const record of data.forms) {
    assert.ok(record.request < record.response);
    if (record.run === 'release') assert.equal(record.api, undefined);
    else assert.deepEqual(record.api.values, record.row);
  }
  const stable = byRun('stable');
  assert.equal(stable.length, 9);
  const [left, right, close, invalid, max, reverse, same, solo, plain] = stable;
  assert.deepEqual(left.before, pairs());
  assert.deepEqual(left.row, pairs('Pine', 2, 'Rose', 3));
  assert.deepEqual(right.before, left.row);
  assert.deepEqual(right.row, edited);
  assert.deepEqual(right.api.types, ['undefined','string','number','undefined','undefined','string','number']);
  assert.deepEqual([close.cancel, close.api.reason, close.row], [0, 'UserClosed', null]);
  assert.deepEqual(invalid.before, edited);
  assert.deepEqual(invalid.row, pairs('Echo', 4, 'X1', 3));
  assert.deepEqual(max.before, edited);
  assert.deepEqual(max.row, pairs('Echo', 10, 'Rose', 0));
  assert.deepEqual(reverse.before, max.row);
  assert.deepEqual(reverse.row, pairs('Echo', 0, 'Rose', 10));
  assert.equal(same.title, right.title);
  assert.notEqual(same.submit, right.submit);
  assert.notEqual(solo.title, right.title);
  assert.notEqual(solo.submit, right.submit);
  assert.deepEqual(same.row, ['Test']);
  assert.deepEqual(solo.row, ['Test']);
  assert.notEqual(plain.title, right.title);
  assert.equal(plain.submit, right.submit);
  assert.deepEqual(plain.row, reverse.row);
  assert.deepEqual(byRun('stock').map(e => e.row), [pairs(), ['Test']]);
  const shipped = byRun('release');
  assert.deepEqual(shipped.map(e => e.row), [edited, ['Test'], null, pairs()]);
  assert.deepEqual(shipped[2].before, edited);
  assert.deepEqual(shipped[3].before, pairs());
});

test('Distinguish visible fields, hidden fixed indices and controls created on match', () => {
  const pilot = byRun('pilot');
  assert.deepEqual(pilot[1].before, pairs('Pine', 6, 'Mint', 8));
  assert.deepEqual(pilot[1].row, pilot[1].before);
  for (const [n, variant, len] of [[4,'direct',7],[6,'always',1],[7,'only-input',6],[8,'only-level',7]]) {
    const item = pilot[n - 1];
    assert.equal(item.variant, variant);
    assert.deepEqual(item.kinds, ['input']);
    assert.deepEqual(item.row, ['Test', ...Array(len - 1).fill(null)]);
  }
  const other = byRun('routing');
  for (const n of [6,7,8,11]) {
    const item = other[n - 1];
    assert.deepEqual(item.kinds, ['input']);
    assert.equal(item.variant, n < 8 ? 'guarded' : 'key');
    assert.equal(item.row.length, n < 8 ? 7 : 1);
  }
});

test('Every cited screen belongs to a recorded request and both languages link the same files', () => {
  const tags = new Set(data.screens.map(s => s.tag));
  assert.equal(tags.size, 24);
  for (const shot of data.screens) {
    const bytes = file('static/img/design/addon-runtime/twin-signals-' + shot.tag + '.jpg');
    assert.equal(bytes.length, shot.bytes);
    assert.equal(digest(bytes), shot.sha256);
    assert.ok(data.forms.some(f => f.run === shot.run && f.id === shot.id && f.request === shot.request));
  }
  for (const dir of ['docs', 'i18n/en/docusaurus-plugin-content-docs/current']) {
    const guide = source(dir + '/guides/reskin-server-form.mdx');
    assert.match(guide, /### Twin Signals/);
    assert.match(guide, /<TwinSignals \/>/);
    const copy = guide + source(dir + '/server-ui/modal-forms.mdx');
    const linked = Array.from(copy.matchAll(/\/img\/design\/addon-runtime\/twin-signals-([-\w]+)\.jpg/g), m => m[1]);
    assert.deepEqual(new Set(linked), tags);
  }
});
