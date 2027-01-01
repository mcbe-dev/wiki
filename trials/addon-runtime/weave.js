import { system } from '@minecraft/server';
const { name } = /*CONFIG*/{};
const keys = ['wing', 'crown'];
const wait = n => new Promise(resolve => system.runTimeout(() => resolve(), n));
const log = row => console.warn('[weave] ' + JSON.stringify({ name, ...row }));
let busy = false;
system.afterEvents.scriptEventReceive.subscribe(async e => {
  if (e.id !== 'aw:wearset' || e.sourceEntity?.typeId !== 'minecraft:player' || busy) return;
  const p = e.sourceEntity, step = e.message;
  if (!['start', 'wing', 'crown', 'both', 'none'].includes(step)) return;
  busy = true;
  try {
    const props = () => keys.map(key => p.getProperty('aw:' + key) ?? null);
    const before = props();
    if (step !== 'start') {
      keys.forEach((k, i) => {
        if (before[i] !== null) p.triggerEvent('aw:' + k + (step === k || step === 'both' ? '_on' : '_off'));
      });
    }
    await wait(6);
    const after = props();
    log({ step, before, after });
    const state = after.map((v, i) => keys[i] + ' ' + (v === null ? 'missing' : v ? 'on' : 'off'));
    p.onScreenDisplay.setActionBar('BP    ' + state.join('    '));
  } catch (err) { log({ failure: String(err) }); }
  finally { busy = false; }
});
