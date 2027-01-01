// Single-player flat fixtures only. Replaces the wall strips at x=9.
import { system, world, Player } from '@minecraft/server';

const note = (...a) => world.sendMessage('TB ' + JSON.stringify([system.currentTick, ...a]));
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(undefined), n));
const at = (x, z) => ({ x: x + 0.5, y: -60, z: z + 0.5 });
const paths = [];
let active = false;
function reset() {
  while (paths.length) {
    const { actor, pin } = paths.pop();
    if (actor?.isValid) actor.remove();
    if (pin?.isValid) pin.remove();
  }
}
const round = x => Math.round(x * 100) / 100;
async function survey(p, key) {
  reset();
  const wall = key === 'wall';
  const d = p.dimension;
  for (const c of ['gamerule sendcommandfeedback false', 'difficulty peaceful', 'time set noon',
    'gamerule dodaylightcycle false', 'tp @s 2.5 -60 7.5 -90 14']) p.runCommand(c);
  await wait(12);
  for (let i = 0; i < 6; i++) {
    const z = i * 6 - 8;
    p.runCommand('fill 9 -60 ' + (z - 1) + ' 9 -58 ' + (z + 1) + (wall ? ' stone' : ' air'));
    const pin = d.spawnEntity('trailbell:pin' + i, at(14, z));
    const actor = d.spawnEntity('trailbell:probe' + i, at(4, z));
    paths.push({ actor, pin, z });
  }
  const start = system.currentTick;
  for (let n = 0; n <= 32; n++) {
    note(key, system.currentTick - start, ...paths.map(({ actor, pin, z }) => {
      if (!actor.isValid || !pin.isValid) return null;
      const v = actor.location;
      return [round(v.x), round(v.y + 60), round(v.z - z - 0.5)];
    }));
    await wait(5);
  }
  reset();
  note('done', key);
}
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  if (initialSpawn) system.runTimeout(() => player.sendMessage('TB_SURVEY'), 16);
});
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'trailbell:survey' || !(e.sourceEntity instanceof Player) || active ||
      !['flat', 'wall'].includes(e.message) || world.getAllPlayers().length !== 1) return;
  active = true;
  try { await survey(e.sourceEntity, e.message); }
  catch (e) { note('error', String(e)); }
  finally { active = false; }
});
