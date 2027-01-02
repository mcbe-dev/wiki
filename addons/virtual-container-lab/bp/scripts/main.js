import { ItemStack, system, world } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";

// Every line goes to chat and to the content log as "VCL|<tick>|<text>".
const log = (text) => {
  const line = `VCL|${system.currentTick}|${text}`;
  console.warn(line);
  world.sendMessage(line);
};
const why = (error) => `${error?.constructor?.name}:${error?.reason ?? ""}:${error?.message ?? error}`;
const item = (type, name, amount = 1, lore) => {
  const stack = new ItemStack(type, amount);
  if (name !== undefined) stack.nameTag = name;
  if (lore) stack.setLore(lore);
  return stack;
};
const show = (stack) => (stack ? `${stack.typeId.replace("minecraft:", "")}*${stack.amount}"${stack.nameTag ?? ""}"` : "-");
const create = (title, size = 54) => world.virtualContainerManager.create({ size, title });
const wait = (ticks) => new Promise((done) => system.runTimeout(done, ticks));

const live = new Set();
const track = (container) => (live.add(container), container);

world.afterEvents.virtualContainerItemChange.subscribe((event) => {
  const cursor = event.player.getComponent("minecraft:cursor_inventory")?.item;
  log(`change slot=${event.slot} ${show(event.beforeItemStack)} -> ${show(event.itemStack)} now=${show(event.container.getItem(event.slot))} cursor=${show(cursor)}`);
});
world.afterEvents.virtualContainerClose.subscribe((event) => {
  const items = event.items;
  log(`close reason=${event.reason} isArray=${Array.isArray(items)} length=${items?.length} filled=${Array.isArray(items) ? items.filter(Boolean).length : "?"} viewers=${event.container.getViewers().length}`);
});
world.afterEvents.playerInventoryItemChange.subscribe((event) => log(`inventory slot=${event.slot} ${show(event.beforeItemStack)} -> ${show(event.itemStack)}`));
world.afterEvents.entitySpawn.subscribe(({ entity }) => {
  if (entity.typeId === "minecraft:item") log(`item entity ${show(entity.getComponent("minecraft:item")?.itemStack)}`);
});

function tryOpen(container, player) {
  try {
    container.open(player);
    return "ok";
  } catch (error) {
    return error.reason ?? why(error);
  }
}
// Retries every tick and logs each different answer once, with how many ticks it lasted.
async function openRetry(container, player, limit = 60) {
  if (!player) throw new Error("no player");
  const answers = [];
  for (let i = 0; i <= limit; i++) {
    const answer = tryOpen(container, player);
    if (answers.at(-1)?.[0] === answer) answers.at(-1)[1]++;
    else answers.push([answer, 1]);
    if (answer === "ok") break;
    await wait(1);
  }
  log(`open "${container.title.slice(0, 20)}": ${answers.map(([a, n]) => `${a} x${n}`).join(", ")}; viewers=${container.getViewers().length}`);
}

async function hurt(player, options) {
  const c = track(create("Hurt", 9));
  await openRetry(c, player);
  await wait(20);
  const health = player.getComponent("minecraft:health");
  const before = health.currentValue;
  log(`applyDamage(1, ${JSON.stringify(options)}) ${player.applyDamage(1, options)} health ${before} -> ${health.currentValue}`);
  await wait(20);
  log(`after damage viewers=${c.getViewers().length}`);
}

