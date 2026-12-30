import { LinearSpline, CatmullRomSpline, system } from '@minecraft/server';
const log = (op, v = {}) =>
  console.warn('[azimuth] ' + JSON.stringify({ op, t: system.currentTick, ...v }));
const labels = ['south', 'west', 'north', 'east'];
const walls = [
  [-9, -5, 10, 9, 26, 10, 'red_concrete'],
  [-10, -5, -9, -10, 26, 9, 'lime_concrete'],
  [-9, -5, -10, 9, 26, -10, 'blue_concrete'],
  [10, -5, -9, 10, 26, 9, 'yellow_concrete'],
];
let owner,
  seq = 0,
  serial = 0;
function layout(p) {
  for (const cmd of [
    'gamerule sendcommandfeedback false',
    'gamerule domobspawning false',
    'gamerule dodaylightcycle false',
    'gamerule doweathercycle false',
    'weather clear',
    'time set noon',
    'gamemode creative @s',
    'tp @s 0.5 -60 0.5 0 0',
  ])
    p.runCommand(cmd);
  for (const [i, wall] of walls.entries()) {
    p.runCommand('fill ' + wall.join(' '));
    const [x1, , z1, x2, , z2] = wall;
    for (let h = 2; h <= 22; h += 5)
      p.runCommand(['fill', x1, h, z1, x2, h, z2, 'white_concrete'].join(' '));
    // One, two, three or four black stripes identify the face even without colour.
    for (let j = 0; j <= i; j++) {
      const x = x1 === x2 ? x1 : -8 + j,
        z = z1 === z2 ? z1 : -8 + j;
      p.runCommand(['fill', x, -5, z, x, 26, z, 'black_concrete'].join(' '));
    }
  }
  log('setup', { labels, walls });
}
function build(yaw, delta, mode, end, secs) {
  const path = mode === 'curve' ? new CatmullRomSpline() : new LinearSpline();
  path.controlPoints = [
    { x: 0, y: 0, z: 0 },
    { x: delta, y: 10, z: 0 },
    { x: 0, y: 20, z: 0 },
  ];
  const opt = {
    animation: {
      progressKeyFrames: [
        { alpha: 0, timeSeconds: 0 },
        { alpha: 1, timeSeconds: secs },
      ],
      rotationKeyFrames: [
        { rotation: { x: 0, y: yaw, z: 0 }, timeSeconds: 0 },
        { rotation: { x: 0, y: end, z: 0 }, timeSeconds: secs },
      ],
    },
    totalTimeSeconds: secs,
  };
  return { path, opt };
}

