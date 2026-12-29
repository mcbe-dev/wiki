import { system, world } from '@minecraft/server';

system.runInterval(() => {
  const enabled = world.getPackSettings()['aw:beacon'] === true;
  const boards = world.getDimension('overworld').getEntities({ type: 'aw:toggle_board' });
  for (const board of boards) {
    if (board.getProperty('aw:relay') !== enabled) board.setProperty('aw:relay', enabled);
  }
}, 10);