const tests = {
  help: () => log(Object.keys(tests).join(" ")),

  // No player needed: limits of the item text and of the title.
  limits() {
    const probe = (label, run) => {
      try {
        log(`${label} ok ${run() ?? ""}`);
      } catch (error) {
        log(`${label} threw ${why(error)}`);
      }
    };
    for (const n of [255, 256, 1000, 32767]) probe(`name ${n}`, () => item("paper", "a".repeat(n)).nameTag.length);
    for (const n of [85, 86, 255, 256]) probe(`name ${n} hangul`, () => item("paper", "가".repeat(n)).nameTag.length);
    for (const n of [20, 21, 100, 101]) probe(`lore lines ${n}`, () => item("paper", "x", 1, Array(n).fill("l")).getLore().length);
    for (const n of [50, 51, 1000, 1001]) probe(`lore length ${n}`, () => item("paper", "x", 1, ["l".repeat(n)]).getLore()[0].length);
    for (const n of [20, 100]) probe(`lore ${n} lines of 1000`, () => item("paper", "x", 1, Array(n).fill("l".repeat(1000))).getLore().join("").length);
    probe("title 256", () => create("t".repeat(256)).title.length);
    probe("title 257", () => create("t".repeat(257)).title.length);
    probe("setItem then getItem", () => {
      const c = create("x", 1);
      c.setItem(0, item("paper", "n", 1, ["a", "b\nc"]));
      return JSON.stringify(c.getItem(0).getLore());
    });
  },

  // Plain container with a few items. Keep it open and use it by hand.
  plain(player) {
    const c = track(create("Plain", 27));
    for (let i = 0; i < 9; i++) c.setItem(i, item("apple", `p${i}`, 16));
    openRetry(c, player);
  },
  // Script writes must not raise the change event.
  async write(player) {
    const c = track(create("Write", 9));
    await openRetry(c, player);
    await wait(20);
    log("write start");
    for (let i = 0; i < 9; i++) c.setItem(i, item("stone", `w${i}`));
    c.setItem(0, undefined);
    c.swapItems(1, 2, c);
    await wait(20);
    log("write end");
  },
  // Writing an equal item again: does the server still send the slot?
  async same(player) {
    const c = track(create("Same", 9));
    c.setItem(0, item("stone", "same"));
    await openRetry(c, player);
    await wait(10);
    log("same start");
    for (let i = 0; i < 3; i++) {
      c.setItem(0, item("stone", "same"));
      await wait(5);
    }
    log("different start");
    for (let i = 0; i < 3; i++) {
      c.setItem(0, item("stone", `n${i}`));
      await wait(5);
    }
    log("same end");
  },
  // Dimension change and death, with the container open.
  async nether(player) {
    await openRetry(track(create("Nether", 9)), player);
    await wait(20);
    player.teleport({ x: 0, y: 70, z: 0 }, { dimension: world.getDimension("nether") });
  },
  async kill(player) {
    await openRetry(track(create("Kill", 9)), player);
    await wait(20);
    player.kill();
  },
  // A tooltip with 40 lore lines, one with a resource pack tooltip key.
  // tooltip shows the slot text on the canvas, tooltipplain the vanilla hover tooltip.
  tooltip(player, title = "VCL:tooltip") {
    const c = track(create(title));
    lab = c;
    c.setItem(6, item("bread", "BREAD"));
    c.setItem(7, item("bread"));
    c.setItem(8, item("paper", "40 lines", 1, Array.from({ length: 40 }, (_, i) => `line ${i + 1}`)));
    openRetry(c, player);
  },
  tooltipplain: (player) => tests.tooltip(player, "Tooltip"),
  // close() and open() of another container, first in the same tick.
  async swap(player) {
    const a = track(create("A", 9)), b = track(create("B", 9));
    await openRetry(a, player);
    await wait(20);
    log(`while A is open: A ${tryOpen(a, player)}, B ${tryOpen(b, player)}`);
    log(`close() returned ${a.close(player)} viewers=${a.getViewers().length}`);
    await openRetry(b, player);
    await wait(20);
    log(`b viewers=${b.getViewers().length}`);
  },
  // Run, then open chat or the pause menu by hand before the delay ends.
  async busy(player) {
    log("open in 100 ticks");
    await wait(100);
    openRetry(track(create("Busy", 9)), player);
  },
  // Opens a container while a server form is on screen. Close the form by hand.
  async busyform(player) {
    new ActionFormData().title("Blocking form").button("ok").show(player).then((form) => log(`blocking form canceled=${form.canceled} reason=${form.cancelationReason}`));
    await wait(20);
    openRetry(track(create("Busy", 9)), player);
  },
  // From now on, dropped items are removed inside the entitySpawn event.
  dropremove() {
    world.afterEvents.entitySpawn.subscribe(({ entity }) => {
      if (entity.typeId === "minecraft:item") entity.remove();
    });
    log("dropped items are removed in entitySpawn");
  },
  // Container closed by script, form shown right away, and the reverse.
  async form(player) {
    const c = track(create("Form", 9));
    await openRetry(c, player);
    await wait(20);
    c.close(player);
    const from = system.currentTick;
    for (let i = 0; i < 40; i++) {
      const at = system.currentTick;
      const form = await new ActionFormData().title("After container").button("open container").show(player);
      log(`form sent at +${at - from} canceled=${form.canceled} reason=${form.cancelationReason} selection=${form.selection}`);
      if (form.cancelationReason !== "UserBusy") break;
      await wait(1);
    }
    openRetry(c, player);
  },
  async teleport(player) {
    const c = track(create("Teleport", 9));
    const home = player.location;
    await openRetry(c, player);
    for (const d of [1, 8, 20, 200]) {
      await wait(20);
      player.teleport({ x: home.x + d, y: home.y, z: home.z });
      await wait(10);
      log(`teleport ${d}: viewers=${c.getViewers().length}`);
    }
    await wait(20);
    player.teleport(home);
  },
  hurt: (player) => hurt(player),
  hurtcause: (player) => hurt(player, { cause: "entityAttack" }),
  lock(player) {
    const c = track(create("Lock", 9));
    for (const [i, mode] of ["slot", "inventory", "none"].entries()) {
      const stack = item("paper", `lock ${mode}`);
      stack.lockMode = mode;
      c.setItem(i, stack);
    }
    openRetry(c, player);
  },

  // Lab canvas, see rp/ui/virtual_container_lab.json for the slot roles.
  async canvas(player) {
    const c = track(create("VCL:canvas"));
    lab = c;
    for (let i = 0; i < 6; i++) c.setItem(i, item("paper", mover(i * 12, 0)));
    c.setItem(6, item("paper", "FIRST"));
    c.setItem(7, item("apple", mover(0, 30)));
    c.setItem(8, item("diamond_sword", "N", 1, ["L1", "L2\nL3", "x".repeat(60)]));
    for (let i = 9; i < 17; i++) c.setItem(i, item("stone", `B${i}`, 8));
    openRetry(c, player);
  },
  set6a: () => (lab.setItem(6, item("paper", "SECOND")), log("slot 6 SECOND")),
  clear6: () => (lab.setItem(6, undefined), log("slot 6 empty")),
  hide6: () => (lab.setItem(6, item("paper", "vh")), log("slot 6 vh")),
  // A second container with every slot empty: does the first container's text show?
  async reopen(player) {
    const c = track(create("VCL:empty"));
    lab?.close(player);
    openRetry(c, player);
  },
  // Move one element every tick for 200 ticks.
  async move() {
    for (let t = 0; t < 200; t++) {
      lab.setItem(7, item("apple", mover(t, 30)));
      await wait(1);
    }
    log("move end");
  },
  // Rewrite all 54 slots every tick for 200 ticks and time the script side.
  async flood() {
    let worst = 0, sum = 0;
    for (let t = 0; t < 200; t++) {
      const from = Date.now();
      for (let i = 0; i < 54; i++) lab.setItem(i, item("paper", mover((i * 7 + t) % 300, 40 + (i % 9) * 12)));
      const took = Date.now() - from;
      worst = Math.max(worst, took);
      sum += took;
      await wait(1);
    }
    log(`flood mean=${(sum / 200).toFixed(2)}ms worst=${worst}ms`);
  },
  closeAll() {
    for (const c of live) c.close();
  },
};
let lab;
// "mv" + x and y, three digits each.
const mover = (x, y) => `mv${String(x).padStart(3, "0")}${String(y).padStart(3, "0")}`;

system.afterEvents.scriptEventReceive.subscribe(({ id, sourceEntity }) => {
  const name = id.slice(4);
  const player = sourceEntity ?? world.getPlayers()[0];
  const test = tests[name];
  if (!test) return log(`unknown test ${name}`);
  log(`== ${name}`);
  Promise.resolve(test(player)).catch((error) => log(`failed ${why(error)}`));
}, { namespaces: ["vcl"] });
system.run(() => log("ready"));
