// One unit every 20 world ticks. A full buffer pauses work, including partial progress.
export function settle(state, now) {
  if (now < state.at) return state;
  const work = state.partial + now - state.at;
  const units = Math.min(64, state.units + Math.floor(work / 20));
  return { at: now, units, partial: units === 64 ? 0 : work % 20 };
}
