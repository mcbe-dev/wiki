import { system, world } from '@minecraft/server';

const SOURCE = 'aw:wickline_switch';
const LAMP = 'aw:wickline_lamp';
const SHARD = 'minecraft:amethyst_shard';
const selected = new Map();
const equal = (a, b) => !!a && a.x === b.x && a.y === b.y && a.z === b.z;
const name = (dim, p) => 'aw:wickline_' + dim.id.replace(':', '_') + '_' + [p.x, p.y, p.z].join('_');

export function partner(block) {
  const v = world.getDynamicProperty(name(block.dimension, block.location));
  if (typeof v === 'object' && v && [v.x, v.y, v.z].every(Number.isInteger)) return v;
}

function nearby(dim, pos) {
  if (!pos) return;
  // Pack data contains positions of previously placed blocks in this dimension.
  if (!dim.isChunkLoaded(pos)) return;
  return dim.getBlock(pos);
}

function linked(block) {
  const other = nearby(block.dimension, partner(block));
  const expected = block.typeId === SOURCE ? LAMP : SOURCE;
  if (other?.typeId === expected && equal(partner(other), block.location)) return other;
}

const read = (b, key) => b.permutation.getAllStates()[key] === true;
function write(block, key, value) {
  if (read(block, key) !== value) block.setPermutation(block.permutation.withState(key, value));
}

// Both inputs must be off for the remote lamp to go dark.
export function sync(source, lamp) {
  const on = read(source, 'aw:manual') || read(source, 'aw:powered');
  write(lamp, 'aw:lit', on);
  return on;
}

function detach(block, sourceBroken) {
  const pos = partner(block);
  if (!pos) return;
  const d = block.dimension;
  const key = name(d, block.location);
  const reverse = name(d, pos);
  const back = world.getDynamicProperty(reverse);
  world.setDynamicProperty(key, undefined);
  if (typeof back !== 'object' || !equal(back, block.location)) return;
  world.setDynamicProperty(reverse, undefined);
  if (sourceBroken) {
    const lamp = nearby(d, pos);
    if (lamp?.typeId === LAMP) write(lamp, 'aw:lit', false);
  }
}

function item(player) {
  return player.getComponent('minecraft:inventory')?.container?.getItem(player.selectedSlotIndex)?.typeId;
}

function say(player, text) {
  player.onScreenDisplay.setActionBar(text);
}

export function install(trace = (_kind, _data) => {}) {
  world.afterEvents.playerLeave.subscribe(({ playerId }) => selected.delete(playerId));
  system.beforeEvents.startup.subscribe(({ blockComponentRegistry: registry }) => {
    registry.registerCustomComponent('aw:wickline_input', {
      onPlayerInteract({ block, player }) {
        if (!player || block.typeId !== SOURCE) return;
        const held = item(player);
        if (held === SHARD) {
          selected.set(player.id, { dimension: block.dimension.id, pos: block.location, expires: system.currentTick + 1200 });
          say(player, 'Wickline  /  Select a lamp');
          trace('choose', { at: block.location });
          return;
        }
        if (held) return;
        const lamp = linked(block);
        if (!lamp) {
          say(player, 'Wickline  /  Link a nearby lamp with an amethyst shard');
          trace('unavailable', { at: block.location });
          return;
        }
        const manual = !read(block, 'aw:manual');
        write(block, 'aw:manual', manual);
        const on = sync(block, lamp);
        const powered = read(block, 'aw:powered');
        say(player, 'Manual ' + (manual ? 'ON' : 'OFF') + '  /  Power ' + (powered ? 'ON' : 'OFF'));
        trace('click', { manual, powered, on, at: block.location });
      },
      onRedstoneUpdate({ block, previousPowerLevel: previous, powerLevel: power }) {
        if (block.typeId !== SOURCE) return;
        write(block, 'aw:powered', power > 0);
        const lamp = linked(block);
        const on = lamp ? sync(block, lamp) : null;
        trace('power', { previous, power, on, at: block.location });
      },
      onBreak({ block }) {
        detach(block, true);
        trace('break-switch', { at: block.location });
      },
    });
    registry.registerCustomComponent('aw:wickline_output', {
      onPlayerInteract({ block: lamp, player }) {
        if (!player || lamp.typeId !== LAMP || item(player) !== SHARD) return;
        const first = selected.get(player.id);
        selected.delete(player.id);
        if (!first || first.expires < system.currentTick || first.dimension !== lamp.dimension.id) {
          say(player, 'Wickline  /  Select the switch first');
          return;
        }
        const d = lamp.dimension;
        const source = nearby(d, first.pos);
        if (source?.typeId !== SOURCE) {
          say(player, 'Wickline  /  Switch unavailable');
          return;
        }
        if (equal(partner(source), lamp.location) && equal(partner(lamp), source.location)) {
          detach(source, true);
          say(player, 'Wickline  /  Disconnected');
          trace('unlink', { at: lamp.location });
          return;
        }
        if (partner(source) || partner(lamp)) {
          say(player, 'Wickline  /  Disconnect the existing pair first');
          trace('occupied', { at: lamp.location });
          return;
        }
        world.setDynamicProperty(name(d, source.location), lamp.location);
        world.setDynamicProperty(name(d, lamp.location), source.location);
        const on = sync(source, lamp);
        say(player, 'Wickline  /  Connected');
        trace('link', { source: source.location, lamp: lamp.location, on });
      },
      onBreak({ block }) {
        detach(block, false);
        trace('break-lamp', { at: block.location });
      },
    });
  });
}
