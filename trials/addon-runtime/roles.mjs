export const roles = ['mage', 'ranger', 'guard'];

export function setRole(player, role) {
  if (!roles.includes(role) || !player.isValid) return false;
  const tag = 'job.' + role;
  if (!player.hasTag(tag) && !player.addTag(tag)) return false;
  for (const other of roles) {
    const old = 'job.' + other;
    if (old !== tag && player.hasTag(old)) player.removeTag(old);
  }
  return player.hasTag(tag) && roles.every(x => x === role || !player.hasTag('job.' + x));
}
