import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { build, geometry, variants } from '../trials/addon-runtime/facets/build.mjs';
import { harden } from '../trials/addon-runtime/facets/harden.mjs';
import { measure } from '../trials/addon-runtime/facets/measure.mjs';

const data = JSON.parse(readFileSync('trials/addon-runtime/results/facets.json'));
const mesh = doc => doc['minecraft:geometry'][0].bones[0].poly_mesh;
const sample = name => JSON.parse(readFileSync('src/examples/' + name + '.mdx', 'utf8').split('```')[1].slice(4));
function workspace(t) {
  const root = mkdtempSync(join(tmpdir(), 'facets-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

test('One outward normal per face preserves positions, UVs and untouched bones', () => {
  const source = geometry('smooth');
  const untouched = { ...structuredClone(source['minecraft:geometry'][0].bones[0]), name: 'round' };
  source['minecraft:geometry'][0].bones.push(untouched);
  const fixed = harden(source, 'body');
  assert.deepEqual(fixed['minecraft:geometry'][0].bones[1], untouched);
  assert.deepEqual(mesh(fixed), sample('FacetNormals'));
  assert.deepEqual(mesh(fixed), mesh(geometry('flat')));
  assert.deepEqual(mesh(source), mesh(geometry('smooth')));
  assert.deepEqual(mesh(fixed).positions, mesh(source).positions);
  assert.deepEqual(mesh(fixed).uvs, mesh(source).uvs);
  const pairs = doc => mesh(doc).polys.map(face => face.map(([p, , uv]) => [p, uv]));
  assert.deepEqual(pairs(fixed), pairs(source));
  assert.equal(mesh(geometry('split')).positions.length, 24);
  assert.deepEqual(mesh(geometry('split')).normals, mesh(source).normals);
  const cornerValues = doc => mesh(doc).polys.flat().map(([p, n, u]) =>
    [mesh(doc).positions[p], mesh(doc).normals[n], mesh(doc).uvs[u]]);
  assert.deepEqual(cornerValues(geometry('split')), cornerValues(source));
  for (const normal of mesh(geometry('tilt_back')).normals) assert.ok(Math.abs(Math.hypot(...normal) - 1) < 1e-12);
  assert.deepEqual(mesh(harden(geometry('tilt_stale'))), mesh(geometry('tilt_mesh')));
});

test('Triangles repeat the complete last triplet, even after a second pass', () => {
  const tri = geometry('tri3');
  assert.ok(mesh(tri).polys.every(face => face.length === 3));
  const fixed = harden(tri);
  assert.equal(mesh(fixed).polys.length, 12);
  for (const face of mesh(fixed).polys) assert.deepEqual(face[3], face[2]);
  assert.deepEqual(mesh(fixed), mesh(geometry('triangles')));
  assert.deepEqual(harden(fixed), fixed);
});

test('The converter stops on bad indices, ambiguous geometry or unsupported inputs', () => {
  assert.throws(() => harden(geometry('cube')), /No matching/);
  assert.throws(() => harden(geometry('flat'), 'tail'), /No matching/);
  assert.throws(() => harden({ format_version: '1.16.0' }), /1.12.0/);
  const invalid = (change, pattern) => {
    const document = geometry('smooth');
    change(mesh(document));
    assert.throws(() => harden(document), pattern);
  };
  invalid(m => { m.polys = 'quad_list'; }, /explicit/);
  invalid(m => { m.positions[0].pop(); }, /positions/);
  invalid(m => { m.normals[1][2] = Infinity; }, /normals/);
  for (const k of [0, 1, 2]) invalid(m => { m.polys[0][0][k] = 999; }, /valid/);
  invalid(m => { m.polys[0][0][0] = 4; }, /degenerate/);
  invalid(m => { m.positions[1][2]++; }, /non-planar/);
  invalid(m => { m.polys[0] = [0, 2, 1, 3].map(i => m.polys[0][i]); }, /convex/);
});

test('The generated script-free pair includes each measurement, the material example and a usable converter CLI', t => {
  const root = workspace(t), out = join(root, 'out');
  build(out);
  assert.throws(() => build(out), /EEXIST/);
  const files = unzipSync(readFileSync(join(out, 'facets.mcaddon')));
  const json = file => JSON.parse(Buffer.from(files[file]).toString());
  assert.equal(Object.keys(files).length, 68);
  for (const [path, bytes] of Object.entries(files)) {
    const copy = path.replace(/^BP\//, 'behavior_packs/facets/').replace(/^RP\//, 'resource_packs/facets/');
    assert.deepEqual(Buffer.from(bytes), readFileSync(join(out, copy)));
  }
  const bp = json('BP/manifest.json'), rp = json('RP/manifest.json');
  assert.deepEqual(bp.modules.map(m => m.type), ['data']);
  assert.deepEqual(bp.dependencies, [{ uuid: data.resource, version: [1, 0, 0] }]);
  assert.equal(bp.header.uuid, data.behavior);
  assert.equal(rp.header.uuid, data.resource);
  assert.deepEqual(json('RP/materials/entity.material'), sample('FacetMaterial'));
  for (const variant of variants) {
    const path = 'RP/models/entity/' + variant + '.geo.json';
    assert.deepEqual(json(path), JSON.parse(JSON.stringify(geometry(variant))));
    assert.ok(files['BP/entities/plus_' + variant + '.json']);
  }
  for (const key of Object.keys(data.boxes)) {
    const name = key.replace(/^night_/, '');
    assert.equal(json('BP/entities/' + name + '.json')['minecraft:entity'].description.identifier, 'facet:' + name);
    const view = json('RP/entity/' + name + '.entity.json')['minecraft:client_entity'].description;
    const mat = name.startsWith('plus_') ? 'facet_plus' : name.startsWith('minus_') ? 'facet_minus' : 'entity_alphatest';
    assert.equal(view.materials.default, mat);
    if (name !== 'mode') {
      assert.deepEqual(view.render_controllers, ['controller.render.default']);
      assert.equal(view.textures.default, 'textures/entity/facets' + (name.endsWith('paint') ? '_paint' : ''));
    }
  }
  const run = () => execFileSync(process.execPath, ['trials/addon-runtime/facets/harden.mjs',
    join(out, 'resource_packs/facets/models/entity/smooth.geo.json'), join(root, 'fixed.geo.json'), 'body'], { stdio: 'pipe' });
  run();
  assert.deepEqual(mesh(JSON.parse(readFileSync(join(root, 'fixed.geo.json')))), sample('FacetNormals'));
  assert.throws(run, /EEXIST/);
});

test('The captured PNGs reproduce the face-color table, the unpadded failure and time-of-day comparisons', () => {
  const { boxes, regions, tilt } = measure();
  assert.deepEqual({ boxes, regions, tilt }, { boxes: data.boxes, regions: data.regions, tilt: data.tilt });
  assert.equal(Object.values(regions).reduce((n, [, , w, h]) => n + w * h, 0), 21504);
  assert.deepEqual(boxes.plus_flat, boxes.plus_cube);
  assert.deepEqual(boxes.night_plus_flat, boxes.night_plus_cube);
  assert.deepEqual(boxes.plus_smooth.left.greenP05P95, [125, 174]);
  assert.ok(boxes.plus_tri3.differentFromCube > 7000);
  assert.deepEqual(tilt.tilt_cube, tilt.tilt_back);
  assert.notDeepEqual(tilt.tilt_mesh, tilt.tilt_stale);
  const png = name => readFileSync('trials/addon-runtime/results/screens/facets/' + name + '.png');
  for (const [a, b] of [['plus_smooth', 'plus_split'], ['plus_flat', 'plus_reverse'],
    ['plus_flat', 'plus_triangles'], ['smooth', 'minus_smooth'], ['plus_up', 'flat']]) {
    assert.ok(png(a).equals(png(b)), a + ' and ' + b);
  }
  for (const file of Object.keys(data.gallery)) {
    const bytes = readFileSync('static/img/rendering/facets/' + file);
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], data.frames.galleryCropXYWH.slice(2));
  }
});
