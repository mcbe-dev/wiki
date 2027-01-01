import { system, world } from '@minecraft/server';

// Only install this measurement BP in a fresh, disposable world.
const key = i => 'tally:k' + String(i).padStart(4,'0');
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(undefined), n));
const value = (i,size) => String(i).padStart(size,'x');
let busy = false;
async function run(mode) {
  const start = system.currentTick;
  const log = (...row) => {
    const message = 'Tally ' + JSON.stringify([mode,system.currentTick - start,...row]);
    console.warn(message);
    world.sendMessage(message);
  };
  const info = (label, ...more) => {
    const count = world.getDynamicPropertyIds().length;
    const bytes = world.getDynamicPropertyTotalByteCount();
    log(label,count,bytes,...more);
    for (const p of world.getAllPlayers()) p.onScreenDisplay.setActionBar('Tally  |  ' + count + ' keys  |  ' + bytes + ' bytes');
  };
  async function verify(count,size) {
    let good = 0;
    for (let i=0; i<count; i++) {
      if (world.getDynamicProperty(key(i)) === value(i,size)) good++;
      if ((i+1)%64===0) await wait(1);
    }
    info('verified',good,count,size);
  }
  if (mode === 'read') return verify(4096,16);
  if (mode === 'bigread') return verify(384,32000);
  if (world.getDynamicPropertyIds().length) return info('not empty');
  info('empty');
  if (mode === 'keys') {
    for (let i=0;i<4096;i++) {
      world.setDynamicProperty(key(i),value(i,16));
      if ([499,500,999,2047,4095].includes(i)) info('count');
      if ((i+1)%64===0) await wait(1);
    }
    await verify(4096,16);
    return;
  }
  if (!['idle','tiny','rewrite','half','same'].includes(mode)) return;
  const n = mode === 'half' ? 192 : 384;
  for (let i=0;i<n;i++) {
    world.setDynamicProperty(key(mode === 'rewrite' ? 0 : i), value(i,32000));
    if ((i+1)%8===0) await wait(1);
  }
  info('filled',n * 32000);
  if (mode!=='rewrite') await verify(n,32000);
  for (let step=1;step<=93;step++) {
    await wait(40);
    if (mode==='tiny' || mode==='half') world.setDynamicProperty('tally:pulse',step);
    if (mode==='same') world.setDynamicProperty(key(0),value(0,32000));
    if (step%5===0) info('pulse',step);
  }
  if (mode!=='rewrite') await verify(n,32000);
  info('done');
}
system.afterEvents.scriptEventReceive.subscribe(({ id, message }) => {
  if (id!=='aw:tally' || busy) return;
  busy = true;
  run(message).catch(e => console.warn('Tally error ' + String(e))).finally(() => { busy = false; });
});
