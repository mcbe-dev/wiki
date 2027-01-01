import {
  CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus,
  LocationWaypoint, Player, WaypointTexture, system, world,
} from '@minecraft/server';
import { label, point, property, safe, slots, unpack } from './point.js';

const lang = 'ko';
const style = [
  { texture: WaypointTexture.Circle, color: { red: 0.14, green: 0.97, blue: 1.00 } },
  { texture: WaypointTexture.Square, color: { red: 1.00, green: 0.63, blue: 0.07 } },
  { texture: WaypointTexture.SmallStar, color: { red: 1.00, green: 0.36, blue: 0.78 } },
];

function read(player, n) {
  return unpack(player.getDynamicProperty(property(n)));
}

// This pack owns only these three markers. Other features in the same
// behavior pack should share a registry instead of clearing the whole set.
function restore(player) {
  if (!player.isValid) return;
  const dim = player.dimension;
  const bar = player.locatorBar;
  const pins = [];
  for (const n of slots) {
    const pin = read(player, n);
    if (!pin || pin.dimension !== dim.id) continue;
    const { texture, color } = style[n - 1];
    pins.push(new LocationWaypoint(
      { dimension: dim, x: pin.x + 0.5, y: pin.y, z: pin.z + 0.5 },
      { textureBoundsList: [{ lowerBound: 0, texture }] },
      color,
    ));
  }
  bar.removeAllWaypoints();
  for (const pin of pins) bar.addWaypoint(pin);
}

function refresh(player) {
  if (!player.isValid) return;
  try {
    restore(player);
  } catch (error) {
    console.warn('Hearthpin ' + String(error?.reason ?? error?.name ?? 'restore'));
    player.sendMessage(lang === 'ko' ? '표식을 표시하지 못했습니다. /hp:seek 1 로 다시 불러오세요.'
      : 'Unable to display pins. Use /hp:seek 1 to refresh.');
  }
}

function apply(player, op, n, x, z) {
  const pos = player.location;
  const dimension = player.dimension.id;
  if (op === 'unpin') {
    player.setDynamicProperty(property(n), undefined);
  } else if (op !== 'seek') {
    if (op === 'here') { x = Math.floor(pos.x); z = Math.floor(pos.z); }
    const pin = point(dimension, x, pos.y, z);
    if (!pin) return;
    player.setDynamicProperty(property(n), JSON.stringify(pin));
  }
  refresh(player);
  player.onScreenDisplay.setActionBar(label(lang, n, read(player, n), pos, player.getRotation().y, dimension));
}

system.beforeEvents.startup.subscribe(({ customCommandRegistry }) => {
  for (const [op, description] of [
    ['pin', 'Set a marker in slot 1-3 using X Z'],
    ['here', 'Remember my current block in slot 1-3'],
    ['seek', 'Show direction and distance to slot 1-3'],
    ['unpin', 'Clear slot 1-3'],
  ]) {
    const parameters = op === 'pin' ? ['slot', 'x', 'z'] : ['slot'];
    customCommandRegistry.registerCommand({
      name: 'hp:' + op, description,
      permissionLevel: CommandPermissionLevel.Any, cheatsRequired: false,
      mandatoryParameters: parameters.map(name => ({ name, type: CustomCommandParamType.Integer })),
    }, (origin, n, x, z) => {
      const player = origin.sourceEntity;
      if (!(player instanceof Player) || !slots.includes(n) ||
          (op === 'pin' && (!safe(x) || !safe(z)))) {
        return { status: CustomCommandStatus.Failure, message: lang === 'ko' ? '슬롯 1~3, X와 Z는 각각 -29999999~29999999 사이의 정수입니다.'
          : 'Slot 1-3, |X| and |Z| < 30000000' };
      }
      const dim = player.dimension.id;
      system.run(() => {
        if (player.isValid && player.dimension.id === dim) apply(player, op, n, x, z);
      });
      return { status: CustomCommandStatus.Success };
    });
  }
});

world.afterEvents.playerSpawn.subscribe(({ player }) => {
  system.runTimeout(() => refresh(player), 40);
});
world.afterEvents.playerDimensionChange.subscribe(({ player }) => {
  system.run(() => refresh(player));
});
