import { Player, system } from '@minecraft/server';
import { readPolicy, readLinks } from './ports.js';

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'joint:read' || !(p instanceof Player)) return;
  const block =
    message.trim() === 'below'
      ? p.dimension.getBlock({
          x: Math.floor(p.location.x),
          y: Math.floor(p.location.y) - 1,
          z: Math.floor(p.location.z),
        })
      : p.getBlockFromViewDirection({ maxDistance: 8 })?.block;
  if (!block) {
    p.sendMessage('Look at a block within 8 blocks.');
    return;
  }
  const perm = block.permutation;
  const copy = readPolicy(perm);
  const mode = copy ? copy.mode + ' ' + (copy.directions.join(',') || '-') : 'unknown';
  const flags = readLinks(perm)
    .map((v) => (v === true ? '1' : v === false ? '0' : '?'))
    .join('');
  p.sendMessage(block.typeId + ' | in: ' + mode + ' | links NESW: ' + flags);
});
