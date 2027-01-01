// Offset from the crate and the hopper outlet that faces it.
export const ports = [
  [0, 1, 0, 0], [-1, 0, 0, 5], [1, 0, 0, 4], [0, 0, -1, 3], [0, 0, 1, 2],
];

function room(container, item) {
  let empty;
  for (let i = 0; i < container.size; i++) {
    const current = container.getItem(i);
    if (!current) empty ??= { i };
    else if (current.amount < current.maxAmount && current.isStackableWith(item)) return { i, current };
  }
  return empty;
}

// Synchronous writes. Use copies of the actual stacks, including custom metadata.
export function moveOne(from, to) {
  for (let i = 0; i < from.size; i++) {
    const original = from.getItem(i);
    if (!original) continue;
    const target = room(to, original);
    if (!target) continue;
    const output = (target.current ?? original).clone();
    output.amount = (target.current?.amount ?? 0) + 1;
    let rest;
    if (original.amount > 1) {
      rest = original.clone();
      rest.amount--;
    }
    from.setItem(i, rest);
    try {
      to.setItem(target.i, output);
    } catch (error) {
      from.setItem(i, original);
      throw error;
    }
    return true;
  }
  return false;
}

export function route(box, port) {
  const sink = port(0, -1, 0);
  if (sink) moveOne(box, sink);
  for (const [x, y, z, facing] of ports) {
    const source = port(x, y, z, facing);
    if (source) moveOne(source, box);
  }
}
