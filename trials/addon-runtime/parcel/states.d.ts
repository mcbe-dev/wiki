import '@minecraft/server';

// The SDK ships only vanilla block states.
declare module '@minecraft/server' {
  interface BlockPermutation {
    withState(name: 'parcel:on', value: boolean): BlockPermutation;
  }
}
