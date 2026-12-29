import { system } from '@minecraft/server';

export function push(input, yaw) {
  const { x: left, y: forward } = input;
  const length = Math.hypot(left, forward);
  if (!Number.isFinite(yaw) || !Number.isFinite(length) || length < 0.05) return;
  const a = yaw * Math.PI / 180;
  const scale = 0.5 / Math.max(1, length);
  return {
    x: scale * (left * Math.cos(a) - forward * Math.sin(a)),
    z: scale * (left * Math.sin(a) + forward * Math.cos(a)),
  };
}

export function register(use) {
  system.beforeEvents.startup.subscribe(({ itemComponentRegistry }) => {
    itemComponentRegistry.registerCustomComponent('aw:pace_step', {
      onUse({ source: p }) {
        const input = p.inputInfo.getMovementVector();
        const force = push(input, p.getRotation().y);
        use(p, input, force);
      },
    });
  });
}
