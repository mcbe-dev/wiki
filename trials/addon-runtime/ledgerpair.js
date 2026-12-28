import { GameMode, ScoreboardIdentityType as Kind, system, world } from '@minecraft/server';
import { spawnSimulatedPlayer } from '@minecraft/server-gametest';

const wait = ticks => new Promise(resolve => system.runTimeout(() => resolve(undefined), ticks));
const log = row => console.warn('[ledgerpair] ' + JSON.stringify(row));
const read = fn => {
  try { return fn() ?? null; } catch (e) { return 'throws:' + e.name; }
};

let active = false;
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (active || e.id !== 'aw:ledgerpair' || e.message !== 'start' || e.sourceType !== 'Server') return;
  active = true;
  const dim = world.getDimension('overworld'), players = [];
  const keys = [7401, 7402];
  let loaded = false;
  try {
    if (world.getAllPlayers().length || world.scoreboard.getObjective('aw_owner')) throw Error('need new test world');
    loaded = !!dim.runCommand('tickingarea add circle 0 200 0 1 aw_ledger true').successCount;
    if (!loaded) throw Error('no area');
    await wait(40);
    dim.runCommand('fill 0 200 0 4 200 4 stone keep');
    const spawn = j => {
      const p = spawnSimulatedPlayer({ dimension: dim, x: j + 1.5, y: 201, z: 1.5 }, 'AW' + j, GameMode.Creative);
      players.push(p);
      return p;
    };
    const two = [spawn(0), spawn(1)];
    await wait(10);
    const owner = world.scoreboard.addObjective('aw_owner');
    const coin = world.scoreboard.addObjective('aw_coin');
    two.forEach((p, j) => {
      owner.setScore(p, keys[j]);
      coin.setScore(p, 20 + j);
    });
    const cached = two.map(p => p.scoreboardIdentity);
    const find = key => {
      const hits = owner.getScores().filter(r => r.participant.type === Kind.Player && r.score === key);
      return hits.length === 1 && hits[0].participant.isValid ? hits[0].participant : undefined;
    };
    function report(phase) {
      const ids = keys.map(find);
      const equalName = ids.every(Boolean) ? read(() => ids[0].displayName === ids[1].displayName) : null;
      const list = ids.map((id, j) => ({
        fresh: id ? read(() => coin.getScore(id)) : null, linked: id ? read(() => id.id === cached[j].id) : null,
        entity: id ? read(() => id.getEntity()?.typeId) : null, old: read(() => coin.getScore(cached[j])),
        current: read(() => coin.getScore(two[j])), player: read(() => two[j].isValid)
      }));
      log({ phase, online: world.getAllPlayers().length, equalName, list });
    }
    report('live');
    owner.setScore(two[1], keys[0]);
    log({ ambiguous: !!find(keys[0]), missing: !!find(keys[1]) });
    owner.setScore(two[1], keys[1]);
    two[0].disconnect();
    await wait(15);
    report('one');
    two[1].disconnect();
    await wait(15);
    report('none');
    const sums = keys.map((k, j) => {
      const id = find(k);
      return id ? read(() => coin.addScore(id, j + 7)) : null;
    });
    log({ sums });
    report('credited');
    const again = [spawn(1), spawn(0)].reverse();
    await wait(15);
    report('returned');
    log({ newPlayers: again.map((p, j) => ({
      equal: read(() => p.scoreboardIdentity?.id === cached[j]?.id),
      owner: read(() => owner.getScore(p)), coin: read(() => coin.getScore(p))
    })) });
  } catch (e) {
    log({ failure: e.name });
  } finally {
    for (const p of players) if (p.isValid) p.disconnect();
    if (loaded) dim.runCommand('tickingarea remove aw_ledger');
    log({ finished: true });
  }
});
