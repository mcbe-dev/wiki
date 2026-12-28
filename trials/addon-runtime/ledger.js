import { ScoreboardIdentityType as Kind, system, world } from '@minecraft/server';

const sb = () => world.scoreboard;
const value = get => {
  try { return get() ?? null; } catch (e) { return 'throws:' + e.name; }
};
const only = (board, key) => {
  const rows = board.getScores().filter(r => r.score === key && r.participant.type === Kind.Player);
  if (rows.length === 1 && rows[0].participant.isValid) return rows[0].participant;
};
const boards = ['aw_owner', 'aw_coin', 'aw_gift'];
const log = row => console.warn('[ledger] ' + JSON.stringify(row));
const key = 7401;
const saved = () => world.getDynamicProperty('aw:ledger');
const objective = id => sb().getObjective(id);

function report(phase, prev, p) {
  const [owner, coin, gift] = boards.map(objective);
  const who = only(owner, key);
  const fake = coin.getParticipants().find(x => x.type === Kind.FakePlayer);
  const read = i => ({
    type: value(() => i.type),
    valid: value(() => i.isValid),
    savedId: value(() => i.id === saved()),
    bound: value(() => i.id === who?.id),
    live: value(() => i.getEntity()?.typeId),
    display: value(() => i.displayName === (p?.name ?? fake?.displayName)),
    alias: value(() => ['%commands.scoreboard.players.offlinePlayerName', 'commands.scoreboard.players.offlinePlayerName', ''].indexOf(i.displayName)),
    scores: [owner, coin, gift].map(obj => value(() => obj.getScore(i)))
  });
  const rows = sb().getParticipants().filter(i => [owner, coin, gift].some(b => b.hasParticipant(i)));
  log({
    phase, online: world.getAllPlayers().length, match: !!who, rows: rows.map(read),
    direct: p ? [owner, coin, gift].map(b => value(() => b.getScore(p))) : null,
    text: p || fake ? [owner, coin, gift].map(b => value(() => b.getScore(p?.name ?? fake.displayName))) : null,
    before: prev ? read(prev) : null
  });
}

function init(mode, p) {
  if (saved() !== undefined || boards.some(objective)) throw Error('need new world');
  const [owner, coin] = boards.map(id => sb().addObjective(id, id));
  log({ phase: 'new', hasIdentity: !!p.scoreboardIdentity, missing: value(() => coin.getScore(p)) });
  owner.setScore(p, key);
  coin.setScore(p, 20);
  const who = only(owner, key);
  if (!who || who.id !== p.scoreboardIdentity?.id) throw Error('binding failed');
  world.setDynamicProperty('aw:ledger', who.id);
  report('player', who, p);
  if (mode === 'twin') {
    coin.setScore(p.name, 900);
    owner.setScore(p.name, key);
    report('twin', who, p);
  }
}

function offline(mode) {
  if (world.getAllPlayers().length || saved() === undefined) throw Error('need saved world without players');
  const [owner, coin, gift] = boards.map(objective);
  const who = only(owner, key);
  report('offline', who);
  if (!who) return;
  if (mode === 'award') {
    const sum = value(() => coin.addScore(who, 7));
    const created = value(() => { gift.setScore(who, 3); return gift.hasParticipant(who); });
    const byText = coin.getParticipants().find(i => i.type === Kind.FakePlayer);
    const textSum = byText ? value(() => coin.addScore(byText.displayName, 50)) : null;
    log({ phase: 'award', sum, created, textSum });
    report('written', who);
  } else if (mode === 'drop') {
    const deleted = value(() => coin.removeParticipant(who));
    const remaining = only(owner, key);
    const absent = [value(() => coin.hasParticipant(who)), value(() => coin.getScore(who))];
    const sum = remaining ? value(() => coin.addScore(remaining, 11)) : null;
    log({ phase: 'drop', deleted, absent, sum });
    report('restored', who);
  } else if (mode === 'unpin') {
    const removed = [coin, gift, owner].map(b => value(() => b.removeParticipant(who)));
    log({ phase: 'unpin', removed, valid: value(() => who.isValid),
      listed: value(() => sb().getParticipants().some(i => i.id === who.id)) });
    report('empty', who);
  }
}

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:ledger') return;
  const mode = e.message;
  const p = e.sourceEntity;
  try {
    if (mode === 'solo' || mode === 'twin') {
      if (p?.typeId === 'minecraft:player') init(mode, p);
    } else if (mode === 'check') {
      if (p?.typeId === 'minecraft:player') report('rejoin', p.scoreboardIdentity, p);
    } else if (['award', 'drop', 'unpin', 'inspect'].includes(mode)) offline(mode);
  } catch (e) {
    log({ failure: e.name });
  } finally {
    log({ finished: mode });
  }
});
