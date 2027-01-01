import { world, system, ItemStack } from '@minecraft/server';
const modes =
  'original absent plain private owner both inventory minecart chested offer tame lock signal'.split(
    ' ',
  );
const origin = { x: 0.5, y: -60, z: 0.5 },
  stand = { x: 0.5, y: -60, z: 3.5 };
const out = (op, data = {}) =>
  console.warn('[caddy] ' + JSON.stringify({ op, t: system.currentTick, ...data }));
const inv = (e) => e?.getComponent('minecraft:inventory');
const playerBox = (p) => inv(p).container;
const isCaddy = (e) => e?.typeId?.startsWith('aw:caddy_');
const item = (i) =>
  i ? [i.typeId.slice(10), i.amount, i.nameTag === 'Caddy token' ? 1 : 0] : null;
const list = (b) => {
  let a = [];
  if (b)
    for (let i = 0; i < b.size; i++) {
      let k = b.getItem(i);
      if (k) a.push([i, ...item(k)]);
    }
  return a;
};
const cursor = (p) => item(p.getComponent('minecraft:cursor_inventory')?.item);
function info(e) {
  if (!e?.isValid) return null;
  const b = inv(e);
  return {
    kind: e.typeId.slice(9),
    type: b.containerType,
    slots: b.container?.size,
    hidden: b.private,
    owner: b.restrictToOwner,
    hopper: b.canBeSiphonedFrom,
    tamed: e.getComponent('minecraft:tameable')?.isTamed ?? null,
    used: e.hasTag('aw_opened'),
  };
}
let focus,
  owner,
  last,
  n = 0;
function read(p, op = 'change') {
  if (!p?.isValid) return;
  let e = focus?.isValid ? focus : null;
  const data = {
    n,
    kind: e?.typeId.slice(9) ?? null,
    bag: list(playerBox(p)),
    box: list(inv(e)?.container),
    cursor: cursor(p),
    selected: p.selectedSlotIndex,
    used: e?.hasTag('aw_opened') ?? false,
    mark: e?.getProperty('aw:marked') ?? null,
    tamed: e?.getComponent('minecraft:tameable')?.isTamed ?? null,
  };
  const key = JSON.stringify(data);
  if (op !== 'change' || last !== key) out(op, data);
  last = key;
}
function token(p) {
  let b = playerBox(p);
  if (b.emptySlotsCount !== b.size || cursor(p))
    throw Error('Begin in a new world with empty slots and cursor');
  let it = new ItemStack('minecraft:emerald', 3);
  it.nameTag = 'Caddy token';
  b.setItem(1, it);
}
function marked(p) {
  const all = list(playerBox(p));
  return (
    all.length === 1 &&
    JSON.stringify(all[0]) === JSON.stringify([1, 'emerald', 3, 1]) &&
    !cursor(p)
  );
}
function release(p) {
  if (!marked(p)) throw Error('Return the token to the second hotbar slot first');
  if (focus?.isValid) {
    const b = inv(focus).container;
    if (b.emptySlotsCount !== b.size) throw Error('Empty the target first');
    focus.remove();
  }
  focus = undefined;
}
function pose(p) {
  p.teleport(stand, { rotation: { x: 19.2, y: 180 } });
  p.selectedSlotIndex = 0;
}
function run(p, s) {
  const d = p.dimension;
  if (d.id !== 'minecraft:overworld') return;
  if (s === 'pad') {
    for (let i = 0; i < 26; i++) out('pad', { s: '-'.repeat(180) });
    return;
  }
  if (s === 'setup') {
    if (owner || d.getEntities({ families: ['aw_caddy'] }).length)
      throw Error('Start with no crates');
    token(p);
    owner = p;
    for (const c of [
      'gamerule sendcommandfeedback false',
      'gamerule domobspawning false',
      'gamerule dodaylightcycle false',
      'time set noon',
      'weather clear',
      'fill -7 -61 -7 7 -61 7 smooth_stone',
      'gamemode survival @s',
    ])
      p.runCommand(c);
    pose(p);
    read(p, 'setup');
    return;
  }
  if (s === 'resume') {
    const all = d.getEntities({ families: ['aw_caddy'] });
    if (all.length !== 1 || !isCaddy(all[0])) throw Error('Expected one crate');
    owner = p;
    focus = all[0];
    out('resumed', info(focus));
    read(p, 'read');
    return;
  }
  if (p.id !== owner?.id) return;
  if (modes.includes(s)) {
    release(p);
    pose(p);
    n++;
    focus = d.spawnEntity('aw:caddy_' + s, origin);
    out('spawn', { n, ...info(focus) });
    read(p, 'initial');
    return;
  }
  if (s === 'stick') {
    if (!marked(p)) throw Error('Return token before using the test stick');
    let tool = new ItemStack('minecraft:stick', 1);
    tool.nameTag = 'Caddy marker';
    playerBox(p).setItem(0, tool);
    return;
  }
  if (s === 'empty') {
    let st = playerBox(p).getItem(0);
    if (st?.typeId !== 'minecraft:stick' || st.nameTag !== 'Caddy marker' || st.amount !== 1)
      throw Error('Expected test stick');
    playerBox(p).setItem(0);
    return;
  }
  if (s === 'read') {
    read(p, 'read');
    return;
  }
  if (s === 'stop') {
    release(p);
    playerBox(p).setItem(1);
    p.runCommand('gamemode creative @s');
    read(p, 'stop');
    owner = undefined;
    return;
  }
}
world.beforeEvents.playerInteractWithEntity.subscribe((e) => {
  if (isCaddy(e.target))
    out('before', { n, kind: e.target.typeId.slice(9), hand: item(e.itemStack) });
});
world.afterEvents.playerInteractWithEntity.subscribe((e) => {
  if (isCaddy(e.target))
    out('after', { n, kind: e.target.typeId.slice(9), hand: item(e.beforeItemStack) });
});
system.runInterval(() => {
  try {
    if (owner) read(owner);
  } catch (e) {
    owner = undefined;
    out('error', { msg: String(e) });
  }
}, 1);
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (id !== 'aw:caddy' || p?.typeId !== 'minecraft:player') return;
  try {
    run(p, message.trim());
  } catch (e) {
    out('error', { msg: String(e) });
  }
});
system.run(() => out('boot'));
