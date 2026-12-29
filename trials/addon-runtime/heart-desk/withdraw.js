export const key = "aw:heart_balance";
export const tokenId = "aw:heart_token";

export function balance(player) {
  const amount = player.getDynamicProperty(key) ?? 2;
  if (!Number.isSafeInteger(amount) || amount < 0) throw Error("Unexpected balance");
  return amount;
}

// Each confirmation page owns one ticket. No asynchronous gap after rechecking.
export function withdrawal(player, quoted, token, put) {
  let used = false;
  return () => {
    if (used) return "duplicate";
    used = true;
    if (!player.isValid) return "left";
    if (balance(player) !== quoted) return "stale";
    if (quoted === 0) return "empty";

    const bag = player.getComponent("minecraft:inventory").container;
    let slot = 0;
    while (slot < bag.size && bag.getItem(slot)) slot++;
    if (slot === bag.size) return "full";

    const previous = player.getDynamicProperty(key);
    player.setDynamicProperty(key, quoted - 1);
    try {
      put(bag, slot, token);
    } catch {
      // A throw alone cannot tell us whether the slot changed.
    }
    const received = bag.getItem(slot);
    if (received?.typeId === tokenId && received.amount === 1) return "paid";
    if (received) return "check";
    player.setDynamicProperty(key, previous);
    return "refunded";
  };
}
