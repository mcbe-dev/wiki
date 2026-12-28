import { system, world } from '@minecraft/server';

let started = false;
system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:aimcopy' || started) return;
  started = true;
  const dim = world.getDimension('overworld');
  const links = world.scoreboard.addObjective('awlink');
  const codes = world.scoreboard.addObjective('awcode');
  const spawn = (id, x, z) => dim.spawnEntity('aw:' + id, { x: x + 0.5, y: -52, z: z + 0.5 });
  if (e.message === 'crowd') {
    const crowd = [];
    for (const x of [-8, 8]) {
      for (let i = 0; i < 16; i++) {
        const r = Math.PI * i / 8;
        crowd.push(spawn('hunter', x + 3 * Math.cos(r), 3 * Math.sin(r)));
      }
    }
    const start = system.currentTick;
    let last = '';
    const targets = [];
    const job = system.runInterval(() => {
      const t = system.currentTick - start;
      if (t % 70 === 10) {
        for (const x of [-8, 8]) {
          const target = spawn('prey', x, 0);
          codes.setScore(target, x < 0 ? 11 : 22);
          targets.push(target);
        }
      }
      if (t % 70 === 45) while (targets.length) targets.pop().remove();
      const scores = crowd.map(h => h.scoreboardIdentity ? links.getScore(h) ?? 0 : 0);
      const text = JSON.stringify(scores);
      if (text !== last || t % 70 === 40 || t % 70 === 65) {
        console.warn('[aimcrowd] ' + JSON.stringify({ t, scores }));
      }
      last = text;
      if (t === 210) {
        system.clearRun(job);
        console.warn('[aimcrowd] ' + JSON.stringify({ t, done: true }));
      }
    }, 1);
    return;
  }
  const actors = [[-8, 5], [-8, -5], [8, 5], [8, -5]];
  const hunters = actors.map(([x, z]) => spawn('hunter', x, z));
  const start = system.currentTick;
  const log = fields => console.warn('[aimcopy] ' + JSON.stringify({ t: system.currentTick - start, ...fields }));
  const snapshots = () => hunters.map(h => [h.getProperty('aw:lock'), h.scoreboardIdentity ? links.getScore(h) ?? null : null]);
  const prey = [];
  function place(x, z, code) {
    const target = spawn('prey', x, z);
    if (code) codes.setScore(target, code);
    prey.push(target);
  }
  let last;
  const job = system.runInterval(() => {
    const t = system.currentTick - start;
    const phase = t % 70;
    const round = Math.floor(t / 70);
    if (phase === 10) {
      if (round % 3 === 0) actors.forEach(([x, z], i) => place(x + 2, z, round * 10 + i + 1));
      if (round % 3 === 1) {
        place(-8, 0, round * 10 + 5);
        place(8, 0, round * 10 + 6);
      }
      if (round % 3 === 2) {
        place(-8, 0, 0);
        place(8, 0, round * 10 + 7);
      }
    }
    if (phase === 45) while (prey.length) prey.pop().remove();
    const row = snapshots();
    const text = JSON.stringify(row);
    if (text !== last || phase === 40 || phase === 65) log({ round, row });
    last = text;
    if (t === 420) {
      system.clearRun(job);
      log({ done: true });
    }
  }, 1);
});
