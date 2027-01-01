import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { compileKnowledge } from './gen-knowledge.mjs';
import { compileCatalog } from './gen-catalog.mjs';
import { galleryFilters, techniqueFilters, search } from '../src/catalog/search.mjs';
import { fields } from './audit-research.mjs';

const knowledge = compileKnowledge();
const data = compileCatalog(knowledge, fields);
const find = (params, mode = 'techniques') => search(data, mode, new URLSearchParams(params));
const pick = (id, mode) => find({ id }, mode)[0];

test('bilingual query, identifiers, alternative, example and filter intersections', () => {
  assert.equal(find({ q: '탑승자', feasibility: 'blocked' })[0].alternative, 'tech-rider');
  assert.equal(find({ q: 'RIDER', example: true, multiplayer: 'local', stack: 'Molang', feasibility: 'conditional' })[0].id, 'tech-rider');
  assert.equal(find({ q: 'COL 34', native: true, measured: true })[0].id, 'tech-forms');
  assert.equal(find({ q: '체력 바', targets: 'server' })[0].id, 'tech-health-bar');
  assert.equal(find({ q: 'Glass', feasibility: 'possible' })[0].id, 'tech-connected-glass');
  assert.equal(find({ q: '슬라이더', feasibility: 'workaround', video: true })[0].id, 'tech-inventory-slider');
  assert.equal(find({ q: '지형 미니맵', field: 'server-ui' })[0].id, 'tech-terrain-map');
  assert.deepEqual(find({ q: 'rider', example: false, id: 'tech-rider' }), []);
  assert.deepEqual(find({ q: 'missing data 1234567' }, 'addons'), []);
});

test('search distinguishes measurements, code, simulation and unknown versions', () => {
  assert.equal(pick('tech-slot-input').measured, false);
  assert.equal(pick('tech-first-person').build.length, 0);
  const forms = pick('tech-forms');
  assert.ok(forms.build.includes('1.26.52') && forms.build.includes('1.26.65.1'));
  assert.ok(!forms.build.includes('1.26.70.3')); // code reading only
  assert.equal(pick('tech-join-time').measured, true);
  assert.deepEqual(pick('tech-join-time').build, []);
  const pack = pick('slot-dock', 'addons');
  assert.ok(pack.minEngine && pack.build.length === 0);
  assert.equal(find({ id: pack.id, build: pack.minEngine }, 'addons').length, 0);
  assert.equal(pick('tech-vv-camera').measured, false);
  assert.equal(pick('tech-vv-camera').native, true);
});

test('gallery links each launcher, test pack, tutorial and reverse reference', () => {
  assert.deepEqual(find({ q: 'slider', purposes: 'showcase', video: true }, 'addons').map(a => a.id), ['inventory-ui-slider']);
  for (const purpose of ['showcase', 'tutorial', 'template', 'benchmark', 'research', 'regression']) {
    assert.ok(find({ purposes: purpose }, 'addons').length);
  }
  for (const a of data.addons) {
    assert.equal(decodeURIComponent(a.download), '/downloads/' + a.file);
    assert.ok(a.commands.every(s => s.startsWith('/')));
    for (const id of a.techniques) assert.ok(pick(id).addons.includes(a.id));
  }
  for (const t of data.techniques) {
    for (const id of t.addons) assert.ok(pick(id, 'addons').techniques.includes(t.id));
    assert.equal(t.image, t.addons.some(id => pick(id, 'addons').image));
    assert.equal(t.video, t.addons.some(id => pick(id, 'addons').video));
  }
});

test('every advertised filter is implemented and exposed to offline search', () => {
  for (const [mode, filters] of [['techniques', techniqueFilters], ['addons', galleryFilters]]) {
    for (const key of filters) {
      const row = data[mode].find(r => Array.isArray(r[key]) ? r[key].length : r[key] !== undefined);
      const value = Array.isArray(row[key]) ? row[key][0] : row[key];
      assert.ok(find({ [key]: value }, mode).includes(row));
      assert.equal(find({ [key]: 'invalid-value' }, mode).length, 0);
    }
  }
  const args = ['scripts/find.mjs', 'techniques', '탑승자', '--feasibility', 'blocked', '--full'];
  const result = JSON.parse(execFileSync(process.execPath, args, { encoding: 'utf8' }));
  assert.equal(result.id, 'tech-seat-bone');
  assert.equal(result.findings[0].status, 'observed');
});

test('catalog rejects missing IDs, missing packs, incorrect observations and bad media', () => {
  const read = file => JSON.parse(readFileSync('catalog/' + file + '.json', 'utf8'));
  const cases = [
    [t => t.pop(), /Missing catalog record/],
    [(t, a) => a.push(a[0]), /Duplicate catalog ID/],
    [(t, a) => { a[0].image = '/img/absent.png'; }, /invalid image/],
    [(t, a) => { a[0].tested[0].build = '1.99.999'; }, /missing measurement/],
    [t => { t[0].alternative = 'missing'; }, /invalid alternative/],
    [t => { t[0].feasibility = 'yes'; }, /invalid feasibility/],
  ];
  for (const [change, expected] of cases) {
    const t = read('techniques'), a = read('addons');
    change(t, a);
    assert.throws(() => compileCatalog(knowledge, fields, t, a), expected);
  }
});

