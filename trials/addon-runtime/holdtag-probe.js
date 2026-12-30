// Lab only. Use one player. Keep the probe out of the starter pack.
import { ButtonState, InputButton, system, world } from "@minecraft/server";

let staging = false;
let first = true;
let window;
const rows = [];
const bit = value => Number(value);
const tags = p => [bit(p.hasTag("aw_jump")), bit(p.hasTag("aw_sneak"))].join("");
const inputs = p => [InputButton.Jump, InputButton.Sneak]
  .map(button => bit(p.inputInfo.getButtonState(button) === ButtonState.Pressed)).join("");
function log(kind, data) {
  const row = { tick: system.currentTick, kind, ...data };
  rows.push(row);
  console.warn("AW-HOLD " + JSON.stringify(row));
}
function snapshot(p) {
  return { inputs: inputs(p), tags: tags(p), slot: p.selectedSlotIndex };
}

// The entry module imports this file before holdtag.js.
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  log("spawn", { initialSpawn, tags: tags(player) });
  system.run(() => {
    if (player.isValid) log("settled", snapshot(player));
  });
});

world.afterEvents.playerButtonInput.subscribe(({ player, button, newButtonState }) => {
  log("button", { button, state: newButtonState, ...snapshot(player) });
  if (window) window.events++;
});

world.afterEvents.playerHotbarSelectedSlotChange.subscribe(e => {
  log("slot", { from: e.previousSlotSelected, to: e.newSlotSelected });
});

system.run(() => {
  system.runInterval(() => {
    for (const p of world.getAllPlayers()) {
      const state = snapshot(p);
      if (first) {
        first = false;
        log("first", state);
      }
      if (staging) {
        // Fault injection solely for a save/reload test. Never ship this branch.
        p.addTag("aw_jump");
        p.addTag("aw_sneak");
      } else if (window) {
        const key = state.inputs + "/" + state.tags + "/" + state.slot;
        const last = window.samples.at(-1);
        if (last && last[1] === key) last[2]++;
        else window.samples.push([system.currentTick, key, 1]);
      }
    }
  }, 1);
});

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity }) => {
  if (id !== "aw:hold" || sourceEntity?.typeId !== "minecraft:player") return;
  const p = /** @type {import("@minecraft/server").Player} */ (sourceEntity);
  if (message === "stop") {
    if (window) log("stop", { ...window, ...snapshot(p) });
    window = undefined;
  } else if (message === "read") {
    log("read", snapshot(p));
  } else if (message === "dump") {
    for (const row of rows.splice(0)) p.sendMessage("AW-HOLD " + JSON.stringify(row));
  } else if (message === "seed") {
    if (window) return;
    staging = true;
    system.runTimeout(() => {
      if (p.isValid) log("seed", snapshot(p));
    }, 3);
  } else if (/^[a-z][a-z0-9-]+$/.test(message)) {
    if (window || staging) return;
    window = { name: message, start: system.currentTick, events: 0, samples: [] };
    log("start", { name: message, mode: p.inputInfo.lastInputModeUsed, ...snapshot(p) });
  }
});