function read(p, args) {
  const [cmd = 'go', sy = '90', sd = '0', mode = 'fresh', se = '0', st = '6'] = args;
  if (cmd === 'pad') {
    for (let i = 0; i < 21; i++) log('pad', { x: '-'.repeat(225) });
    return;
  }
  if (p.dimension.id !== 'minecraft:overworld') return;
  if (cmd === 'setup' && !owner) {
    owner = p;
    layout(p);
    return;
  }
  if (p.id !== owner?.id) return;
  if (cmd === 'clear' || cmd === 'done') {
    serial++;
    p.camera.clear();
    p.onScreenDisplay.setActionBar('');
    log(cmd, { seq });
    if (cmd === 'done') owner = undefined;
    return;
  }
  if (cmd === 'bounds') {
    bounds(p);
    return;
  }
  if (cmd !== 'go') throw Error('command');
  const yaw = Number(sy),
    delay = Number(sd),
    first = Number(se),
    secs = Number(st);
  if (
    ![yaw, delay, first, secs].every(Number.isFinite) ||
    Math.abs(yaw) > 360 ||
    delay < 0 ||
    !Number.isInteger(delay) ||
    delay > 180 ||
    Math.abs(first) > 360 ||
    secs < 3 ||
    secs > 10
  )
    throw Error('range');
  if (
    !['fresh', 'shared', 'direct', 'gap', 'offset', 'single', 'rotate', 'turn', 'curve'].includes(
      mode,
    )
  )
    throw Error('mode');
  const n = ++seq,
    token = ++serial;
  const start = system.currentTick,
    req = build(first, 0, 'exact', first, 5);
  const play = (stage, path, opt, yaw) => {
    const zero = system.currentTick;
    p.camera.playAnimation(path, opt);
    log('go', {
      n,
      stage,
      mode,
      delay,
      yaw,
      secs: opt.totalTimeSeconds,
      dt: zero - start,
      path: path.controlPoints.map((v) => [v.x, v.y, v.z]),
      keys: opt.animation.rotationKeyFrames.map((k) => [k.rotation.y, k.timeSeconds]),
    });
    const repaint = () => {
      if (token !== serial || (stage === 'A' && second)) return;
      const dt = system.currentTick - zero;
      p.onScreenDisplay.setActionBar('Run ' + n + ' | ' + stage + ' ' + yaw + ' | ' + dt + ' t');
      if (dt <= opt.totalTimeSeconds * 20 + 12) system.runTimeout(repaint, 2);
      else log('end', { n, stage, dt });
    };
    repaint();
  };
  let second = false;
  const launch = () => {
    if (serial !== token) return;
    second = true;
    try {
      const r = build(yaw, 0, mode, mode === 'rotate' ? first : yaw, secs);
      if (mode === 'turn')
        r.opt.animation.rotationKeyFrames = [0, 1, 2, 3, 4].map((i) => ({
          rotation: { x: 0, y: 90 * i, z: 0 },
          timeSeconds: (secs * i) / 4,
        }));
      if (mode === 'offset')
        r.path.controlPoints = [
          { x: 2, y: 0, z: 0 },
          { x: 2, y: 10, z: 0 },
          { x: 2, y: 20, z: 0 },
        ];
      if (mode !== 'direct' && mode !== 'gap') p.camera.clear();
      if (mode !== 'direct') p.camera.setCamera('minecraft:free');
      play('B', mode === 'shared' ? req.path : r.path, r.opt, yaw);
    } catch (e) {
      log('error', { n, detail: String(e) });
    }
  };
  if (['single', 'rotate', 'turn'].includes(mode)) {
    launch();
    return;
  }
  p.camera.clear();
  p.camera.setCamera('minecraft:free');
  play('A', req.path, req.opt, first);
  const switchNow = () => {
    if (serial !== token) return;
    if (mode === 'gap') {
      p.camera.clear();
      log('gap', { n });
      system.runTimeout(launch, 5);
    } else launch();
  };
  if (delay === 0) switchNow();
  else system.runTimeout(switchNow, delay);
}
function bounds(p) {
  const tests = ['progress', 'rotation'].flatMap((key) =>
    [-1, 0, 0.049, 0.05, 0.051, 0.1, 1].map((dt) => ({ key, dt })),
  );
  const token = ++serial;
  const next = () => {
    if (serial !== token) return;
    const test = tests.shift();
    p.camera.clear();
    if (!test) {
      log('boundsEnd');
      return;
    }
    const { key, dt } = test;
    const { path, opt } = build(0, 0, 'exact', 90, 4);
    // A nonzero first key when dt=-1. Otherwise insert a middle key.
    if (key === 'rotation') {
      if (dt === -1) opt.animation.rotationKeyFrames[0].timeSeconds = 0.1;
      else
        opt.animation.rotationKeyFrames.splice(1, 0, {
          rotation: { x: 0, y: 45, z: 0 },
          timeSeconds: dt,
        });
    } else {
      if (dt === -1) opt.animation.progressKeyFrames[0].timeSeconds = 0.1;
      else opt.animation.progressKeyFrames.splice(1, 0, { alpha: 0.5, timeSeconds: dt });
    }
    p.camera.setCamera('minecraft:free');
    try {
      p.camera.playAnimation(path, opt);
      log('test', { key, dt, ok: true });
    } catch (e) {
      log('test', { key, dt, ok: false, detail: String(e).split('\n')[0].slice(0, 160) });
    }
    system.runTimeout(next, 12);
  };
  next();
}
system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity: p, message }) => {
  if (id !== 'aw:azimuth' || p?.typeId !== 'minecraft:player') return;
  system.run(() => {
    try {
      read(p, message.trim().split(/\s+/));
    } catch (e) {
      log('error', { detail: String(e) });
    }
  });
});
system.run(() => log('boot'));
