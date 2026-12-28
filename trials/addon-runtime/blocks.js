import { ItemStack, system, world } from '@minecraft/server';

const { name, cases } = /*CONFIG*/{};
const target = { x: 0, y: 65, z: 3 };
const atTarget = ({ x, y, z }) => x === target.x && y === target.y && z === target.z;
const state = perm => perm.getState('aw:on') ?? null;
let current;
let events = [];

function record(kind, ...args) {
  events.push([system.currentTick, kind, ...args]);
}
function report(op, extra = {}) {
  const entry = { pack: name, tick: system.currentTick, op, id: current, events, ...extra };
  const line = 'AW ' + JSON.stringify(entry);
  console.warn(line);
  world.sendMessage(line);
  events = [];
}

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  for (const id of ['a', 'b', 'c', 'd']) {
    const hooks = {
      beforeOnPlayerPlace({ block, permutationToPlace }, { params }) {
        if (atTarget(block)) record('placing', params.label, state(permutationToPlace));
      },
      onPlace({ block }, { params }) {
        if (atTarget(block)) record('placed', params.label, state(block.permutation));
      },
      onBlockStateChange({ block, previousPermutation }, { params }) {
        if (atTarget(block)) record('change', params.label, state(previousPermutation), state(block.permutation));
      }
    };
    if (id !== 'c') {
      hooks.onPlayerInteract = ({ block }, { params }) => {
        if (atTarget(block)) record('use', params.label, state(block.permutation));
      };
    }
    blockComponentRegistry.registerCustomComponent('aw:' + id, hooks);
  }
});
world.afterEvents.playerSpawn.subscribe(({ initialSpawn }) => {
  if (initialSpawn) report('ready', { cases });
});
world.afterEvents.playerPlaceBlock.subscribe(({ block }) => {
  if (atTarget(block)) record('placeInput', block.typeId, state(block.permutation));
});
world.beforeEvents.playerInteractWithBlock.subscribe(({ block, isFirstEvent, itemStack }) => {
  if (atTarget(block)) record('input', isFirstEvent, state(block.permutation), itemStack?.typeId ?? null);
});
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: player }) => {
  if (id !== 'aw:block' || player?.typeId !== 'minecraft:player') return;
  const dim = player.dimension;
  const bag = player.getComponent('minecraft:inventory').container;
  const block = dim.getBlock(target);
  if (cases.includes(message)) {
    current = message;
    events = [];
    dim.getBlock({ x: 0, y: 63, z: 0 }).setType('minecraft:stone');
    dim.getBlock({ x: 0, y: 65, z: 4 }).setType('minecraft:stone');
    block.setType('minecraft:air');
    player.teleport({ x: 0.5, y: 64, z: 0.5 }, { rotation: { x: 0, y: 0 } });
    bag.setItem(player.selectedSlotIndex, new ItemStack('aw:' + current));
    report('armed');
    return;
  }
  if (!current) return;
  if (block.typeId !== 'aw:' + current) {
    report('wrongBlock', { actual: block.typeId });
    return;
  }
  if (message === 'empty') bag.setItem(player.selectedSlotIndex);
  if (message === 'toggle') {
    const old = state(block.permutation);
    block.setPermutation(block.permutation.withState('aw:on', !old));
    record('set', old, state(block.permutation));
  }
  if (message === 'read' || message === 'empty') report(message, { on: state(block.permutation) });
});
