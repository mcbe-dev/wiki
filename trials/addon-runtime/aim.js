import { system, world } from '@minecraft/server';

let start;
let objective;
const actors = new Map();
const names = new Map();
const log = entry => console.warn('[aim] ' + JSON.stringify({ t: system.currentTick - start, ...entry }));
const ref = e => e ? names.get(e.id) ?? 'other' : null;
const score = e => e?.isValid && e.scoreboardIdentity ? objective.getScore(e.scoreboardIdentity) ?? null : null;
function spawn(dim, type, key, x, z = 0) {
  const actor = dim.spawnEntity('aw:' + type, { x: x + 0.5, y: -52, z: z + 0.5 });
  names.set(actor.id, key);
  actors.set(key, actor);
  return actor;
}
function report() {
  const scores = {}, locks = {}, getters = {};
  for (const [key, actor] of actors) {
    if (!actor.isValid) continue;
    scores[key] = score(actor);
    if (key !== 'H' && key !== 'R') continue;
    locks[key] = actor.getProperty('aw:lock');
    try {
      getters[key] = 'target' in actor ? ref(Reflect.get(actor, 'target')) : 'absent';
    } catch (err) { getters[key] = err.name; }
  }
  return { scores, locks, getters };
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id === 'aw:trace' && start !== undefined) {
    log({ signal: e.message, actor: ref(e.sourceEntity), source: e.sourceType, score: score(e.sourceEntity) });
  }
  if (e.id !== 'aw:aim' || e.message !== 'start' || start !== undefined) return;
  start = system.currentTick;
  const dim = world.getDimension('overworld');
  objective = world.scoreboard.addObjective('awlink');
  objective.setScore('aseq', 1);
  const wall = material => dim.runCommand('fill 2 -53 -1 2 -48 1 ' + material);
  const move = (key, x) => actors.get(key).teleport({ x: x + 0.5, y: -52, z: 0.5 });
  const plan = new Map([
    [1, ['watch', () => spawn(dim, 'hunter', 'H', 0)]],
    [15, ['A near', () => spawn(dim, 'prey', 'A', 5)]],
    [55, ['cover', () => wall('stone')]],
    [115, ['reveal', () => wall('air')]],
    [155, ['A far', () => move('A', 14)]],
    [195, ['A back', () => move('A', 5)]],
    [235, ['B closer', () => spawn(dim, 'prey', 'B', -3)]],
    [275, ['A away', () => move('A', 14)]],
    [315, ['remove B', () => actors.get('B').remove()]],
    [355, ['A return', () => move('A', 4)]],
    [395, ['kill A', () => actors.get('A').kill()]],
    [455, ['rival', () => spawn(dim, 'rival', 'R', -5)]],
    [475, ['shared', () => spawn(dim, 'prey', 'C', -2)]],
    [520, ['remove C', () => actors.get('C').remove()]]
  ]);
  let last = '';
  const token = system.runInterval(() => {
    const t = system.currentTick - start;
    const row = plan.get(t);
    if (row) {
      const [step, act] = row;
      if (typeof act === 'function') act();
      log({ step });
    }
    const state = report();
    const encoded = JSON.stringify(state);
    if (row || encoded !== last || t === 560) log(state);
    last = encoded;
    if (t >= 560) {
      system.clearRun(token);
      log({ done: true });
    }
  }, 1);
});
