import { system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

const PACK_VERSION = "v1.0.1";
const nextDivider = new Set();
world.afterEvents.itemUse.subscribe(({ itemStack, source }) => {
  if (itemStack.typeId !== "bwiki:slot_poll_test") return;
  system.run(async () => {
    const divider = nextDivider.has(source.id);
    const mode = divider ? "divider" : "plain";
    try {
      const form = new ActionFormData().title("BWSP").body("Slot Poll " + PACK_VERSION + " " + mode);
      form.button("First");
      if (divider) form.divider();
      const result = await form.button("Second").show(source);
      if (result.canceled) return;
      source.sendMessage("BWSP " + mode + " selection=" + result.selection);
      if (divider) nextDivider.delete(source.id);
      else nextDivider.add(source.id);
    } catch (error) {
      console.warn(String(error));
    }
  });
});
