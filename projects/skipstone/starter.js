// World file only: tells the game where the sea of this world is.
import {system,world} from "@minecraft/server";
import {sea} from "./sea.js";
world.afterEvents.worldLoad.subscribe(()=>system.run(()=>system.sendScriptEvent("skipstone:world",JSON.stringify(sea))));
