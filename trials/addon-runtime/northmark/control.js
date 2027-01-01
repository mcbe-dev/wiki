// Optional control in a separate local copy. No control code ships in the ordinary pack.
import { Player, system } from '@minecraft/server';

system.afterEvents.scriptEventReceive.subscribe(({id, message, sourceEntity: p}) => {
  if (id !== 'nm:lab' || !(p instanceof Player)) return;
  const container = p.getComponent('minecraft:inventory')?.container;
  if (!container) return;
  if (message === 'read') {
    const stack = container.getItem(0);
    if (!stack) return;
    const value = stack.getDynamicProperty('nm:pin');
    const text = stack.typeId+' '+(typeof value === 'string' ? value : 'no pin');
    console.warn('[northmark] '+text);
    p.sendMessage(text);
    return;
  }
  const rgb = {
    mimic:[14,47,197], far:[0,24,198], limit:[64,64,197],
    wrong:[14,47,196], outside:[65,47,197], white:[255,255,255],
  }[message];
  if (!Array.isArray(rgb)) return;
  const before = container.getItem(0);
  if (!before || !['minecraft:leather_helmet','nm:sample'].includes(before.typeId)) {
    p.sendMessage('Put a lab sample or a plain leather helmet in the first slot of this lab world.');
    return;
  }
  const dye = before.getComponent('minecraft:dyeable');
  if (!dye) {
    p.sendMessage(before.typeId+' returned no dyeable component');
    return;
  }
  const [red,green,blue] = rgb.map(b=>b/255);
  dye.color = {red,green,blue};
  container.setItem(0,before);
  const check = container.getItem(0)?.getComponent('minecraft:dyeable')?.color;
  if (!check) return;
  p.sendMessage(before.typeId+' RGB '+[check.red,check.green,check.blue].map(x=>Math.round(x*255)).join(' '));
});
