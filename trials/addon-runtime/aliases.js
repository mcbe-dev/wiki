import { system, world } from '@minecraft/server';

const ids = ['aw_anchor', 'aw_balance', 'aw_bonus'];
const modes = ['exact', 'case', 'different', 'pin', 'gone', 'first'];
const token = 'aw:aliases';
const value = get => {
  try { return get() ?? null; } catch (e) { return 'throws:' + e.name; }
};
const log = row => console.warn('[aliases] ' + JSON.stringify(row));

function check(p, phase) {
  const encoded = world.getDynamicProperty(token);
  if (typeof encoded !== 'string') return;
  const { mode, old, named, prefixed } = JSON.parse(encoded);
  const boards = ids.map(id => world.scoreboard.getObjective(id));
  const tag = i => i.id === named ? 'named' : i.id === old ? 'old' : i.id === prefixed ? 'prefixed' : 'new';
  const snapshot = () => world.scoreboard.getParticipants().filter(i => boards.some(b => b.hasParticipant(i)))
    .map(i => ({
      from: tag(i), type: i.type, exact: i.displayName === p.name,
      fold: i.displayName.toLowerCase() === p.name.toLowerCase(),
      scores: boards.map(b => value(() => b.getScore(i)))
    }));
  const rows = snapshot();
  const playerId = p.scoreboardIdentity;
  const direct = boards.map(b => value(() => b.getScore(p)));
  const text = boards.map(b => value(() => b.getScore(p.name)));
  const after = snapshot();
  log({ phase, mode, rows, player: playerId ? tag(playerId) : null, direct, text,
    unchanged: JSON.stringify(rows) === JSON.stringify(after) });
}

function setup(p, mode) {
  if (world.getDynamicProperty(token) !== undefined || ids.some(id => world.scoreboard.getObjective(id))) return;
  if (p.scoreboardIdentity) throw Error('need unscored host');
  const [anchor, balance, bonus] = ids.map(id => world.scoreboard.addObjective(id, id));
  const otherCase = p.name === p.name.toLowerCase() ? p.name.toUpperCase() : p.name.toLowerCase();
  if (mode === 'case' && otherCase === p.name) throw Error('need cased name');
  const name = mode === 'case' ? otherCase : mode === 'different' ? p.name + '_aw' : p.name;
  if (['pin', 'gone'].includes(mode)) anchor.setScore(p, 13);
  balance.setScore(name, 900);
  bonus.setScore(name, 42);
  const named = balance.getScores().find(r => r.score === 900).participant.id;
  balance.setScore('.aw:' + p.name, 755);
  const prefixed = balance.getScores().find(r => r.score === 755).participant.id;
  if (mode === 'first') anchor.setScore(p, 13);
  const old = p.scoreboardIdentity?.id ?? null;
  const saved = JSON.stringify({ mode, old, named, prefixed });
  world.setDynamicProperty(token, saved);
  if (mode === 'gone') anchor.removeParticipant(p);
  check(p, 'made');
}

world.afterEvents.playerSpawn.subscribe(e => {
  if (e.initialSpawn) check(e.player, 'spawn');
});

system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:aliases' || e.sourceEntity?.typeId !== 'minecraft:player') return;
  const p = e.sourceEntity;
  try {
    if (modes.includes(e.message)) setup(p, e.message);
    else if (e.message === 'check') check(p, 'check');
  } catch (e) {
    log({ failure: e.name });
  }
});
