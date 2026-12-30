/**
 * Read the lower half only after confirming a complete same-type pair.
 * Undefined also covers unloaded neighbors and non-door blocks.
 * @param {import('@minecraft/server').Block | undefined} hit
 */
export function doorPair(hit) {
  try {
    if (!hit?.isValid || !hit.typeId.startsWith('minecraft:') || !hit.typeId.endsWith('_door'))
      return;
    const top = hit.permutation.getState('upper_block_bit');
    if (typeof top !== 'boolean') return;
    const lower = top ? hit.below() : hit;
    const upper = top ? hit : hit.above();
    if (!lower?.isValid || !upper?.isValid || lower.typeId !== upper.typeId) return;
    const a = lower.permutation,
      b = upper.permutation;
    if (a.getState('upper_block_bit') !== false || b.getState('upper_block_bit') !== true) return;
    const open = a.getState('open_bit'),
      above = b.getState('open_bit');
    if (typeof open !== 'boolean' || typeof above !== 'boolean') return;
    return { open, above, top, match: open === above, base: lower.location, type: lower.typeId };
  } catch (e) {
    if (
      [
        'LocationInUnloadedChunkError',
        'LocationOutOfWorldBoundariesError',
        'InvalidBlockError',
      ].includes(e?.name)
    )
      return;
    throw e;
  }
}
