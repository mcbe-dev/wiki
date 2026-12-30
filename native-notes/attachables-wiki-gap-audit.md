# Attachables Wiki Gap Audit (`attachables-and-items.mdx`)

Audit date: 2026-12-30. Read-only audit of existing wiki docs against official/community Bedrock creator conventions (Microsoft Learn, Bedrock Wiki / `bedrock.dev`, Blockbench workflow, `Mojang/bedrock-samples`). No existing wiki docs were modified.

## 1. Existing Coverage vs Gaps

Audited files (1:1 heading parity across 29 sections):
- KO: `docs/rendering/attachables-and-items.mdx` (392 lines, 50,835 bytes)
- EN: `i18n/en/docusaurus-plugin-content-docs/current/rendering/attachables-and-items.mdx` (407 lines, 47,405 bytes)

### Already well-documented (keep, do not duplicate)
- `render_controllers` / `materials` / `textures` / `scripts.animate` basics and `controller.render.item_default` undefined-`enchanted` warning observation.
- Binding requirement (`geometry` format `1.16.0+` vs `1.12.0` rendering at feet) and `q.item_slot_to_bone_name(c.item_slot)` vs direct bone names.
- Armor slot binding caveat: `c.item_slot` lacks leg/foot values; uppercase bone names in armor bindings log `binding expression returned a bone name that doesn't exist` on 1.26.71.1; unbound limb bones matching player names/pivots (`rightArm` `[-5, 22, 0]`, `leftLeg` `[1.9, 12, 0]`) follow limbs.
- Complete 10-context `item_display_transforms` default table for **block-shaped items** (`gui`, `firstperson_righthand`, `firstperson_lefthand`, `thirdperson_righthand`, `thirdperson_lefthand`, `ground`, `fixed`, `head`, `embedded`, `shelf`) with measured 1.26.65 values.
- Bow `pre_animation` formula for `variable.charge_amount` and `wield_first_person_pull` condition.
- `texture_meshes`, `local_pivot [7,0,7]`, swinging/attack workarounds, `c.owning_entity->variable.attack_time`, off-hand quirks, lighting (`ignore_lighting` ineffective on attachables), particles/locators, armor render controllers (`v2`/`.player`), held maps, and 7-slot expansion techniques.

### Minor KO/EN & internal consistency issues noticed
- KO line count (392) vs EN line count (407) differs by 15 lines even though all 29 headings match 1:1; worth confirming no blank-line/paragraph drift when editing.
- The `## Positioning` (`## 위치 맞추기`) section is only 6 bullets and tells readers to "bisect per axis in the game" without giving **any** starting coordinates, sign conventions, coordinate-space diagram, or vanilla pivot table.
- Binding bone casing conflicts internally across bullets: one bullet says `'rightItem'`, `'leftItem'`, `'rightArm'`, `'leftLeg'`, while the next measured caveat notes uppercase in armor-slot bindings fails on 1.26.71.1, and the `texture_meshes` bullet uses lowercase `'rightitem'`. Needs one canonical rule table.

