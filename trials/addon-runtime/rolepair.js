import { GameMode, system, world } from '@minecraft/server';
import { spawnSimulatedPlayer } from '@minecraft/server-gametest';
import { log, mark, seed } from './rolecmd.js';
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(), n));
let busy = false;
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (busy || e.id !== 'aw:rolepair' || e.sourceType !== 'Server' || e.message !== 'run') return;
  const d = world.getDimension('overworld'), players = [];
  busy = true;
  let area = false;
  try {
    area = !!d.runCommand('tickingarea add circle 0 64 0 1 aw_jobs true').successCount;
    if (!area) throw Error('area');
    await wait(36);
    d.runCommand('fill -3 63 -3 3 63 3 stone keep');
    for (const name of ['left', 'right']) {
      const p = spawnSimulatedPlayer({ dimension: d, x: players.length + 0.5, y: 64, z: 0.5 },
        'Job' + name, GameMode.Survival);
      players.push(p);
      seed(p, name);
    }
    await wait(10);
    const [left, right] = players;
    const run = async (id, source, command) => {
      mark(id);
      try { log({ command, count: source.runCommand(command).successCount }); }
      catch (err) { log({ command, rejected: err.name }); }
      await wait(5);
      log({ after: players.map(p => p.getTags().sort()) });
    };
    log({ levels: players.map(p => p.commandPermissionLevel) });
    await run('filter', d, 'aw:class set @a[tag=test.left] mage');
    await run('repeat', d, 'aw:class set @a[tag=test.left] mage');
    await run('both', d, 'aw:class set @a guard');
    await run('self', right, 'aw:job ranger');
    await run('server', d, 'aw:job mage');
    await run('as', d, 'execute as @a[tag=test.left] run aw:class set @s mage');
    await run('missing', d, 'aw:class set @a[tag=test.none] ranger');
    await run('badRole', d, 'aw:class set @a druid');
    await run('badAction', d, 'aw:class swap @a guard');
    await run('badTarget', d, 'aw:class set @e[type=pig] guard');
    await run('wrongSelf', left, 'aw:job @a mage');
    await run('playerBadRole', left, 'aw:job paladin');
    await run('wrongCase', left, 'aw:job GUARD');
    await run('final', d, 'aw:class set @a[tag=job.mage] ranger');
  } catch (err) { log({ failure: String(err) }); }
  finally {
    for (const p of players) if (p.isValid) p.disconnect();
    if (area) d.runCommand('tickingarea remove aw_jobs');
    log({ done: true });
    busy = false;
  }
});
