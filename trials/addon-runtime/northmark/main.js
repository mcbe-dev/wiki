import {
  CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus,
  Player, system, world,
} from '@minecraft/server';
import { matches, position, project, tint } from './point.js';

const tool = 'nm:northmark';
const mark = 'nm:pin';
const current = p => position(p.location,p.dimension.id);

function getPin(stack) {
  const raw = stack.getDynamicProperty(mark);
  if (typeof raw !== 'string') return;
  try { return JSON.parse(raw); } catch { return; }
}

// Each instrument owns its target. Never use the transient color as storage.
function update(player, input = undefined) {
  const bag = player.getComponent('minecraft:inventory')?.container;
  const stack = bag?.getItem(0);
  if (!stack || stack.typeId !== tool || (input && player.selectedSlotIndex !== 0)) {
    if (input) player.sendMessage({translate:'nm.first'});
    return;
  }
  const dye = stack.getComponent('minecraft:dyeable');
  if (!dye) return;
  const here = current(player);
  let pin = getPin(stack);
  if (input) {
    pin = input.clear ? undefined : { x:input.x, z:input.z, dimension:here.dimension };
    stack.setDynamicProperty(mark,pin ? JSON.stringify(pin) : undefined);
  }
  const next = project(pin,here);
  if (!input && matches(dye.color,next)) return;
  dye.color = tint(next);
  bag.setItem(0,stack);
  if (input) {
    player.sendMessage(pin ? {translate:'nm.set',with:[String(pin.x),String(pin.z)]} : {translate:'nm.clear'});
  }
}

system.beforeEvents.startup.subscribe(({itemComponentRegistry,customCommandRegistry})=>{
  itemComponentRegistry.registerCustomComponent(tool,{onUse:({source})=>{
    update(source,{...current(source),clear:source.isSneaking});
  }});
  customCommandRegistry.registerCommand({
    name:'nm:point',description:'Mark X Z with the Northmark in hotbar slot 1',
    permissionLevel:CommandPermissionLevel.Any,cheatsRequired:false,
    mandatoryParameters:[
      {name:'x',type:CustomCommandParamType.Integer},
      {name:'z',type:CustomCommandParamType.Integer},
    ],
  },(origin,x,z)=>{
    const player = origin.sourceEntity;
    if (!(player instanceof Player) || !Number.isSafeInteger(x) || !Number.isSafeInteger(z))
      return {status:CustomCommandStatus.Failure};
    const dimension=player.dimension.id;
    system.run(()=>{
      if(player.isValid && player.dimension.id===dimension) update(player,{x,z});
    });
    return {status:CustomCommandStatus.Success};
  });
});

system.runInterval(()=>{
  for(const p of world.getAllPlayers()) update(p);
},5);
