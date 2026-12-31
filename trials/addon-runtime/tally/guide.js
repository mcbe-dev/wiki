import { Player, system, world } from '@minecraft/server';

// This pack can inspect only its own properties. Copy inspect() into the BP that owns your keys.
function inspect() {
  return [world.getDynamicPropertyIds().length, world.getDynamicPropertyTotalByteCount()];
}
const name = i => 'tally:demo' + String(i).padStart(3,'0');
system.afterEvents.scriptEventReceive.subscribe(({id, message, sourceEntity:p}) => {
  if (id!=='aw:tally' || !(p instanceof Player)) return;
  if (!['sample','read','clear'].includes(message)) return;
  const [oldCount, oldBytes] = inspect();
  if (message !== 'read') {
    for (let i=0;i<64;i++) world.setDynamicProperty(name(i),message==='clear' ? undefined : 'a'.repeat(64));
  }
  const [count, bytes] = inspect();
  p.sendMessage('Tally demo ' + JSON.stringify([message, oldCount, oldBytes, count, bytes]));
  p.onScreenDisplay.setActionBar('Tally  |  ' + count + ' keys  |  ' + bytes + ' bytes');
});
