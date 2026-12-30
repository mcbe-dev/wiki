import { Player, system } from '@minecraft/server';

system.beforeEvents.startup.subscribe(({ itemComponentRegistry }) => {
  itemComponentRegistry.registerCustomComponent('aw:morsel_finish', {
    onConsume({ source, itemStack }) {
      if (!(source instanceof Player) || itemStack.typeId !== 'aw:morsel_apple') return;
      source.onScreenDisplay.setActionBar('§bDiamond Apple  §fFinished');
      const at = source.getHeadLocation(), v = source.getViewDirection();
      const len = Math.hypot(v.x, v.z);
      const right = len > 0.001 ? { x: v.z / len, z: -v.x / len } : { x: 1, z: 0 };
      for (let i = 0; i < 24; i++) {
        const t = i / 6, side = 0.45 * (Math.abs(t - 2) - 1);
        const height = (1 - Math.abs(side / 0.45)) * (t < 2 ? 0.4 : -0.4) + 0.08;
        source.spawnParticle('aw:morsel_sparkle', {
          x: at.x + v.x * 1.9 + side * right.x + height * right.z * v.y,
          y: at.y + v.y * 1.9 + height * len,
          z: at.z + v.z * 1.9 + side * right.z - height * right.x * v.y
        });
      }
    }
  });
});
