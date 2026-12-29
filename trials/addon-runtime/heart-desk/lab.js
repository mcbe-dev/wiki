// Disposable one-player lab. Excluded from HeartDesk.mcpack.
import { ItemStack, system, world } from "@minecraft/server";
import { install } from "./desk.js";
import { key, tokenId, balance } from "./withdraw.js";

let mode = "normal";
let label = "entry";
let errorName;
const filled = new Set();
const rows = [];
const bagOf = p => p.getComponent("minecraft:inventory").container;
function log(p, event, detail = null) {
  const bag = bagOf(p);
  const items = Array.from({ length: bag.size }, (_, i) => bag.getItem(i));
  const count = id => items.filter(s => s?.typeId === id).reduce((n, s) => n + s.amount, 0);
  const health = p.getComponent("minecraft:health");
  const row = {
    tick: system.currentTick, label, event, detail,
    credits: balance(p), stored: p.getDynamicProperty(key) ?? null,
    tokens: count(tokenId), paper: count("minecraft:paper"), output: count("minecraft:name_tag"),
    free: bag.emptySlotsCount, hp: health.currentValue, max: health.effectiveMax,
  };
  rows.push(row);
  console.warn("AW-DESK " + JSON.stringify(row));
}

const open = install({
  put(bag, slot, token) {
    try {
      bag.setItem(mode === "badslot" ? bag.size : slot, token);
      if (mode === "afterwrite") throw Error("Lab error after delivery");
    } catch (error) {
      errorName = error.name;
      throw error;
    }
  },
  observe(player, event, detail, ticket) {
    log(player, event, detail);
    if (errorName) {
      log(player, "caught", errorName);
      errorName = undefined;
    }
    if (ticket && mode === "repeat") log(player, "secondCall", ticket());
    if (event === "result") mode = "normal";
  },
});

world.afterEvents.playerSpawn.subscribe(({ player }) => log(player, "spawn"));

system.afterEvents.scriptEventReceive.subscribe(({ id, message, sourceEntity }) => {
  if (id !== "aw:desk" || sourceEntity?.typeId !== "minecraft:player") return;
  const p = /** @type {import("@minecraft/server").Player} */ (sourceEntity);
  const [op, name, fault] = message.trim().split(/\s+/);
  const bag = bagOf(p);
  if (op === "begin") {
    if (!/^[a-z][a-z0-9-]{0,22}$/.test(name)) return;
    label = name;
    mode = fault ?? "normal";
    log(p, "begin", mode);
  } else if (op === "open") {
    void open(p);
  } else if (op === "dump") {
    for (const row of rows.splice(0)) p.sendMessage("AW-DESK " + JSON.stringify(row));
  } else if (op === "read") {
    log(p, "read");
  } else if (op === "fill") {
    for (let i = 0; i < bag.size; i++) {
      if (bag.getItem(i)) continue;
      const item = new ItemStack("minecraft:dirt", 1);
      item.nameTag = "AW Lab Filler";
      bag.setItem(i, item);
      filled.add(i);
    }
    log(p, "fill");
  } else if (op === "free") {
    for (const slot of filled) {
      const item = bag.getItem(slot);
      if (item?.typeId === "minecraft:dirt" && item.nameTag === "AW Lab Filler" && item.amount === 1) {
        bag.setItem(slot);
      }
    }
    filled.clear();
    log(p, "free");
  } else if (op === "change") {
    p.setDynamicProperty(key, 1);
    log(p, "change");
  } else if (op === "restore") {
    p.setDynamicProperty(key, undefined);
    log(p, "restore");
  } else if (op === "health") {
    const health = p.getComponent("minecraft:health");
    if (!health || health.currentValue !== 20 || health.effectiveMax !== 20 || p.getEffect("health_boost")) return;
    log(p, "health");
    try {
      log(p, "current18", health.setCurrentValue(18));
      log(p, "current28", health.setCurrentValue(28));
    } catch (error) {
      log(p, "rejected", error.name);
    } finally {
      health.setCurrentValue(20);
    }
    p.addEffect("health_boost", 80, { amplifier: 0, showParticles: false });
    for (const delay of [5, 100]) system.runTimeout(() => {
      if (p.isValid) log(p, "effect", delay);
    }, delay);
  }
});
