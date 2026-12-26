import { system, world } from "@minecraft/server";
import { component, start } from "./engine.js";
import "./bucket.js";

system.beforeEvents.startup.subscribe(({ blockComponentRegistry }) => blockComponentRegistry.registerCustomComponent("fluid:flow", component));
world.afterEvents.worldLoad.subscribe(start);
