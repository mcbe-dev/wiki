import { system, world, GameMode } from "@minecraft/server";

const ids = {
  fox: "metronome_fox", bell: "brass_carillon", winch: "ledger_lifter",
  pulse: "zenith_keeper", echo: "vigil_cantor", dodge: "vigil_cantor",
  control: "vigil_cantor", kart: "chronograph_kart"
};
const origin = { x: 0.5, y: 70, z: 5.5 };
const history = [];
let run;
function stop() {
  if (!run) return;
  const { player, mob, mode, start, hits, distance, yaw, peak, moved } = run;
  run = undefined;
  player.setGameMode(GameMode.Creative);
  if (mob.isValid) mob.remove();
  const detail = mode === "kart"
    ? `${distance.toFixed(2)} blocks / ${moved} moving ticks, yaw ${yaw.toFixed(1)} peak ${peak.toFixed(1)}`
    : `cast ${start ?? "-"} end ${system.currentTick} hits ${hits.join(",") || "-"}`;
  history.push(mode + " " + detail);
}
world.afterEvents.entityHurt.subscribe(({ hurtEntity, damage }) => {
  if (run && hurtEntity.id === run.player.id)
    run.hits.push(system.currentTick + "/" + damage);
});
system.afterEvents.scriptEventReceive.subscribe(({ id, message: mode, sourceEntity: player }) => {
  if (id !== "bwiki:mv" || player?.typeId !== "minecraft:player") return;
  if (mode === "report") return player.sendMessage(history.slice(-7).join("\n") || "ready");
  stop();
  if (!Object.prototype.hasOwnProperty.call(ids, mode)) return;
  const combat = ["pulse", "echo", "dodge", "control"].includes(mode);
  player.setGameMode(GameMode.Creative);
  player.getComponent("minecraft:health").resetToMaxValue();
  player.teleport(combat ? { x: 0.5, y: 70, z: mode === "pulse" ? 3 : 1.5 }
                         : { x: 5, y: 70, z: 0 }, { rotation: { x: 0, y: 180 } });
  const mob = player.dimension.spawnEntity("modelling:" + ids[mode], origin);
  mob.setRotation({ x: 0, y: 180 });
  run = { player, mode, mob, combat, birth: system.currentTick, hits: [],
    distance: 0, moved: 0, peak: 0, yaw: 0, last: origin, angle: 180 };
  if (combat && mode !== "control") player.setGameMode(GameMode.Survival);
  if (mode === "kart") mob.getComponent("minecraft:rideable").addRider(player);
});
system.runInterval(() => {
  if (!run) return;
  const { mob, player, mode, combat, birth, last, angle } = run;
  const now = system.currentTick;
  if (!mob.isValid || now - birth > 600) return stop();
  if (combat) {
    const cast = mob.getProperty("modelling:cast");
    if (cast && !run.start) run.start = now;
    if (mode === "dodge" && now - run.start === 21)
      player.teleport({ x: 4.5, y: 70, z: 1.5 });
    if ((!cast && run.start) || now - birth >= 65) stop();
  } else if (mode === "kart") {
    const { x, z } = mob.location;
    const step = Math.hypot(x - last.x, z - last.z);
    if (step > 0.001) run.moved++;
    run.distance += step;
    run.last = { x, z };
    run.angle = mob.getRotation().y;
    const delta = (run.angle - angle + 540) % 360 - 180;
    run.yaw += delta;
    run.peak = Math.max(run.peak, Math.abs(delta));
  } else {
    mob.teleport(origin, { rotation: { x: 0, y: 180 } });
  }
}, 1);
