import {
  DisplaySlotId, PlayerPermissionLevel, ScoreboardIdentityType, system, world,
} from '@minecraft/server';

const slot = DisplaySlotId.Sidebar;
const id = 'aw_lamp';
const title = 'Harbor Light';
const row = 'Charge';
const key = 'aw_lamp_value';
const claim = 'aw_lamp_created';
const diagnostic = false;
let sequence = 0;

function readValue() {
  const n = world.getDynamicProperty(key);
  return typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= 100 ? n : 0;
}

/** @param {import('@minecraft/server').ScoreboardObjective | undefined} objective */
function ours(objective) {
  if (!objective || objective.id !== id || objective.displayName !== title ||
      world.getDynamicProperty(claim) !== true) return false;
  const entries = objective.getParticipants();
  return entries.length === 1 && entries[0].type === ScoreboardIdentityType.FakePlayer &&
    entries[0].displayName === row;
}

function active() {
  return world.scoreboard.getObjectiveAtDisplaySlot(slot)?.objective;
}

export function publish() {
  const display = active();
  if (!display || !ours(display)) return 'paused';
  const n = readValue();
  if (display.getScore(row) === n) return 'unchanged';
  display.setScore(row, n);
  return 'updated';
}

function show() {
  const board = world.scoreboard;
  const current = active();
  if (current) return ours(current) ? publish() : 'busy';
  let objective = board.getObjective(id);
  if (objective && !ours(objective)) return 'reserved';
  if (!objective) {
    objective = board.addObjective(id, title);
    objective.setScore(row, readValue());
    world.setDynamicProperty(claim, true);
  } else if (objective.getScore(row) !== readValue()) {
    // Refresh a hidden score before displaying it again.
    objective.setScore(row, readValue());
  }
  board.setObjectiveAtDisplaySlot(slot, { objective });
  return 'shown';
}

function hide() {
  if (!ours(active())) return 'paused';
  world.scoreboard.clearObjectiveAtDisplaySlot(slot);
  return 'hidden';
}

/** @param {number} n @param {boolean} [send] */
export function setCharge(n, send = true) {
  if (!Number.isInteger(n) || n < 0 || n > 100) return 'invalid';
  if (world.getDynamicProperty(key) !== n) world.setDynamicProperty(key, n);
  return send ? publish() : 'stored';
}

/** @param {string} phase @param {string} result */
function report(phase, result) {
  if (!diagnostic) return;
  const current = active();
  const own = world.scoreboard.getObjective(id);
  console.warn('AW-LAMP ' + JSON.stringify({
    tick: system.currentTick, phase, result, stored: readValue(),
    slot: current ? (ours(current) ? 'light' : 'other') : 'empty',
    score: own && ours(own) ? own.getScore(row) : null,
  }));
}

/** @param {number} token */
function demo(token) {
  const status = show();
  if (status === 'busy' || status === 'reserved') return status;
  [0, 25, 50, 75, 100, 37, 0].forEach((n, i) => system.runTimeout(() => {
    if (sequence !== token) return;
    if (!ours(active())) {
      sequence++;
      report('step-' + i, 'paused');
      return;
    }
    report('step-' + i, setCharge(n));
  }, 1 + 50 * i));
  return 'started';
}

/** @param {string} command */
function execute(command) {
  if (command === 'read') return 'read';
  if (!/^(show|off|sync|demo|(store )?(100|[1-9]?[0-9]))$/.test(command)) return 'invalid';
  sequence++;
  if (command === 'show') return show();
  if (command === 'off') return hide();
  if (command === 'sync') return publish();
  if (command === 'demo') return demo(sequence);
  return command.startsWith('store ') ? setCharge(Number(command.slice(6)), false) : setCharge(Number(command));
}

system.afterEvents.scriptEventReceive.subscribe(({ id: event, sourceEntity, message }) => {
  if (event !== 'aw:lamp' || sourceEntity?.typeId !== 'minecraft:player') return;
  const player = /** @type {import('@minecraft/server').Player} */ (sourceEntity);
  if (player.playerPermissionLevel !== PlayerPermissionLevel.Operator) return;
  const command = message.trim();
  const result = execute(command);
  report(result === 'invalid' ? 'invalid' : command.replace(' ', '-'), result);
  if (['busy', 'reserved', 'invalid', 'read', 'paused'].includes(result)) {
    player.sendMessage('Harbor Light | ' + result + ' | ' + readValue() + '%');
  }
});
