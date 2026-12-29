import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { unzipSync } from 'fflate';
import { actor, files, generate, model, offsets, shift, tower } from '../trials/addon-runtime/loft-box.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFileSync(new URL(name, root), 'utf8').replaceAll('\r', '');
const data = JSON.parse(read('trials/addon-runtime/results/loft-box.json'));
const c = name => actor(name)['minecraft:entity'].components;
const seat = name => c(name)['minecraft:rideable'].seats[0].position;
const cubes = name => model(name)['minecraft:geometry'][0].bones[0].cubes;
const storage = name => c(name)['minecraft:inventory'];

test('a higher origin preserves both world-space seat and model coordinates', () => {
  assert.deepEqual(tower,[0,5.3,2.3]);
  assert.deepEqual(seat('fixed'), tower);
  assert.deepEqual(seat('raised'), [0,2.3,2.3]);
  assert.equal(seat('raised')[1] + shift, tower[1]);
  assert.equal(shift, 3);
  assert.deepEqual(cubes('raised').map(({origin:[x,y,z], ...rest}) => ({
    ...rest, origin:[x,y+16*shift,z]
  })), cubes('fixed'));
  assert.deepEqual(storage('fixed'), storage('raised'));
  assert.deepEqual(c('fixed')['minecraft:collision_box'], c('raised')['minecraft:collision_box']);
  assert.deepEqual(c('big')['minecraft:collision_box'], { width:6,height:8 });
  assert.deepEqual(seat('fixed'),seat('big'));
  assert.deepEqual(storage('fixed'),storage('big'));
});

test('the attached locker owns the inventory while the high seat offset stays fixed', () => {
  assert.deepEqual(seat('lift'), tower);
  assert.deepEqual(seat('pod'), [0,0,0]);
  assert.equal(storage('lift'), undefined);
  assert.deepEqual(storage('pod'), { container_type:'container', inventory_size:27, private:false, can_be_siphoned_from:false });
  assert.deepEqual(c('lift')['minecraft:rideable'].family_types,c('pod')['minecraft:type_family'].family);
  assert.deepEqual(c('pod')['minecraft:rideable'].family_types, ['player']);
  const code = read('trials/addon-runtime/loft-box.js');
  assert.match(code,/rail\.getRiders\(\)\.length/);
  assert.match(code,/rail\.addRider\(locker\)/);
  assert.doesNotMatch(code,/teleport|runInterval|runCommand|setItem/);
});

test('the mounted samples agree with their offsets and recorded distance measurements', () => {
  const delta = (a,b) => a.map((v,i) => v - b[i]);
  const distance = (a,b) => +Math.hypot(...delta(a,b)).toFixed(4);
  for (const row of data.samples) {
    const { test:id, vehicle:v, locker:l, feet:f, head:h, distances } = row;
    // Coordinates and distances were independently rounded to four places.
    const calculated = [distance(f,v),distance(f,l),distance(h,l)];
    assert.ok(calculated.every((d,i) => Math.abs(d-distances[i]) < 0.00011), id);
    const [x,y,z] = offsets[id] ?? seat(id);
    assert.deepEqual(delta(f,v).map(x => +x.toFixed(4)), [x,+(y-0.4).toFixed(4),z].map(x => +x.toFixed(4)));
  }
  const hit = id => data.samples.find(r => r.test === id);
  for (const name of ['big','lift','raised']) {
    assert.deepEqual(hit(name).feet,hit('fixed').feet);
    assert.deepEqual(hit(name).head,hit('fixed').head);
  }
  assert.equal(hit('fixed').screen, 'hud_screen');
  assert.equal(hit('big').screen, 'hud_screen');
  for (const name of ['raised','lift','zero']) assert.equal(hit(name).screen,'small_chest_screen');
});

