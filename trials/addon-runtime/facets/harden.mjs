// Rebuild the normal channel of explicitly indexed faces. No Bedrock install required.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const subtract = (a, b) => a.map((x, i) => x - b[i]);
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);

function hardenMesh(mesh) {
  for (const [name, size] of [['positions', 3], ['normals', 3], ['uvs', 2]]) {
    if (!Array.isArray(mesh[name]) || !mesh[name].every(v =>
      Array.isArray(v) && v.length === size && v.every(Number.isFinite))) throw Error('Invalid ' + name);
  }
  if (!Array.isArray(mesh.polys) || !mesh.polys.length) throw Error('Use explicit polys, not a list mode');
  const lengths = [mesh.positions.length, mesh.normals.length, mesh.uvs.length];
  mesh.normals = mesh.polys.map((face, index) => {
    const fail = reason => { throw Error('Face ' + index + ': ' + reason); };
    if (!Array.isArray(face) || ![3, 4].includes(face.length) || !face.every(c => Array.isArray(c)
      && c.length === 3 && c.every((v, k) => Number.isInteger(v) && v >= 0 && v < lengths[k]))) {
      fail('expected valid [position, normal, uv] corners');
    }
    const points = face.map(([p]) => mesh.positions[p]);
    if (points.length === 4 && points[2] === points[3]) points.pop();
    const [a, b, c] = points;
    const axis = cross(subtract(b, a), subtract(c, a));
    const length = Math.hypot(...axis);
    if (!Number.isFinite(length) || length < 1e-10) fail('degenerate triangle');
    const normal = axis.map(v => v / length || 0);
    if (points.length === 4) {
      if (Math.abs(dot(normal, subtract(points[3], a))) > 1e-5) fail('triangulate non-planar quads first');
      for (let i = 0; i < 4; i++) {
        const edge = subtract(points[(i + 1) % 4], points[i]);
        const back = subtract(points[(i + 3) % 4], points[i]);
        if (!(dot(normal, cross(edge, back)) > 1e-10)) fail('need a convex, ordered quad');
      }
    }
    for (const corner of face) corner[1] = index;
    // Three literal corners produced holes in the comparison box. Repeat the whole last triplet.
    if (face.length === 3) face.push([...face[2]]);
    return normal;
  });
}

export function harden(document, boneName) {
  const copy = structuredClone(document);
  if (copy?.format_version !== '1.12.0' || !Array.isArray(copy['minecraft:geometry'])) {
    throw Error('Expected a 1.12.0 entity geometry document');
  }
  let count = 0;
  for (const model of copy['minecraft:geometry']) {
    for (const bone of model.bones ?? []) {
      if (bone.poly_mesh === undefined || (boneName !== undefined && bone.name !== boneName)) continue;
      try {
        hardenMesh(bone.poly_mesh);
      } catch (error) {
        throw Error(String(bone.name) + ': ' + error.message, { cause: error });
      }
      count++;
    }
  }
  if (!count) throw Error('No matching poly_mesh bone');
  return copy;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [input, output, boneName, ...rest] = process.argv.slice(2);
  if (!output || rest.length) throw Error('Usage: node harden.mjs input.geo.json new.geo.json [bone-name]');
  const result = harden(JSON.parse(readFileSync(input, 'utf8').replace(/^\uFEFF/, '')), boneName);
  writeFileSync(output, JSON.stringify(result) + '\n', { flag: 'wx' });
}
