import '@minecraft/server';

declare module '@minecraft/server' {
  interface BlockPermutation {
    withState(name: 'signalbox:lamp', value: boolean): BlockPermutation;
  }
}
