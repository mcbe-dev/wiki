// Preview only. No block, entity or structure changes.
import { system, Player } from '@minecraft/server';
import { size, local, pixels, colors, degrees } from './tile.js';
import { pin, rotate } from './placement.js';

const pos = ({ x, y, z }) => [x, y, z].join(', ');
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'plumb:preview' || !(p instanceof Player)) return;
  const angle = degrees.find((n) => String(n) === message.trim());
  if (angle === undefined) {
    p.sendMessage('Usage: /scriptevent plumb:preview 0|90|180|270');
    return;
  }
  const { x, y, z } = p.location;
  const target = { x: Math.floor(x), y: Math.floor(y), z: Math.floor(z) - 3 };
  const { min, max } = pin(size, local, target, angle);
  try {
    for (let z = 0; z < size.z; z++)
      for (let x = 0; x < size.x; x++) {
        const { offset } = rotate(size, { x, y: 0, z }, angle);
        p.spawnParticle('plumb:' + colors[pixels[z][x]], {
          x: min.x + offset.x + 0.5,
          y: min.y + 0.18,
          z: min.z + offset.z + 0.5,
        });
      }
    p.sendMessage('Plumb ' + angle + '°   + ' + pos(target) + '   min ' + pos(min) + '   max ' + pos(max));
  } catch {
    p.sendMessage('Preview incomplete. Check the loaded area and the Plumb resource pack.');
  }
});
