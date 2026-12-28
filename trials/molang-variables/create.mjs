import { probes } from './probes.mjs';
import fs from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
const root = process.argv[2];
if (!root || (fs.existsSync(root) && fs.readdirSync(root).length))
  throw Error("Supply an empty output directory");
function write(file, data) {
  const target = path.join(root, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(
    target,
    typeof data === "string" ? data : JSON.stringify(data, null, 2),
  );
}
const version = [1, 0, 0];
for (const type of ["resource", "behavior"]) {
  const uuid = randomUUID(),
    bp = type === "behavior";
  const modules = [
    { type: bp ? "data" : "resources", uuid: randomUUID(), version },
  ];
  if (bp)
    modules.push({
      type: "script",
      language: "javascript",
      entry: "scripts/run.js",
      uuid: randomUUID(),
      version,
    });
  write(type + "_packs/mol/manifest.json", {
    format_version: 2,
    header: {
      name: "Molang " + type,
      description: "Local measurements",
      uuid,
      version,
      min_engine_version: [1, 26, 0],
    },
    modules,
    ...(bp
      ? {
          dependencies: [
            { module_name: "@minecraft/server", version: "2.0.0" },
          ],
        }
      : {}),
  });
  write("world_" + type + "_packs.json", [{ pack_id: uuid, version }]);
}
const bp = "behavior_packs/mol/",
  rp = "resource_packs/mol/";
write(rp + "models/entity/mol.geo.json", {
  format_version: "1.12.0",
  "minecraft:geometry": [
    {
      description: {
        identifier: "geometry.mol",
        texture_width: 16,
        texture_height: 16,
        visible_bounds_width: 12,
        visible_bounds_height: 12,
      },
      bones: [
        {
          name: "root",
          pivot: [0, 0, 0],
          cubes: [{ origin: [-2, 0, -2], size: [4, 4, 4], uv: [0, 0] }],
        },
      ],
    },
  ],
});
write(rp + "render_controllers/mol.json", {
  format_version: "1.8.0",
  render_controllers: {
    "controller.render.mol": {
      geometry: "Geometry.default",
      materials: [{ "*": "Material.default" }],
      textures: ["Texture.default"],
    },
  },
});
// Each expression has its own variable names, including across contexts.
const ids = [];
for (const [key, setup, ...values] of probes) {
  for (const [i, value] of values.entries()) {
    const name = key + "_" + i,
      id = "lab:r6_" + name;
    ids.push(id);
    function expression(ctx) {
      return raw(ctx).map((s) =>
        s.replace(/\b([vt])\.([abcd])\b/g, "$1." + ctx + "_$2"),
      );
    }
    function raw(ctx) {
      const tag = "r6_" + ctx + "_" + name;
      // Each expression triggers just one diagnostic. Never infer a zero from a missing marker.
      const choices = [
        0, 1, 7, 10, 12, 13, 20, 27, 30, 42, 44, 55, 81, 99, 100, 120, 123, 2,
        3, 4, 5, 11, 21,
      ];
      const report =
        "v.out=" +
        choices.reduceRight(
          (s, n) =>
            "((" + value + ")==" + n + "?v." + tag + "_n" + n + ":" + s + ")",
          "v." + tag + "_other",
        ) +
        ";";
      if (key === "order" || key === "shared") return [setup, report];
      if (key === "split" || key === "semi")
        return [setup, key === "split" ? "20;" : ";", report];
      return [setup + report];
    }
    const initialize = expression("i"),
      pre_animation = expression("p").map(
        (s, j) => "!(v.once" + j + "??0)?{v.once" + j + "=1;" + s + "};",
      );
    if (["semi", "split"].includes(key))
      pre_animation.splice(0, 2, ...expression("p").slice(0, 2));
    const entry = expression("ac"),
      particle = expression("fx").join("");
    write(bp + "entities/" + name + ".json", {
      format_version: "1.21.0",
      "minecraft:entity": {
        description: {
          identifier: id,
          is_spawnable: true,
          is_summonable: true,
        },
        components: {
          "minecraft:physics": { has_gravity: false, has_collision: false },
          "minecraft:persistent": {},
        },
      },
    });
    write(rp + "entity/" + name + ".entity.json", {
      format_version: "1.21.0",
      "minecraft:client_entity": {
        description: {
          identifier: id,
          materials: { default: "entity_alphatest" },
          textures: { default: "textures/blocks/stone" },
          geometry: { default: "geometry.mol" },
          render_controllers: ["controller.render.mol"],
          animations: { probe: "controller.animation." + name + "" },
          scripts: { initialize, pre_animation, animate: ["probe"] },
        },
      },
    });
    write(rp + "animation_controllers/" + name + ".json", {
      format_version: "1.10.0",
      animation_controllers: {
        ["controller.animation." + name]: {
          initial_state: "default",
          states: { default: { on_entry: entry } },
        },
      },
    });
    if (!["split", "semi", "shared", "bone"].includes(key))
      write(rp + "particles/" + name + ".json", {
        format_version: "1.10.0",
        particle_effect: {
          description: {
            identifier: id,
            basic_render_parameters: {
              material: "particles_alpha",
              texture: "textures/particle/particles",
            },
          },
          components: {
            "minecraft:emitter_initialization": {
              creation_expression: particle,
            },
            "minecraft:emitter_rate_instant": { num_particles: 1 },
            "minecraft:emitter_lifetime_once": { active_time: 0.1 },
            "minecraft:particle_lifetime_expression": { max_lifetime: 0.1 },
            "minecraft:particle_appearance_billboard": {
              size: [0.01, 0.01],
              facing_camera_mode: "rotate_xyz",
              uv: {
                texture_width: 128,
                texture_height: 128,
                uv: [0, 0],
                uv_size: [8, 8],
              },
            },
          },
        },
      });
  }
}
write(
  bp + "scripts/run.js",
  `import {system,world} from '@minecraft/server';
system.afterEvents.scriptEventReceive.subscribe(event=>{
  if(event.id!=='lab:run')return;
  const p=world.getAllPlayers()[0];
  if(!p)return;
  system.runTimeout(()=>{
    const d=p.dimension;
    const a=p.getHeadLocation(),b=p.getViewDirection();
    const pos={x:a.x+b.x*3,y:a.y+b.y*3,z:a.z+b.z*3};
    for(const id of ${JSON.stringify(ids)}){
      const e=d.spawnEntity(id,pos);
      system.runTimeout(()=>e.isValid&&e.remove(),120);
      if(!/_(split|semi|shared|bone)_/.test(id)) d.spawnParticle(id,pos);
    }
    console.warn('MOL28 spawned');
    p.sendMessage('MOL28 spawned');
    system.runTimeout(()=>{for(let i=0;i<24;i++)console.warn('flush '+i+' '.repeat(480));},60);
  },60);
});`,
);