test('the demo links both packs and excludes lab code, bulk fixtures and camera changes', () => {
  const d = mkdtempSync(join(tmpdir(), 'loft-box-'));
  try {
    const path = join(d,'demo.mcaddon');
    generate(path,true);
    const pack = unzipSync(readFileSync(path));
    const [bp,rp] = ['BP','RP'].map(s => unzipSync(pack['LoftBox-' + s + '.mcpack']));
    const parse = b => JSON.parse(Buffer.from(b));
    const b = parse(bp['manifest.json']);
    assert.equal(b.dependencies[0].uuid,parse(rp['manifest.json']).header.uuid);
    assert.equal(b.dependencies[1].version,'2.12.0');
    assert.equal(b.modules[1].entry,'scripts/loft-box.js');
    assert.deepEqual(Object.keys(bp).filter(k => k.startsWith('scripts/')),['scripts/loft-box.js']);
    const ids = ['fixed','raised','lift','pod'];
    assert.deepEqual(Object.keys(bp).filter(k => k.startsWith('entities/')).sort(),ids.map(k=>'entities/'+k+'.json').sort());
    for (const k of ids) {
      assert.deepEqual(parse(bp['entities/'+k+'.json']), actor(k));
      assert.deepEqual(parse(rp['models/entity/'+k+'.geo.json']), model(k));
    }
    assert.ok(files(true)['behavior_packs/probe/entities/seat.json']);
  } finally { rmSync(d, { recursive:true,force:true }); }
});

test('reported boundaries and within-block translations all fit the distance estimate', () => {
  const rows = data.samples;
  assert.equal(rows.length, 55);
  for (const r of rows) {
    const offset = [0,1.62,0];
    const d = Math.hypot(...r.feet.map((v,i) => v+offset[i]-Math.floor(r.locker[i])-0.5));
    assert.equal(+d.toFixed(5), r.estimate);
    assert.equal(r.screen, r.estimate < 5.7 ? 'small_chest_screen' : 'hud_screen');
  }
  for (const ids of [['x558','x559'],['z558','z559'],['y457','y458'],['d449','d450'],['r476','r477']]) {
    const pair = ids.map(id => rows.find(r => r.test === id));
    assert.deepEqual(pair.map(r => r.screen),['small_chest_screen','hud_screen']);
  }
  for (const id of ['x558','x559','y457']) {
    const pair = rows.filter(r => r.test === id);
    assert.equal(pair.length,2);
    assert.deepEqual(pair[0].distances,pair[1].distances);
    assert.notEqual(pair[0].screen,pair[1].screen);
  }
});

test('a recorded close and two successful transfers have independent evidence', () => {
  const [opened,closed] = data.fixedPair;
  assert.equal(closed.window,opened.window);
  assert.equal(+(closed.seconds-opened.seconds).toFixed(3),0.557);
  assert.equal(closed.serverSide,false);
  const snapshots = data.moves.map(m => [m[1],m[2],m.at(-1)]);
  assert.deepEqual(snapshots,[['moved7','raised',[0,7]],['moved14','lift',[0,14]],['closed','fixed',[7,14]]]);
});

test('both locales cite the same captured examples and the inventory section', () => {
  const dir = new URL('static/img/design/addon-runtime/loft-box/',root);
  assert.deepEqual(readdirSync(dir).sort(),data.screens.map(n => n+'.png').sort());
  for (const name of data.screens) {
    assert.equal(readFileSync(new URL(name+'.png',dir)).readUInt32BE(0),0x89504e47);
  }
  const refs = ['docs', 'i18n/en/docusaurus-plugin-content-docs/current'].map(base => {
    const article = read(base+'/design/invui/entity-inventory-ui.mdx');
    assert.match(read(base+'/content/entities.mdx'),/#keeping-a-riders-inventory-open/);
    return [...article.matchAll(/loft-box\/([a-z-]+)\.png/g)].map(m => m[1]);
  });
  assert.deepEqual(refs[0],refs[1]);
  assert.ok(refs[0].length >= 9 && refs[0].every(n => data.screens.includes(n)));
});


test('input comparisons preserve the same compartment and separate the earlier inconsistent transition', () => {
  const r = data.inputs;
  assert.equal(r.checked.length,11);
  assert.equal(r.positions.length,r.checked.length);
  assert.deepEqual(r.positions.map(t=>t[2]),r.checked.map(t=>t[0]));
  assert.ok(r.positions.slice(0,3).every(t => t[6][0]===5.99 && t[2]==='x549'));
  for (const [id,how,screen] of r.checked) {
    const xyz = offsets[id];
    const d = Math.hypot(xyz[0],xyz[1]+0.72,xyz[2]);
    assert.equal(screen, d < (how === 'p' ? 5.6 : 5.7) ? 'small_chest_screen':'hud_screen');
  }
  assert.deepEqual(r.checked.filter(t => t[0] === 'x549').map(t => t[1]),['k','p','k']);
  assert.ok(r.initial.some(t => t[0] === 'x558' && t[1] === 'key' && t[2] === 'hud_screen'));
  assert.ok(r.checked.some(t => t[0] === 'x558' && t[1] === 'k' && t[2] === 'small_chest_screen'));
});
