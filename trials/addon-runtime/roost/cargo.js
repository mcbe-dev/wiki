// One action per eligible stack, identified by source slot, type, count and stack compatibility.
function eligible(item) {
  return (
    item &&
    (item.typeId === 'minecraft:apple' || item.typeId === 'minecraft:bread') &&
    item.lockMode === 'none' &&
    !item.keepOnDeath &&
    !item.nameTag &&
    !item.getLore().length &&
    !item.getDynamicPropertyIds().length
  );
}
export function choices(cargo, bag) {
  const rows = [];
  for (const direction of ['take', 'store']) {
    const source = direction === 'take' ? cargo : bag;
    for (let i = 0; i < source.size; i++) {
      const item = source.getItem(i);
      if (eligible(item)) rows.push({ direction, slot: i, item });
    }
  }
  return rows;
}
export function moveStack(row, cargo, bag) {
  const take = row.direction === 'take';
  const source = take ? cargo : bag,
    target = take ? bag : cargo;
  const current = source.getItem(row.slot);
  if (
    !eligible(current) ||
    current.typeId !== row.item.typeId ||
    current.amount !== row.item.amount ||
    !current.isStackableWith(row.item)
  )
    return 'changed';
  for (let i = 0; i < target.size; i++) {
    if (target.getItem(i)) continue;
    source.moveItem(row.slot, i, target);
    return 'moved';
  }
  return 'full';
}