test('all packs have techniques and cross-checks require a matching environment', () => {
  assert.ok(data.addons.every(a=>a.techniques.length));
  const paired = new Set(find({ verification: 'paired' }).map(t => t.id));
  for (const id of ['tech-image-clip', 'tech-step-on', 'tech-dp-owner', 'tech-dp-limit', 'tech-cancel',
    'tech-dp-block', 'tech-dp-drop', 'tech-forms', 'tech-aux-id', 'tech-feature-name', 'tech-loot-count', 'tech-loot-wear', 'tech-loot-labels', 'tech-loot-gates', 'tech-ray-reach', 'tech-brew-find', 'tech-tick-interact', 'tech-toggle-retain', 'tech-hover-memory', 'tech-potion-pair', 'tech-tool-wear', 'tech-piston-break', 'tech-torch-input', 'tech-edge-spawn', 'tech-child-clock', 'tech-particle-position', 'tech-particle-wall', 'tech-rail-culling', 'tech-chest-copy', 'tech-sixty-steps', 'tech-pack-discovery', 'tech-target-events', 'tech-vault-move', 'tech-table-grid', 'tech-api-range', 'tech-face-cell', 'tech-state-code', 'tech-job-queue', 'tech-offline-score', 'tech-interaction-guard', 'tech-armor-meter', 'tech-attack-swing', 'tech-projectile-damage', 'tech-wall-bounce', 'tech-score-texture', 'tech-rider-yaw', 'tech-push-limits', 'tech-city-tiles', 'tech-state-pool', 'tech-outcrop', 'tech-title-pin', 'tech-image-alpha', 'tech-cursor-depth', 'tech-gift-grid', 'tech-fold-slots', 'tech-door-marker', 'tech-thin-floor', 'tech-job-target', 'tech-ally-damage', 'tech-combine-player', 'tech-stored-item', 'tech-snapshot-pages', 'tech-manual-rate', 'tech-trail-window', 'tech-particle-property', 'tech-particle-orbits', 'tech-plains-replacement', 'tech-idle-head-turn', 'tech-animation-clock-source', 'tech-chest-confirm-handoff', 'tech-custom-fluid', 'tech-hold-tag', 'tech-arm-pose', 'tech-timber', 'tech-heart-desk', 'tech-sightmark', 'tech-foothold', 'tech-menu-icons', 'tech-graphics-switch', 'tech-sightline', 'tech-disc-label', 'tech-facets', 'tech-trident-jab', 'tech-pack-toggle', 'tech-stride-hold', 'tech-hand-lens', 'tech-chime', 'tech-night-ferry', 'tech-seat-choice', 'tech-roe', 'tech-switchyard', 'tech-vane', 'tech-loft-box', 'tech-trail-note', 'tech-pact', 'tech-rover-steer', 'tech-band-finch', 'tech-fender', 'tech-post', 'tech-sight', 'tech-sun-kiln', 'tech-retaliation', 'tech-lumen', 'tech-lasso', 'tech-waypoint', 'tech-reel', 'tech-quiver', 'tech-parcel', 'tech-pace', 'tech-sidecars', 'tech-harbor-light', 'tech-hop', 'tech-waycar', 'tech-riser', 'tech-twin-signals', 'tech-clamp', 'tech-cirrus', 'tech-first-ink', 'tech-twins', 'tech-tread', 'tech-pennant', 'tech-fuse', 'tech-brass-gauge', 'tech-shutter', 'tech-skein', 'tech-passlight', 'tech-quayside', 'tech-linen', 'tech-braid', 'tech-ohmprint', 'tech-sill', 'tech-folio', 'tech-leafmask', 'tech-loupe', 'tech-spool', 'tech-caddy', 'tech-aftermark', 'tech-brass', 'tech-widthline', 'tech-carrack', 'tech-chimebell', 'tech-dosemark', 'tech-handbell', 'tech-potpath', 'tech-gleam', 'tech-reed', 'tech-quietmark', 'tech-jamb', 'tech-tabor', 'tech-cadence', 'tech-windrose', 'tech-plumb', 'tech-morsel', 'tech-oriel', 'tech-azimuth', 'tech-joint']) {
    assert.ok(paired.has(id), id);
  }
  assert.ok(find({verification:'rule-conflict'}).some(t=>t.id==='tech-forms'));
  assert.ok(find({q:'carry_over_block_entity_data', toggles:'required'}).some(t=>t.id==='tech-dp-drop'));
  assert.ok(!find({toggles:'off'}).some(t=>t.id==='tech-dp-drop'));
  const bad = structuredClone(knowledge);
  const key = bad.claims.find(c=>c.id==='claim-image-clip-native').experiments[0];
  bad.experiments.find(e=>e.id===key).build='0.0.0';
  assert.throws(()=>compileCatalog(bad,fields), /invalid paired/);
});

test('raw samples and historic pack versions are independent of downloads',()=>{
  const bus=pick('hud-bus','addons');
  assert.ok(bus.datasets.includes(bus.chart.file));
  assert.equal(bus.chart.values.find(v=>v.key==='dirty').median,2430);
  const touch=pick('touch-probes','addons');
  assert.notEqual(touch.version,touch.tested[0].packVersion);
});
