import { system } from '@minecraft/server';
import './jamb-bench.js';
import { doorPair } from './jamb-pair.js';

let running = false;
const log = (op, v) =>
  console.warn('[jamb] ' + JSON.stringify({ op, t: system.currentTick, ...v }));
const waits = [0, 1, 2, 3, 4, 5, 6, 10, 20];
system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity: p }) => {
  if (
    id !== 'aw:power' ||
    p?.typeId !== 'minecraft:player' ||
    p.dimension.id !== 'minecraft:overworld' ||
    running
  )
    return;
  const stage = message.trim();
  if (!['normal', 'reverse', 'long'].includes(stage)) return;
  const block = (x) => p.dimension.getBlock({ x, y: -60, z: 0 });
  const door = block(0),
    source = block(1);
  if (door.typeId !== 'minecraft:wooden_door' || !doorPair(door) || !source.isAir) return;
  const open = (v) => door.setPermutation(door.permutation.withState('open_bit', v));
  const read = () => {
    const q = doorPair(door);
    if (!q) throw Error('Door pair missing');
    return [q.open, q.above];
  };
  const power = (on) => source.setType(on ? 'minecraft:redstone_block' : 'minecraft:air');
  const trials =
    stage === 'long'
      ? [
          [false, 0],
          [true, 0],
          [true, 1],
          [true, 10],
        ]
      : waits.flatMap((delay) => [
          [false, delay],
          [true, delay],
        ]);
  if (stage === 'reverse') trials.reverse();
  const stop = (error) => {
    running = false;
    log('error', { error: String(error) });
  };
  function queue(fn, ticks) {
    const invoke = () => {
      if (!running) return;
      try {
        fn();
      } catch (e) {
        stop(e);
      }
    };
    if (ticks === 0) invoke();
    else system.runTimeout(invoke, ticks);
  }
  let index = 0;
  const next = () => {
    if (!trials.length) {
      running = false;
      log('series', { stage, index });
      return;
    }
    const [wasOpen, delay] = trials.shift();
    index++;
    if (!source.isAir) throw Error('Source not empty');
    open(wasOpen);
    queue(() => {
      const initial = read(),
        t = system.currentTick;
      open(false);
      const closed = read();
      queue(() => {
        const before = read(),
          at = system.currentTick;
        power(true);
        const take = () => [system.currentTick - at, ...read(), source.typeId.slice(10)];
        let series = [take()];
        const total = stage === 'long' ? 120 : 24;
        const times = [
          1,
          2,
          3,
          4,
          5,
          6,
          7,
          8,
          10,
          12,
          16,
          20,
          24,
          ...(stage === 'long' ? [30, 40, 60, 80, 100, 120] : []),
        ];
        for (const dt of times) queue(() => series.push(take()), dt);
        queue(() => {
          const held = read();
          power(false);
          const t1 = system.currentTick;
          const off = [[0, ...read()]];
          for (const dt of [1, 2, 3, 4, 6, 10])
            queue(() => off.push([system.currentTick - t1, ...read()]), dt);
          queue(() => {
            log('supply', {
              stage,
              index,
              wasOpen,
              delay,
              actual: at - t,
              initial,
              closed,
              before,
              series,
              held,
              off,
            });
            queue(next, 3);
          }, 11);
        }, total + 1);
      }, delay);
    }, 8);
  };
  running = true;
  queue(next, 1);
});
