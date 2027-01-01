import { system } from '@minecraft/server';
export const faces = ['north', 'east', 'south', 'west'];
system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => {
  blockComponentRegistry.registerCustomComponent('joint:ports', { onPlace() {} });
});

// Only our own explicit copies are meaningful. Preserve missing as unknown.
export function readPolicy(permutation) {
  const tags = permutation.getTags();
  const modes = ['none', 'all', 'only_fences'].filter((s) => tags.includes('joint:in_' + s));
  if (modes.length !== 1) return undefined;
  return { mode: modes[0], directions: faces.filter((d) => tags.includes('joint:from_' + d)) };
}
export function readLinks(permutation) {
  const states = permutation.getAllStates();
  return faces.map((d) => states['minecraft:connection_' + d]);
}
