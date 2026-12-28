import { ItemStack, system, world } from '@minecraft/server';

const { cases } = /*CONFIG*/{};
const target = { x: 0, y: 65, z: 3 };
const control = { x: 1, y: 65, z: 3 };
const at = (b, p) => b.x === p.x && b.y === p.y && b.z === p.z;
const on = permutation => permutation.getState('aw:on') ?? null;
let trial, sample;
let events = [];
function record(kind, ...args) {
  events.push([system.currentTick, kind, ...args]);
}
function log(op, extra = {}) {
  const row = { pack: 'life', tick: system.currentTick, op, ...trial, events, ...extra };
  const line = 'AW ' + JSON.stringify(row);
  console.warn(line);
  world.sendMessage(line);
  events = [];
}

system.beforeEvents.startup.subscribe(({ blockComponentRegistry: registry }) => {
  registry.registerCustomComponent('aw:clock', {
    onTick({ block }) {
      if (sample && at(block, control)) sample.control.push(system.currentTick);
    }
  });
  // C is registered but supplies none of the three callbacks under test.
  registry.registerCustomComponent('aw:c', { onPlayerInteract() {} });
  for (const id of ['a', 'b']) {
    registry.registerCustomComponent('aw:' + id, {
      beforeOnPlayerPlace(event, { params }) {
        if (!trial || !at(event.block, target)) return;
        const original = event.permutationToPlace;
        if (trial.want) event.permutationToPlace = original.withState('aw:on', true);
        record('placing', params.label, on(original), on(event.permutationToPlace));
      },
      onPlace({ block }, { params }) {
        if (at(block, target)) record('place', params.label, on(block.permutation));
      },
      onTick({ block }, { params }) {
        if (sample && at(block, target)) {
          sample.pulses.push([system.currentTick, params.label, on(block.permutation)]);
        }
      },
      onPlayerBreak({ block, brokenBlockPermutation }, { params }) {
        if (at(block, target)) record('break', params.label, on(brokenBlockPermutation), block.typeId);
      }
    });
  }
});
world.afterEvents.playerSpawn.subscribe(({ initialSpawn }) => {
  if (initialSpawn) log('ready', { cases });
});
world.afterEvents.playerPlaceBlock.subscribe(({ block }) => {
  if (at(block, target)) record('placed', block.typeId, on(block.permutation));
});
world.beforeEvents.playerBreakBlock.subscribe(({ block }) => {
  if (at(block, target)) record('before', block.typeId, on(block.permutation));
});
world.afterEvents.playerBreakBlock.subscribe(({ block, brokenBlockPermutation }) => {
  if (at(block, target)) record('after', brokenBlockPermutation.type.id, on(brokenBlockPermutation), block.typeId);
});
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:life' || player?.typeId !== 'minecraft:player' || sample) return;
  const [op, toggle, run] = message.split(' ');
  const dim = player.dimension;
  const bag = player.getComponent('minecraft:inventory').container;
  const b = dim.getBlock(target);
  try {
    if (cases.includes(op) && ['0', '1'].includes(toggle)) {
      trial = { id: op, want: toggle === '1', run };
      events = [];
      dim.getBlock({ x: 0, y: 63, z: 0 }).setType('minecraft:stone');
      dim.getBlock({ x: 0, y: 65, z: 4 }).setType('minecraft:stone');
      b.setType('minecraft:air');
      dim.getBlock(control).setType('aw:clock_block');
      player.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 0, y: 0 } });
      bag.setItem(player.selectedSlotIndex, new ItemStack('aw:' + op));
      log('armed');
    } else if (trial && op === 'sample') {
      bag.setItem(player.selectedSlotIndex);
      if (b.typeId !== 'aw:' + trial.id) {
        log('missing', { actual: b.typeId });
        return;
      }
      sample = { start: system.currentTick, control: [], pulses: [] };
      system.runTimeout(() => {
        const seen = sample;
        sample = undefined;
        const placed = dim.getBlock(target);
        log('sample', { ...seen, type: placed.typeId, on: on(placed.permutation) });
      }, 24);
    } else if (trial && op === 'read') {
      log('read', { type: b.typeId });
    }
  } catch (e) {
    sample = undefined;
    log('error', { message, error: String(e) });
  }
});
