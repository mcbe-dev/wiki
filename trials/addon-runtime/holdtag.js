import { ButtonState, InputButton, system, world } from "@minecraft/server";

/** @type {[InputButton, string][]} */
const bindings = [
  [InputButton.Jump, "aw_jump"],
  [InputButton.Sneak, "aw_sneak"],
];

world.afterEvents.playerSpawn.subscribe(({ player }) => {
  for (const [, tag] of bindings) player.removeTag(tag);
});

system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    for (const [button, tag] of bindings) {
      const down = player.inputInfo.getButtonState(button) === ButtonState.Pressed;
      if (down === player.hasTag(tag)) continue;
      if (down) player.addTag(tag);
      else player.removeTag(tag);
    }
  }
}, 1);
