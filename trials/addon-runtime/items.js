import { system, world } from '@minecraft/server';

const { name, role } = /*CONFIG*/{};
world.afterEvents.playerSpawn.subscribe(({ initialSpawn }) => {
  if (!initialSpawn) return;
  const line = 'AW ' + JSON.stringify({ pack: name, role, tick: system.currentTick, op: 'ready' });
  console.warn(line);
  world.sendMessage(line);
});
