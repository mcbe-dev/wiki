// Keep the request for each player alive across both forms, including any wait.
export async function confirmPick({ show, pause, valid, delay = 0, retries = 0 }) {
  if (![0, 1, 10].includes(delay) || !Number.isInteger(retries) || retries < 0 || retries > 3) {
    throw Error('Unexpected trial policy');
  }
  let page = 'choose', picked = null;
  while (valid()) {
    let result;
    for (let i = 0; i <= retries; i++) {
      if (!valid()) return { outcome: 'left' };
      result = await show(page, picked, i);
      if (!result.canceled || result.cancelationReason !== 'UserBusy' || i === retries) break;
      await pause(5);
    }
    if (!valid()) return { outcome: 'left' };
    if (result.canceled) return { outcome: result.cancelationReason ?? 'canceled' };
    const slot = result.selection;
    if (page === 'choose') {
      if (slot === 49) return { outcome: 'exit' };
      if (![10, 12, 14, 16].includes(slot)) return { outcome: 'filler' };
      picked = slot;
      page = 'verify';
    } else {
      if (slot === 11) return { outcome: 'confirmed', picked };
      if (slot !== 15) return { outcome: 'filler' };
      picked = null;
      page = 'choose';
    }
    if (delay) await pause(delay);
  }
  return { outcome: 'left' };
}
