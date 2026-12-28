// A step performs one bounded operation. Return true when the job is complete.
export function makeQueue(policy = 'fair') {
  if (!['fair', 'priority', 'fifo'].includes(policy)) throw Error('Unknown scheduling policy');
  const lanes = Array.from({ length: 4 }, () => ({ head: null, tail: null }));
  const turns = [0, 1, 0, 2, 0, 1, 0, 3, 0, 1, 0, 2, 0, 1, 0, 2];
  let cursor = 0, pending = 0, running = false;

  function push(lane, job) {
    if (lane.tail) lane.tail.next = job;
    else lane.head = job;
    lane.tail = job;
  }

  function enqueue(priority, step) {
    if (!Number.isInteger(priority) || !lanes[priority] || typeof step !== 'function') throw Error('Invalid job');
    const job = { step, stopped: false, next: null };
    push(lanes[policy === 'fifo' ? 0 : priority], job);
    pending++;
    return () => { job.stopped = true; };
  }

  function choose() {
    if (policy !== 'fair') return lanes.find(lane => lane.head);
    for (let i = 0; i < turns.length; i++) {
      const lane = lanes[turns[cursor]];
      cursor = (cursor + 1) % turns.length;
      if (lane.head) return lane;
    }
  }

  function drain(budget) {
    if (!Number.isSafeInteger(budget) || budget < 0 || running) throw Error('Invalid or nested drain');
    let spent = 0;
    running = true;
    try {
      while (pending && spent < budget) {
        const lane = choose();
        const job = lane.head;
        lane.head = job.next;
        if (!lane.head) lane.tail = null;
        job.next = null;
        pending--;
        spent++;
        if (job.stopped) continue;
        const done = job.step();
        if (done === true || job.stopped) continue;
        if (policy === 'fifo') {
          job.next = lane.head;
          lane.head = job;
          if (!lane.tail) lane.tail = job;
        } else push(lane, job);
        pending++;
      }
    } finally {
      running = false;
    }
    return spent;
  }

  return { enqueue, drain, get pending() { return pending; } };
}