### Missing critical data (exact gaps)
1. **No canonical `geometry` vs `animation` transform pipeline**: Never distinguishes bone `pivot` (rotation/scale origin + socket snap point), cube `origin`/`size`, geometry bone `rotation`, vs animation `position`/`rotation`/`scale` (which are applied *after* binding to the player bone).
2. **No `format_version` comparison table** across **attachable JSON** (`1.8.0`, `1.10.0`, `1.21.0+`) vs **geometry JSON** (`1.12.0`, `1.16.0+`) vs **animation JSON** (`1.8.0`, `1.10.0+`). The doc mentions `1.12.0`/`1.16.0` for geometry and `1.21.130` for an armor attachable, but never covers `1.21.0+` explicit `"item"` conditional mapping or `scripts.initialize` / `scripts.parent_setup` / `scripts.pre_animation`.
3. **No Blockbench / Bedrock Wiki Y-offset & 1P arm guide numbers**: Missing the `-24` Y-position engine offset on bound bones (`rightItem`/`leftItem`) and the Bedrock Wiki first-person right-arm guide transform (`rotation [95, -45, 115]`, `position [13.5, -10, 12]`).
4. **No player skeleton bone pivot reference table** (from vanilla `humanoid.geo.json` / `player_armor.json`) covering `head`, `body`, `waist`, `rightArm`, `leftArm`, `rightItem`, `leftItem`, `rightLeg`, `leftLeg` — only `rightArm` `[-5, 22, 0]` and `leftLeg` `[1.9, 12, 0]` appear inline.
5. **No `scripts.parent_setup` reference table**: Mentions `parent_setup` only as a cross-link to `content/items.mdx` for hiding the helmet layer. Missing standard variables (`variable.helmet_layer_visible = 0.0;`, `variable.chest_layer_visible = 0.0;`, etc.) and lifecycle timing (runs on parent entity when attachable binds, not per-frame).
6. **No `pre_animation` / context variable cheat sheet**: Only bow `variable.charge_amount` is shown; missing `c.is_first_person`, `c.item_slot`, `q.item_slot_to_bone_name(...)`, `c.owning_entity->...`, `q.main_hand_item_use_duration`, `q.main_hand_item_max_duration`, `q.frame_alpha`, `variable.use_baby_geo`, and why `v.attack_time` fails directly on attachables.
7. **No category-by-category starting coordinate presets** for **sword/tool, bow, crossbow, shield, trident/spear, and armor** (1P vs 3P, main-hand vs off-hand).
8. **No `visible_bounds` numeric defaults** or symptom checklist when an item disappears in 1P while visible in 3P.
9. **No minimal copy-paste JSON skeleton** for a complete working attachable + geometry + animation bundle (binding + `1P`/`3P` split).

## 2. Why AI Agents Commonly Get Attachable Positions/Rotations/Pivots Wrong

| Failure mode | Root cause in Bedrock / Blockbench | Evidence / status |
| --- | --- | --- |
| **Item floats at feet or world origin** | Geometry uses `format_version: "1.12.0"` (silently ignores `binding`) or lacks `binding: "q.item_slot_to_bone_name(c.item_slot)"` on the single root bone. | `{docs, measured}` (already in wiki) |
| **Confusing `geometry` pivot with `animation` position** | Agents move `pivot` to reposition a held item or put `rotation` in both geo and animation. `pivot` defines the rotation/scale origin and grip anchor; `position` in the animation shifts the bound model relative to the socket bone. Putting the grip offset into both doubles the shift. | `{docs}` (`wiki.bedrock.dev`, MS Learn) |
| **Forgetting the `-24` Y offset on bound bones** | When using model binding (`rightItem`/`leftItem`), Bedrock applies a hardcoded `-24` Y-unit engine offset relative to the player skeleton's origin in Blockbench unless a guide animation compensates. Agents authoring coordinates directly from Blockbench's uncompensated player viewport place items far above/below the hand. | `{docs}` (`wiki.bedrock.dev` Attachables Guide) |
| **Guessing 1P arm transforms instead of using a guide** | First-person view renders the arm via a completely separate camera-space transform, not the 3P rig. Bedrock Wiki's 1P right-arm guide applies `rotation: [95, -45, 115]` and `position: [13.5, -10, 12]` on the right arm bone to approximate vanilla 1P view. | `{docs}` (`wiki.bedrock.dev`) |
| **Mixing up `format_version` schemas** | Attachable `1.8.0` (legacy vanilla armor, implicit ID matching), `1.10.0` (standard custom items, `scripts.pre_animation`/`animate`), and `1.21.0+` (adds explicit `"item"` object with Molang owner conditions and armor trim support). Geometry `binding` requires `1.16.0+`. | `{docs}` (MS Learn, `bedrock.dev`) |
| **Casing / slot mismatch on `binding`** | `c.item_slot` has no leg/foot armor values, and uppercase bone names (`'rightArm'`, `'leftLeg'`) in armor-slot bindings fail on 1.26.71.1. Also `leftItem` vs `rightItem` asymmetry requires branching on `c.item_slot` in 1P/3P animations. | `{measured}` (wiki) + `{docs}` |
| **Using `item_display_transforms` mentally for attachables** | Block display transforms (`firstperson_righthand`, `thirdperson_righthand`, `gui`, etc.) do **not** apply to attachables; agents frequently reuse Java `display` transforms or block `item_display_transforms` numbers inside attachable animations, where axis conventions and units differ. | `{code}` (already in wiki) |
| **Assuming vanilla animation numbers exist for every weapon** | Some vanilla item wield animations (e.g., shield `animation.shield.wield_main_hand_first_person`, `animation.shield.wield_third_person`) are engine-hardcoded and absent from raw `bedrock-samples` JSON, causing agents to hallucinate exact vanilla arrays. | `{docs}` |

