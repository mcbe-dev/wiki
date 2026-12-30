# Facets

A script-free BP/RP test pair, a geometry converter and a PNG measurement script for the [entity mesh guide](../../../i18n/en/docusaurus-plugin-content-docs/current/rendering/models-and-geometry.mdx#keep-hard-edges-on-a-mesh). All shapes and textures are generated here. No installed game assets are copied.

## Try the example

From the repository root with Node.js 22+ and the project dependencies installed, choose a new output directory.

```sh
node trials/addon-runtime/facets/build.mjs facets-out
node trials/addon-runtime/facets/harden.mjs facets-out/resource_packs/facets/models/entity/smooth.geo.json fixed.geo.json body
node trials/addon-runtime/facets/measure.mjs
node --test scripts/facets.test.mjs
```

Apply the pair in `facets-out/facets.mcaddon` to a new Creative world with commands on. The measured worlds used the unpacked pair. No experiments or scripts are required by the example. These test entities are persistent. Use a disposable world for the comparison.

```mcfunction
/summon facet:plus_cube ~4 ~1 ~7 17 0
/summon facet:plus_smooth ~ ~1 ~7 45 0
/summon facet:plus_flat ~-4 ~1 ~7 73 0
```

Look toward +Z. The materials in `RP/materials/entity.material` inherit `entity_alphatest`. The client entity chooses `facet_plus` for the `plus_` variants and `facet_minus` for the `minus_` variants. These add or remove the `FANCY` define locally. They leave the global graphics setting alone.

| Names after `facet:` | Difference |
| --- | --- |
| `mode` | The query result is green for neither mode, orange for deferred, purple for fancy and white for both. |
| `cube`, `smooth`, `flat` | Stock material. Repeat with `plus_` or `minus_` prefixes. |
| `plus_split`, `plus_up` | Duplicate position entries while retaining shared normals, or make every normal point up. |
| `plus_reverse`, `plus_inward` | Reverse the winding only, or invert the normals only. |
| `plus_tri3`, `plus_triangles` | Twelve triangles using three corners (intentionally broken control) or four entries with the last repeated. |
| `paint`, `plus_paint` | Use separate bands on the texture for the top, sides and bottom. |
| `plus_tilt_cube`, `plus_tilt_back` | Rotate a cube by Z +30° or rotate positions −30° in XY and recompute normals. |
| `plus_tilt_mesh`, `plus_tilt_stale` | Apply +30° in XY, then compare recomputed and unchanged normals. |

## Convert a model

Use `node trials/addon-runtime/facets/harden.mjs input.geo.json new.geo.json [bone-name]`. The optional exact name selects all matching mesh bones across the document. Without it, all mesh bones are processed. Use strict JSON with `format_version` 1.12.0 and explicit indexed `polys`. Give each corner a valid position, normal and UV index. The converter does not read list-mode strings, infer an outside direction, split warped quads, or preserve smoothing within a selected bone.

Each normal is the normalized cross product of the first two edges from corner A, `(B-A) × (C-A)`. Order the vertices consistently. Each face references a separate normal. The converter keeps each position and UV and repeats the entire final triplet of a three-corner triangle. It keeps the original identifier and refuses to overwrite files. Compare the output first, then replace the original file in a copy of the pack. Do not load both copies of an identifier.

## Recheck the measurements

[Results](../results/facets.json) lists the scene commands, camera, rectangles and filenames for Windows retail 1.26.71.1. The setup commands replace blocks, change world rules and hide the HUD. Run them only in a fresh test world. Replace `<variant>` with a name above. Move the preceding entity away before summoning the next. A `night_` row means `/time set midnight` with that prefix removed from the entity name. Use `/camera @s clear` and `/hud @s reset` to return to normal.

`measure.mjs` reads the committed PNGs, with no game connection. Reproduction at the recorded pixel coordinates assumes the same 1920×1034 client, camera projection and native-size crop. If a face outline moves, select interior regions again before comparing. [Native observations and limits](../../../native-notes/addon-runtime/facets.md)
