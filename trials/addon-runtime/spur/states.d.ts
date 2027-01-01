// @minecraft/vanilla-data only includes built-in state names.
import '@minecraft/server';

declare module '@minecraft/server' {
  interface BlockPermutation {
    getState(name: 'spur:step'): number | undefined;
    withState(name: 'spur:step', value: number): BlockPermutation;
  }
}