## 3. Format Version Matrix (Recommended Reference Table)

| File type | Version | Key behavior / additions |
| --- | --- | --- |
| Attachable JSON | `1.8.0` | Legacy vanilla armor style; implicit item matching via `identifier`; older animation patterns. |
| Attachable JSON | `1.10.0` | Standard custom item/weapon attachables; `scripts.pre_animation`, `scripts.animate`, `scripts.parent_setup`. |
| Attachable JSON | `1.21.0+` | Explicit `"item"` mapping object with Molang conditions (e.g. `q.is_owner_identifier_any('minecraft:player')`), modern armor trim support. |
| Geometry JSON | `1.12.0` | Ignores `binding` (renders at feet). **Do not use for attachables.** |
| Geometry JSON | `1.16.0+` | Required for bone `binding` and `texture_meshes`. |
| Animation JSON | `1.8.0` / `1.10.0` | Standard bone `position`, `rotation`, `scale` channels and Molang expressions; `1.10.0` aligns with modern attachable packs. |

*Note: Verify exact `1.21.x` schema fields (and empty `pre_animation: []` error in `1.21.130` already noted in the wiki) against current `bedrock-samples` / MS Learn before publishing.*

## 4. Reference Coordinates & Category Audit

### Player skeleton pivots verified from public `bedrock-samples` / existing wiki
- `rightItem`: `[-6, 15, 1]` (parent: `rightArm`, `neverRender: true`) — cited in `bedrock-samples` `resource_pack/models/entity/player_armor.json`.
- `rightArm`: `[-5, 22, 0]` — already cited as `{measured}` in wiki Binding section.
- `leftLeg`: `[1.9, 12, 0]` — already cited as `{measured}` in wiki Binding section.
- Remaining humanoid pivots (`head`, `body`, `waist`, `leftArm`, `leftItem`, `rightLeg`): **Not verified in this audit** — extract directly from local vanilla `humanoid.geo.json` / `player_armor.json` in `bedrock-samples` before adding to the wiki.

### Blockbench / Bedrock Wiki guide constants (documented community standard)
- Bound-bone Y offset compensation (3P/guide): `-24` on Y axis (`wiki.bedrock.dev` Attachables guide).
- 1P right-arm guide transform (preview reference only, applied to the *arm* bone, not the item): `rotation: [95, -45, 115]`, `position: [13.5, -10, 12]` (`wiki.bedrock.dev`).

### Category-by-category preset status (do NOT invent numbers!)

