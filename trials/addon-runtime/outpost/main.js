import {
  DisplaySlotId, PlayerPermissionLevel, ScoreboardIdentityType, system, world,
} from '@minecraft/server';

const slot = DisplaySlotId.Sidebar;
const objectiveId = 'aw_outpost';
const title = 'Outpost';
const claim = 'outpost:created';
const storage = 'outpost:stores';
const keys = ['water', 'power', 'food'];
const rows = ['+Water', '+Power', '+Food'];
let generation = 0;

/** @param {number} n */
function percent(n) {
  return Number.isInteger(n) && n >= 0 && n <= 100;
}

/** @returns {number[]} */
function read() {
  const raw = world.getDynamicProperty(storage);
  if (typeof raw === 'string' && /^(100|[1-9]?[0-9])(,(100|[1-9]?[0-9])){2}$/.test(raw)) {
    return raw.split(',').map(Number);
  }
  return [18, 54, 91];
}

/** @param {import('@minecraft/server').ScoreboardObjective | undefined} objective */
function owned(objective) {
  if (!objective || objective.id !== objectiveId || objective.displayName !== title ||
      world.getDynamicProperty(claim) !== true) return false;
  const entries = objective.getParticipants();
  return entries.length === rows.length && rows.every(row =>
    entries.some(p => p.type === ScoreboardIdentityType.FakePlayer && p.displayName === row));
}

function active() {
  return world.scoreboard.getObjectiveAtDisplaySlot(slot)?.objective;
}

/** @param {import('@minecraft/server').ScoreboardObjective} objective */
function publish(objective) {
  const next = read();
  rows.forEach((row, i) => {
    if (objective.getScore(row) !== next[i]) objective.setScore(row, next[i]);
  });
}

function show() {
  const board = world.scoreboard;
  const current = active();
  if (current && !owned(current)) return 'busy';
  let objective = board.getObjective(objectiveId);
  if (objective && !owned(objective)) return 'reserved';
  if (!objective) {
    objective = board.addObjective(objectiveId, title);
    read().forEach((value, i) => objective.setScore(rows[i], value));
    world.setDynamicProperty(claim, true);
  } else {
    publish(objective);
  }
  if (!current) board.setObjectiveAtDisplaySlot(slot, { objective });
  return 'shown';
}

function hide() {
  if (!owned(active())) return 'paused';
  world.scoreboard.clearObjectiveAtDisplaySlot(slot);
  return 'hidden';
}

/** @param {number[]} values */
function store(values) {
  const raw = values.join(',');
  if (world.getDynamicProperty(storage) !== raw) world.setDynamicProperty(storage, raw);
  const current = active();
  if (!current || !owned(current)) return 'stored';
  publish(current);
  return 'updated';
}

/**
 * Feed only public, world-wide percentages. Manual updates stop the demo.
 * @param {{water?: number, power?: number, food?: number}} change
 */
export function setSupplies(change) {
  const values = read();
  const fields = Object.entries(change);
  if (!fields.length) return 'invalid';
  for (const [name, value] of fields) {
    const index = keys.indexOf(name);
    if (index === -1 || !percent(value)) return 'invalid';
    values[index] = value;
  }
  generation++;
  return store(values);
}

function demo() {
  const status = show();
  if (status !== 'shown') return status;
  const token = generation;
  const frames = [[18, 54, 91], [91, 54, 18], [50, 50, 50], [0, 100, 0], [100, 0, 100], [18, 54, 91]];
  frames.forEach((values, i) => system.runTimeout(() => {
    if (generation !== token) return;
    if (!owned(active())) {
      generation++;
      return;
    }
    store(values);
  }, 1 + 40 * i));
  return 'demo';
}

/** @param {string} command */
function execute(command) {
  if (command === 'read') return 'read';
  if (command === 'show' || command === 'off' || command === 'demo') {
    generation++;
    return command === 'show' ? show() : command === 'off' ? hide() : demo();
  }
  const [op, ...args] = command.split(/\s+/);
  if (!args.every(s => /^(100|[1-9]?[0-9])$/.test(s))) return 'invalid';
  if (op === 'set' && args.length === 3) {
    const [water, power, food] = args.map(Number);
    return setSupplies({ water, power, food });
  }
  if (keys.includes(op) && args.length === 1) return setSupplies({ [op]: Number(args[0]) });
  return 'invalid';
}

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity }) => {
  if (id !== 'aw:outpost' || sourceEntity?.typeId !== 'minecraft:player') return;
  const player = /** @type {import('@minecraft/server').Player} */ (sourceEntity);
  if (player.playerPermissionLevel !== PlayerPermissionLevel.Operator) return;
  const result = execute(message.trim());
  if (['read', 'paused', 'reserved', 'busy', 'invalid', 'stored'].includes(result)) {
    player.sendMessage('Outpost | ' + result + ' | ' + read().join(' / '));
  }
});
