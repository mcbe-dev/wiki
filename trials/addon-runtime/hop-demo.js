import { register } from './core.js';

register((p, mode, vector) => {
  p.applyImpulse(vector);
  p.onScreenDisplay.setActionBar(mode === 'jump' ? 'Skylark   |   Double jump' : 'Skylark   |   Air dash');
});
