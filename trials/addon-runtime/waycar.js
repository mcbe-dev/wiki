import { EquipmentSlot, system } from '@minecraft/server';
import { ModalFormData } from '@minecraft/server-ui';

const allowed = new Set(['stone','smooth_stone','grass_block','quartz_block',
  'cyan_concrete','orange_concrete','blue_concrete','white_concrete'].map(name=>'minecraft:'+name));
const active = new Set();
const messages = {
  board:'Sit in the shuttle with the remote.',
  changed:'The shuttle or its riders changed.',
  syntax:'Use three integers. Example: 10 64 0',
  range:'Stay in the Overworld within 48 blocks.',
  terrain:'The destination is unavailable.',
  floor:'Use a flat 3 x 3 landing pad.',
  ceiling:'Leave three blocks of air above the pad.',
  occupied:'Another entity is near the pad.',
  failed:'The shuttle could not move.',
  moved:'Shuttle moved.'
};
let observe = (...args) => {};
export function onTrip(fn) { observe = fn; }

export function parse(text) {
  if (typeof text !== 'string' || text.length>48) return;
  const parts = text.trim().split(/\s+/);
  if (parts.length!==3 || !parts.every(s=>/^-?\d{1,8}$/.test(s))) return;
  const [x,y,z] = parts.map(Number);
  return {x:x+0.5,y,z:z+0.5};
}

export function crew(p) {
  if (!p.isValid || p.getComponent('minecraft:equippable')?.getEquipment(EquipmentSlot.Mainhand)?.typeId!=='aw:waypad') return;
  const car = p.getComponent('minecraft:riding')?.entityRidingOn;
  if (!car?.isValid || car.typeId!=='aw:waycar') return;
  const riders = car.getComponent('minecraft:rideable')?.getRiders();
  if (!riders?.some(e=>e.id===p.id) || riders.some(e=>e.id!==p.id && e.typeId!=='aw:parcel')) return;
  return { car, ids:riders.map(e=>e.id).sort().join(',') };
}

export function landing(car, point) {
  const d = car.dimension, here = car.location;
  if (d.id!=='minecraft:overworld' || point.y < -63 || point.y > 317 ||
      Math.hypot(point.x-here.x,point.y-here.y,point.z-here.z)>48) return 'range';
  for (let x=Math.floor(point.x)-1; x<=Math.floor(point.x)+1; x++) {
    for (let z=Math.floor(point.z)-1; z<=Math.floor(point.z)+1; z++) {
      if (!d.isChunkLoaded({x,y:point.y,z})) return 'terrain';
      const floor = d.getBlock({x,y:point.y-1,z});
      if (!floor || !allowed.has(floor.typeId)) return 'floor';
      for (let y=point.y; y<point.y+3; y++) {
        if (!d.getBlock({x,y,z})?.isAir) return 'ceiling';
      }
    }
  }
  if (d.getEntities({location:point,maxDistance:3}).length) return 'occupied';
}

export function travel(p, ticket, text) {
  const now = crew(p);
  if (!now || now.car.id!==ticket.car.id || now.ids!==ticket.ids) return 'changed';
  const point = parse(text);
  if (!point) return 'syntax';
  const reason = landing(now.car,point);
  if (reason) return reason;
  return now.car.tryTeleport(point,{checkForBlocks:true,keepVelocity:false}) ? 'moved' : 'failed';
}

async function open(p) {
  if (!p.isValid || active.has(p.id)) return;
  const id = p.id;
  active.add(id);
  const tell = reason => {
    observe('result',reason);
    if (p.isValid) p.onScreenDisplay.setActionBar(messages[reason]);
  };
  try {
    const ticket = crew(p);
    if (!ticket) { tell('board'); return; }
    observe('open');
    const response = await new ModalFormData().title('Waycar')
      .textField('Destination block X Y Z','Example: 10 64 0')
      .label('Overworld, up to 48 blocks. Leave 3 blocks of air above a flat 3 x 3 pad.')
      .submitButton('Move shuttle').show(p);
    if (response.canceled) { observe('cancel',response.cancelationReason); return; }
    const text = response.formValues?.[0];
    observe('submit',text);
    tell(travel(p,ticket,text));
  } catch {
    tell('terrain');
  } finally {
    active.delete(id);
  }
}

system.beforeEvents.startup.subscribe(({itemComponentRegistry})=>{
  itemComponentRegistry.registerCustomComponent('aw:open_pad',{
    onUse({source}) { system.run(()=>open(source)); }
  });
});
