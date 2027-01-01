// Optional instrumentation for a disposable copy of the control world.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root=process.argv[2];
const file=join(root,'behavior_packs','northmark','scripts','main.js');
const main=readFileSync(file,'utf8');
if(!main.includes("import './control.js'") || main.includes('checkWrites') ||
   main.split('bag.setItem(0,stack);').length!==2) throw new Error('Select an uninstrumented NorthmarkLab output.');
const count=`
let checkWrites=0, checkCalls=0;
system.afterEvents.scriptEventReceive.subscribe(e=>{
  if(e.id!=='nm:count'||!(e.sourceEntity instanceof Player))return;
  const p=e.sourceEntity;
  const start=system.currentTick, calls=checkCalls, writes=checkWrites;
  system.runTimeout(()=>{
    if(p.isValid) p.sendMessage('Ticks '+(system.currentTick-start)+' checks '+(checkCalls-calls)+' writes '+(checkWrites-writes));
  },100);
});`;
const changed=main.replace('  const here = current(player);','  checkCalls++;\n  const here = current(player);')
  .replace('  bag.setItem(0,stack);','  checkWrites++;\n  bag.setItem(0,stack);');
const trace=readFileSync(new URL('readback.js',import.meta.url),'utf8');
writeFileSync(file,changed+'\n'+count+'\n'+trace);
