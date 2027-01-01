// Pass the part number captured before removal. Filter on the anchor, not the collision box.
export function findDoorMarker(dimension, location, part, type) {
  if (part !== 0 && part !== 1) return undefined;
  const x = Math.floor(location.x), z = Math.floor(location.z);
  const y = Math.floor(location.y) - part;
  const found = new Map();
  for (const height of [y, y + 1]) {
    for (const actor of dimension.getEntitiesAtBlockLocation({ x, y: height, z })) {
      if (actor.typeId !== type) continue;
      const p = actor.location;
      if (Math.floor(p.x) === x && Math.floor(p.z) === z && p.y >= y && p.y < y + 2) {
        found.set(actor.id, actor);
      }
    }
  }
  return found.size === 1 ? found.values().next().value : undefined;
}
