export function nextTickBatch(system, deliver) {
  const batches = new Map();
  let timer;
  function drain() {
    const now = system.currentTick;
    for (const [tick, batch] of batches) {
      if (tick >= now) continue;
      batches.delete(tick);
      for (const [key, row] of batch) deliver(key, row.value, row.count, tick);
    }
    if (batches.size === 0) {
      system.clearRun(timer);
      timer = undefined;
    }
  }
  return (key, value) => {
    const tick = system.currentTick;
    let batch = batches.get(tick);
    if (!batch) batches.set(tick, batch = new Map());
    const count = 1 + (batch.get(key)?.count ?? 0);
    batch.set(key, { value, count });
    if (timer === undefined) timer = system.runInterval(drain, 1);
  };
}
