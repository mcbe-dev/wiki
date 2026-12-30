// Print chat commands for a new disposable RP-only world. Never run in an existing build.
import { pathToFileURL } from 'node:url';
import { colors } from './ohmprint.mjs';

const settings = [
  '/gamemode creative', '/gamerule domobspawning false', '/gamerule sendcommandfeedback false',
  '/difficulty normal', '/time set noon', '/gamerule dodaylightcycle false', '/gamerule doweathercycle false',
  '/weather clear', '/fill -13 63 -12 14 63 16 smooth_stone', '/tp @s 0.5 64 11.5 180 0',
  '/hud @s hide all', '/gamerule randomtickspeed 0', '/fill -9 63 -3 8 63 7 white_concrete'
];
const blank = [1, 6].map(z => '/fill -8 63 ' + z + ' 7 63 ' + z + ' gray_concrete');
export const setup = [
  ...settings, ...blank, '/fill -8 64 0 7 64 0 redstone_wire', '/fill -8 64 3 7 64 5 redstone_wire',
  '/setblock -9 64 0 redstone_block', '/setblock -9 64 4 redstone_block',
  ...colors.toReversed().map((name, i) => '/setblock ' + (i - 8) + ' 63 -2 ' + name + '_wool'),
  '/camera @s set minecraft:free pos 0 72.5 2.15 facing 0 64 2.1'
];
export function commands(phase) {
  if (!['forward', 'reverse', 'off'].includes(phase)) throw Error('Expected forward, reverse or off');
  const reverse = phase === 'reverse', off = phase === 'off';
  const change = phase === 'forward' ? setup : [
    ...blank, ...[0, 4].flatMap(z => [
      '/setblock -9 64 ' + z + ' air', '/setblock 8 64 ' + z + ' ' + (reverse ? 'redstone_block' : 'air')
    ])
  ];
  const verify = [0, 4].flatMap(z => Array.from({ length: 16 }, (_, i) => {
    const n = off ? 0 : reverse ? i : 15 - i;
    const x = i - 8;
    return '/execute if block ' + x + ' 64 ' + z + ' redstone_wire ["redstone_signal"=' + n +
      '] run setblock ' + x + ' 63 ' + (z === 0 ? 1 : 6) + ' lime_concrete';
  }));
  return { change, verify };
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { change, verify } = commands(process.argv[2] ?? 'forward');
  console.log(change.join('\n') + '\n\n# Wait two seconds.\n\n' + verify.join('\n'));
}