| Category | Needed entries (1P main / 1P off / 3P main / 3P off) | Current status |
| --- | --- | --- |
| **Sword / Tool (melee)** | Grip `pivot`, 1P idle `pos`/`rot`/`scale`, 3P idle `pos`/`rot`/`scale`, `visible_bounds` | **Needs measurement / Item Wizard template extraction** (none in wiki today). |
| **Bow** | `wield_first_person`, `wield_first_person_pull`, `wield_third_person`, `pre_animation` (`charge_amount`) | Formula already in wiki; **exact vanilla `wield` bone `pos`/`rot` arrays need extraction or in-game capture** (referenced in `guides/custom-items-3d.mdx`). |
| **Crossbow** | `wield_first_person`, `wield_third_person`, charge/loaded states | Identifier hardcoding noted in wiki; **exact `pos`/`rot` arrays need extraction/measurement**. |
| **Shield** | `wield_main_hand_first_person`, `wield_off_hand_first_person`, `wield_third_person`, blocking delta | Vanilla animations are hardcoded in engine; **baseline values must be measured in-game** on Windows Bedrock and labeled `{measured}`. |
| **Trident / Spear** | Idle vs charging/throwing 1P & 3P `pos`/`rot` | **Not in wiki; needs extraction/measurement**. |
| **Armor** | Helmet/chest/legs/boots binding + unbound limb bone names/pivots + `parent_setup` layer-hide vars | Partially in wiki (`rightArm`/`leftLeg` pivots); **needs full bone pivot table + `parent_setup` variable table + armor-trim `1.21.x` note**. |

## 5. Recommended New Sections for `docs/rendering/attachables-and-items.mdx`

Add these concise sections (KO + EN twin together) without duplicating existing text:

1. **Transform Pipeline & Coordinate Conventions** (right before `## Positioning`):
   - One diagram/table separating: (a) player skeleton socket bone, (b) attachable root `binding`, (c) bone `pivot` (rotation origin & handle grip), (d) geometry cube `origin`/`size` & static bone `rotation`, (e) animation `position`/`rotation`/`scale` split by `c.is_first_person`.
   - Explicit warning: Block `item_display_transforms` / Java `display` values do **not** apply to attachables.
2. **Format Version Matrix (`1.8.0` / `1.10.0` / `1.16.0` / `1.21.x`)**:
   - Table from Section 3 above covering attachable, geometry, and animation JSON, plus explicit `"item"` conditional binding example for `1.21.0+`.
3. **Player Skeleton Pivots & Blockbench Guide Offsets**:
   - Full `humanoid.geo.json` / `player_armor.json` pivot table (`head`, `body`, `waist`, `rightArm`, `leftArm`, `rightItem`, `leftItem`, `rightLeg`, `leftLeg`) with one canonical casing rule.
   - Bedrock Wiki `-24` Y offset and 1P right-arm guide (`rotation: [95, -45, 115]`, `position: [13.5, -10, 12]`) clearly marked as Blockbench preview guides.
4. **Starting Presets by Item Category (1P / 3P / Off-hand)**:
   - Table covering **sword/tool, bow, crossbow, shield, trident, armor** with Blockbench-ready starting `pivot`/`position`/`rotation`/`scale` and `visible_bounds` — populated *only* from verified `bedrock-samples` extractions or `{measured}` captures.
5. **`scripts.parent_setup` & `pre_animation` Variable Cheat Sheet**:
   - Standard `parent_setup` armor layer-hide variables (`helmet`, `chest`, `leg`, `boot` visibility), `initialize` vs `pre_animation` vs `animate` timing, and core Molang context expressions (`c.is_first_person`, `c.item_slot`, `q.item_slot_to_bone_name`, `c.owning_entity->...`, bow `charge_amount`).
6. **Minimal Copy-Paste Skeleton (Attachable + Geometry + Animation)**:
   - One complete, validated `1.10.0` attachable + `1.16.0` geometry + `1.10.0` animation bundle showing the single bound root bone, `c.is_first_person` split, and placeholder `enchanted` material/texture note to avoid the `controller.render.item_default` warning.
7. **First-Try Troubleshooting Checklist**:
   - Fast symptom -> cause -> fix table: item at feet (`1.12.0` / missing `binding`), invisible only in 1P (`visible_bounds` / behind camera / `gfx_hidehand`), huge on paper doll (missing 3P scale/offset), armor limb detached (uppercase binding / wrong pivot), `enchanted` content-log warning, `v.attack_time` undefined.
