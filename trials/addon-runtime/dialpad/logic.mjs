const palette = {
  grass_block: '2', water: '9', flowing_water: '9', sand: 'e', red_concrete: 'c', gold_block: '6',
  stone: '7', cobblestone: '7', grass: '2', dirt: 'n', lava: '4', flowing_lava: '4', snow: 'f', snow_layer: 'f'
};

export function charge(state, command) {
  const amount = command === 'load' ? Math.min(8 - state.clip, state.spare) : 0;
  const cost = command === 'scan' && state.clip > 0 ? 1 : 0;
  return { clip: state.clip + amount - cost, spare: state.spare - amount, amount, cost };
}

export function direction(yaw) {
  return ['S','SW','W','NW','N','NE','E','SE'][((Math.round(yaw / 45) % 8) + 8) % 8];
}

export function windowAt(center, player, read) {
  const rows = [];
  for (let dz = -4; dz <= 4; dz++) {
    let row = '';
    for (let dx = -4; dx <= 4; dx++) {
      const x = center.x + dx, z = center.z + dz;
      if (player.x === x && player.z === z) { row += 'b'; continue; }
      const id = read(x,z);
      row += !id ? '0' : id.startsWith('minecraft:') ? (palette[id.slice(10)] ?? '8') : '8';
    }
    rows.push(row);
  }
  return rows;
}
export function pan(center, index) {
  const [dx,dz] = [[4,0],[-4,0],[0,-4],[0,4]][index];
  return { x: center.x + dx, z: center.z + dz };
}
