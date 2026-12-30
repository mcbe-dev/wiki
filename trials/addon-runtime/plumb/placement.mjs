// All coordinates refer to blocks, including both corners of a plot.
// No mirror, horizontal rotation only.
const axes = ['x', 'y', 'z'];
function checkVector(v) {
  if (!v || axes.some((k) => !Number.isSafeInteger(v[k])))
    throw new RangeError('Use integer block coordinates');
}
function checkSize(v) {
  checkVector(v);
  if (axes.some((k) => v[k] < 1)) throw new RangeError('Invalid size');
}
function box(min, size) {
  const max = { x: min.x + size.x - 1, y: min.y + size.y - 1, z: min.z + size.z - 1 };
  checkVector(min);
  checkVector(max);
  return { min, max, size };
}
export function rotate(size, local, degrees) {
  checkSize(size);
  checkVector(local);
  if (axes.some((k) => local[k] < 0 || local[k] >= size[k])) throw new RangeError('Anchor outside source');
  const { x: w, y: h, z: d } = size;
  const { x, y, z } = local;
  const swapped = { x: d, y: h, z: w };
  switch (degrees) {
    case 0:
      return { size, offset: { x, y, z } };
    case 90:
      return { size: swapped, offset: { x: d - 1 - z, y, z: x } };
    case 180:
      return { size, offset: { x: w - 1 - x, y, z: d - 1 - z } };
    case 270:
      return { size: swapped, offset: { x: z, y, z: w - 1 - x } };
    default:
      throw new RangeError('Use 0, 90, 180 or 270');
  }
}

export function pin(size, local, target, degrees) {
  checkVector(target);
  const { size: span, offset } = rotate(size, local, degrees);
  return box({ x: target.x - offset.x, y: target.y - offset.y, z: target.z - offset.z }, span);
}

// Floor the free margin. An odd leftover goes to +X or +Z.
export function center(size, plot, degrees) {
  checkVector(plot.min);
  checkVector(plot.max);
  const { size: span } = rotate(size, { x: 0, y: 0, z: 0 }, degrees);
  const margin = (k) => plot.max[k] - plot.min[k] + 1 - span[k];
  if (axes.some((k) => margin(k) < 0)) throw new RangeError('Structure exceeds plot');
  return box(
    {
      x: plot.min.x + Math.floor(margin('x') / 2),
      y: plot.min.y,
      z: plot.min.z + Math.floor(margin('z') / 2),
    },
    span,
  );
}

export function fits({ min, max }, plot) {
  for (const v of [min, max, plot.min, plot.max]) checkVector(v);
  return axes.every((k) => plot.min[k] <= min[k] && min[k] <= max[k] && max[k] <= plot.max[k]);
}
