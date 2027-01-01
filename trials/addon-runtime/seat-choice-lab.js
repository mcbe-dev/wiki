import { GameMode, Player, system, world } from '@minecraft/server';
import './seat-choice.js';

let owner, cars = [], guests = [];
const rides = e => e?.isValid ? e.getComponent('minecraft:rideable') : undefined;
const parent = e => e?.isValid ? e.getComponent('minecraft:riding')?.entityRidingOn : undefined;
const placed = e => [e.location.x, e.location.y, e.location.z, e.getRotation().y].map(x => +x.toFixed(3));
const type = e => !e?.isValid ? null : e.typeId.split(':')[1];
const identify = e => cars.findIndex(c => c?.isValid && e?.isValid && c.id === e.id);
const log = (...args) => console.warn('[seat] ' + JSON.stringify([system.currentTick, ...args]));
const seatNames = ['seat_aqua','seat_gold','seat_rose'];
const children = e => rides(e)?.getRiders() ?? [];

function state(p, cmd) {
  const mount = parent(p);
  log(cmd, type(mount), identify(parent(mount) ?? mount), placed(p),
    cars.map(c => !c.isValid ? null : [type(c), placed(c), children(c).map(r =>
      [type(r), placed(r), children(r).map(type)])]));
}
function clear(p) {
  rides(parent(p))?.ejectRider(p);
  for (const a of guests) if (a.isValid) a.remove();
  for (const a of p.dimension.getEntities({ location: { x: 0.5, y: 64, z: 0.5 }, maxDistance: 20 })) {
    if (['shuttle','bench','board','seat_aqua','seat_gold','seat_rose','seat_plain','seat_guest'].includes(type(a))
      && a.typeId.startsWith('aw:')) a.remove();
  }
  cars = [];
  guests = [];
}
function aim(p, car, n) {
  const seat = children(car).find(r => type(r) === seatNames[n]);
  const at = seat?.location ?? { x: car.location.x + (n - 1) * 1.6, y: 64.35, z: car.location.z };
  p.runCommand('camera @s clear');
  p.teleport({ x: at.x, y: 64, z: at.z + 3.1 }, { rotation: { x: 14, y: 180 } });
  system.runTimeout(() => {
    if (p.isValid) log('ray', identify(car), n, p.getEntitiesFromViewDirection({ maxDistance: 5 })
      .map(x => [type(x.entity), +x.distance.toFixed(2)]));
  }, 6);
}
function mountGuest(car, n) {
  const chair = children(car).find(r => type(r) === seatNames[n]) ?? car;
  const g = car.dimension.spawnEntity('aw:seat_guest', car.location);
  guests.push(g);
  log('guest', n, rides(chair).addRider(g));
}
function watch(p, x, z, range) {
  p.runCommand('camera @s set minecraft:free pos ' + x + ' 66.7 ' + (z + range) + ' facing ' + x + ' 65 ' + z);
}
system.afterEvents.scriptEventReceive.subscribe(e => {
  if (e.id !== 'aw:seat' || !(e.sourceEntity instanceof Player)) return;
  const p = e.sourceEntity;
  const [cmd, i = '0', n = '0'] = e.message.split(' ');
  if (cmd === 'start' || cmd === 'return') {
    owner = p;
    if (cmd === 'start') {
      world.gameRules.doMobSpawning = false;
      world.gameRules.sendCommandFeedback = false;
      for (const line of ['fill -18 63 -12 18 63 16 smooth_stone','fill -18 64 -9 18 71 -9 gray_concrete',
        'time set noon','gamerule dodaylightcycle false','weather clear','gamerule doweathercycle false']) p.runCommand(line);
      p.teleport({ x: 0.5, y: 64, z: -4 }, { rotation: { x: 10, y: 0 } });
      p.setGameMode(GameMode.Survival);
    }
    cars = p.dimension.getEntities({ type: 'aw:shuttle' }).sort((a,b) => a.location.x - b.location.x);
    p.runCommand('hud @s hide all');
    state(p, cmd);
    return;
  }
  if (p.id !== owner?.id) return;
  const car = cars[+i];
  if (['pair','bench','board','single'].includes(cmd)) {
    clear(p);
    const names = cmd === 'pair' ? ['shuttle','shuttle'] : [cmd === 'single' ? 'shuttle' : cmd];
    cars = names.map((name,index) => {
      const actor = p.dimension.spawnEntity('aw:' + name, { x: names.length === 1 ? 0.5 : -2.7 + 6.4 * index, y: 64, z: 0.5 });
      actor.setRotation({ x: 0, y: 0 });
      if (name === 'board') {
        const chair = p.dimension.spawnEntity('aw:seat_plain', actor.location);
        rides(actor).addRider(chair);
      }
      return actor;
    });
    watch(p, 0.5, 0.5, cars.length === 1 ? 4.2 : 7.4);
  } else if (cmd === 'all') watch(p, 0.5, 1.2, 7.4);
  else if (cmd === 'view') watch(p, car.location.x, car.location.z, 4.2);
  else if (cmd === 'aim') aim(p, car, +n);
  else if (cmd === 'guest') mountGuest(car, +n);
  else if (cmd === 'drop') { const a = guests[+i]; if (a?.isValid) a.remove(); }
  else if (cmd === 'leave') rides(parent(p))?.ejectRider(p);
  else if (cmd === 'turn') car.setRotation({ x: 0, y: +n });
  else if (cmd === 'shift') car.teleport({ ...car.location, z: car.location.z + (+n) });
  else if (cmd === 'remove') car.remove();
  else if (cmd === 'count') log('count', p.dimension.getEntities().filter(a => a.typeId.startsWith('aw:seat_')).map(type));
  else if (cmd !== 'check') return;
  const stage = e.message;
  system.runTimeout(() => { if (p.isValid) state(p, stage); }, 10);
});
world.beforeEvents.playerInteractWithEntity.subscribe(e => {
  if (e.player.id === owner?.id) log('before', type(e.target), identify(parent(e.target) ?? e.target), children(e.target).map(type));
});
world.afterEvents.playerInteractWithEntity.subscribe(e => {
  if (e.player.id === owner?.id) log('after', type(e.target), type(parent(e.player)));
});
