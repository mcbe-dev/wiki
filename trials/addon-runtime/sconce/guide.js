import { Player, system } from '@minecraft/server';

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity: player }) => {
  if (id !== 'sconce:read' || !(player instanceof Player)) return;
  const hit = player.getBlockFromViewDirection({ maxDistance: 8 });
  if (!hit) return player.sendMessage('Sconce | Aim at a block within 8 blocks.');
  const b = hit.block;
  const levels = [[0,0,0], [0,1,0], [0,0,-1], [1,0,0], [0,0,1], [-1,0,0], [0,-1,0]].map(([x,y,z]) => {
    try {
      const cell = b.offset({ x, y, z });
      return cell ? cell.getLightLevel() + '/' + cell.getSkyLightLevel() : '-';
    } catch { return '-'; }
  });
  player.sendMessage('Sconce | ' + b.typeId + '\nTotal/Sky   Center Up N E S W Down\n' + levels.join('   '));
});
