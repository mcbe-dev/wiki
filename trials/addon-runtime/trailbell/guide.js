// Per-dimension reservations keep each guide's search family unambiguous.
export const colors = ['amber', 'tide'];
export const limits = { range: 20, arrival: 0.8, quiet: 160, timeout: 420, idle: 1200 };

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const slot = (dimension, color) => dimension.id + '/' + color;
const remove = entity => { if (entity?.isValid) entity.remove(); };
const role = (color, kind) => 'trailbell:' + color + '_' + kind;

export function clearLanding(dimension, goal) {
  if (!Number.isFinite(goal.x) || !Number.isInteger(goal.y) || !Number.isFinite(goal.z)) return false;
  try {
    const floor = dimension.getBlock({ ...goal, y: goal.y - 1 });
    const head = dimension.getBlock({ ...goal, y: goal.y + 1 });
    return !!floor && !floor.isAir && !floor.isLiquid && !!head?.isAir && !!dimension.getBlock(goal)?.isAir;
  } catch { return false; }
}

export class Guides {
  constructor() {
    this.entries = new Map();
  }
  find(dimension, color) {
    return this.entries.get(slot(dimension, color));
  }
  stop(job, status, now) {
    remove(job.pin);
    job.pin = undefined;
    job.goal = undefined;
    if (job.guide.isValid) job.guide.triggerEvent('trailbell:hold');
    job.status = status;
    job.since = now;
    return status;
  }
  drop(job) {
    this.entries.delete(job.key);
    remove(job.pin);
    remove(job.guide);
  }
  leave(playerId) {
    for (const job of this.entries.values()) if (job.owner.id === playerId) this.drop(job);
  }

  // First point summons. A later point replaces the flag without moving the guide.
  point(owner, color, destination, now) {
    if (!colors.includes(color)) return 'none';
    const dimension = owner.dimension;
    const key = slot(dimension, color);
    let job = this.entries.get(key);
    if (job && !job.guide.isValid) {
      this.drop(job);
      job = undefined;
    }
    if (job && job.owner.id !== owner.id) return 'busy';
    const goal = { x: destination.x, y: destination.y, z: destination.z };
    if (!clearLanding(dimension, goal)) return 'blocked';
    if (!job) {
      const guide = dimension.spawnEntity(role(color, 'guide'), goal);
      this.entries.set(key, { guide, owner, key, since: now, status: 'placed' });
      return 'placed';
    }
    const d = distance(job.guide.location, goal);
    if (d > limits.range) return 'far';
    if (d <= limits.arrival) return this.stop(job, 'arrived', now);
    const pin = dimension.spawnEntity(role(color, 'pin'), goal);
    const status = job.pin ? 'changed' : 'go';
    remove(job.pin);
    job.pin = pin;
    job.goal = goal;
    job.since = now;
    job.last = now;
    job.best = d;
    job.status = status;
    job.guide.triggerEvent('trailbell:walk');
    return status;
  }
  cancel(owner, color, now) {
    const job = this.find(owner.dimension, color);
    if (!job) return 'none';
    if (job.owner.id !== owner.id) return 'busy';
    if (job.pin) return this.stop(job, 'cancelled', now);
    this.drop(job);
    return 'packed';
  }
  update(now, notify) {
    for (const job of this.entries.values()) {
      const { guide, owner, pin, goal } = job;
      if (!guide.isValid || !owner.isValid || guide.dimension.id !== owner.dimension.id) {
        this.drop(job);
        continue;
      }
      if (!pin) {
        if (now - job.since >= limits.idle) this.drop(job);
        continue;
      }
      const d = distance(guide.location, goal);
      if (d < job.best - 0.2) {
        job.best = d;
        job.last = now;
      }
      let status;
      if (!pin.isValid) status = 'lost';
      else if (!clearLanding(guide.dimension, goal)) status = 'blocked';
      else if (d <= limits.arrival) status = 'arrived';
      else if (now - job.last >= limits.quiet || now - job.since >= limits.timeout) status = 'stalled';
      if (status) notify(owner, this.stop(job, status, now));
    }
  }
}

export const guides = new Guides();
