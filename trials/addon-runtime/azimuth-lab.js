import { LinearSpline, CatmullRomSpline, system, world } from '@minecraft/server';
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
  saved,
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
function run(p, args) {
  const [cmd = 'go', sy = '0', sd = '0', mode = 'exact', se = sy, st = '5'] = args;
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
  if (cmd === 'resume' && !owner) {
    owner = p;
    log('resume');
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
  if (cmd !== 'go') throw Error('Command');
  const yaw = Number(sy),
    delta = Number(sd),
    end = Number(se),
    secs = Number(st);
  if (
    ![yaw, delta, end, secs].every(Number.isFinite) ||
    Math.abs(yaw) > 360 ||
    Math.abs(delta) > 5 ||
    Math.abs(end) > 360 ||
    secs < 1 ||
    secs > 10
  )
    throw Error('Range');
  if (
    !['exact', 'direct', 'split', 'hold', 'curve', 'seed', 'reuse', 'flat', 'change'].includes(mode)
  )
    throw Error('Mode');
  const n = ++seq,
    token = ++serial;
  const launch = () => {
    if (token !== serial) return;
    try {
      const request = build(yaw, delta, mode, end, secs);
      if (mode === 'flat')
        request.path.controlPoints = [
          { x: 0, y: 0, z: 0 },
          { x: 0, y: 10, z: delta },
          { x: 0, y: 20, z: 0 },
        ];
      if (mode === 'change')
        request.path.controlPoints = [
          { x: delta, y: 0, z: 0 },
          { x: delta, y: 10, z: 0 },
          { x: delta, y: 20, z: 0 },
        ];
      if (mode === 'reuse' && saved) request.path = saved;
      else saved = request.path;
      const path = request.path.controlPoints.map((v) => [v.x, v.y, v.z]);
      p.camera.playAnimation(request.path, request.opt);
      log('go', { n, mode, yaw, delta, end, secs, path });
      const start = system.currentTick;
      system.runTimeout(
        () => {
          if (serial === token) log('middle', { n, dt: system.currentTick - start });
        },
        Math.floor(secs * 10),
      );
      system.runTimeout(
        () => {
          if (serial === token) log('end', { n, dt: system.currentTick - start });
        },
        Math.ceil(secs * 20) + 4,
      );
    } catch (e) {
      log('error', { n, detail: String(e) });
    }
  };
  if (mode !== 'direct') p.camera.clear();
  if (mode === 'seed')
    p.camera.setCamera('minecraft:free', {
      location: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: yaw },
    });
  else if (mode !== 'direct') p.camera.setCamera('minecraft:free');
  if (mode === 'hold') {
    log('hold', { n, yaw });
    p.camera.setCamera('minecraft:free', {
      location: { x: 0, y: 10, z: 0 },
      rotation: { x: 0, y: yaw },
    });
    return;
  }
  if (mode === 'split') system.runTimeout(launch, 5);
  else launch();
}
system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity: p, message }) => {
  if (id !== 'aw:azimuth' || p?.typeId !== 'minecraft:player') return;
  system.run(() => {
    try {
      run(p, message.trim().split(/\s+/));
    } catch (e) {
      log('error', { detail: String(e) });
    }
  });
});
system.run(() => log('boot'));
