import { world } from '@minecraft/server';
world.beforeEvents.itemUseOn.subscribe(e => { console.warn(e.faceLocation.x); });
