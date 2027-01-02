import { system, world } from "@minecraft/server";
import { ActionFormData, uiManager } from "@minecraft/server-ui";

const log = (text) => {
  const line = `UTC|${system.currentTick}|${text}`;
  console.warn(line);
  world.sendMessage(line);
};

async function form(player, name) {
  const form = new ActionFormData().title(`UTC:${name}`).body("");
  for (let i = 0; i < 12; i++) form.button(`button ${i}`);
  const result = await form.show(player);
  log(`form ${name} canceled=${result.canceled} reason=${result.cancelationReason} selection=${result.selection}`);
}

const title = (player, text, subtitle, stayDuration = 400) =>
  player.onScreenDisplay.setTitle(text, { subtitle, stayDuration, fadeInDuration: 0, fadeOutDuration: 0 });

const commands = {
  help: () => log("utc:form <name>, utc:title <text>, utc:horse [entity type], utc:horsetitle, utc:player, utc:molang, utc:where, utc:close, utc:clear"),
  form: (player, message) => form(player, message),
  title: (player, message) => title(player, message),
  horse: (player, message) => {
    const { x, y, z } = player.location;
    const entity = player.dimension.spawnEntity(message || "minecraft:horse", { x: x + 3, y, z: z + 3 });
    entity.nameTag = "utc_target";
    log(`horse id=${entity.id}`);
  },
  horsetitle: (player, message) => {
    const [entity] = player.dimension.getEntities({ name: "utc_target" });
    title(player, "B2", message || entity.id);
    log(`title B2 subtitle=${message || entity.id}`);
  },
  player: (player) => title(player, "B12", "", 12000),
  molang: (player) => {
    const { x, y, z } = player.location;
    player.dimension.spawnEntity("utc:molang", { x, y, z: z + 9 });
  },
  where: (player) => log(`x=${player.location.x.toFixed(2)} z=${player.location.z.toFixed(2)} swim=${player.isSwimming} glide=${player.isGliding}`),
  close: (player) => uiManager.closeAllForms(player),
  clear: (player) => title(player, " ", "", 1),
};

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity }) => {
  const [namespace, name] = id.split(":");
  if (namespace === "utc") commands[name]?.(sourceEntity ?? world.getAllPlayers()[0], message);
});
