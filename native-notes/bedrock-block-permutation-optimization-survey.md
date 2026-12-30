# Bedrock Block Permutation Explosion & Registration Join Lag — Community & Studio Survey (1.21–1.26, 2025–2026)

> **Scope & Epistemic Hygiene**: This survey synthesizes documented Microsoft Learn specifications, Bedrock Wiki guidance, and third-party server/proxy ecosystem practices (Gophertunnel, Dragonfly, WaterdogPE) for reducing custom block permutations and join/registration lag in Minecraft: Bedrock Edition. Statements backed by search sources are cited directly; analytical extensions and engineering heuristics are explicitly tagged `{inferred}` or `{recommendation}`. No fabricated benchmark numbers are included.

---

## 1. Why Creators Hit the `65,536` Permutation Warning

### Documented Engine Limits
* **Per-world warning threshold**: Exceeding **65,536 total custom block permutations** registered across a world triggers the following Content Log warning:
  > `[Blocks][warning]-World with over 65536 block permutations may degrade performance. Current world has XXXXXX permutations.`
  ([Bedrock Wiki](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE2d2y7ySy8i21d0XAipuH5AVaO8uQNHbZCcALSNWdJz34I25RkEAiJ1y88u2yl0TKH5IWS3vzWL-_62P8Fdqkevlh89nqfNbwrX9UW7jxp6T9xoBpVisfIyN0trSOVeYf5F-CNyhRjsgHvdk1sKG-cfbzeeHdSYJBKlcV-KPcziq0cmzh-5MshA6tl1l0JG8YQkP3ZeXQCjXcVB5vFNmgZZ-qYpk_y70hykdP8OirEwl5iJHK53L406TvD3OQLqyrGBe0Rs0RY3VTzelLBM=), [Microsoft Learn](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGPSjL8biY3v-M_GyWgWBXw1s3TO2Qyskw1iZyywMofdTsoItiMOMBP_NOft8Qn45eyeVYZRhmfjtN3LbUucX_IKCO1ksy3RNK18shrI-aqSDZdo3l-bhFFvnhP6U5SSF96e_igjnUvfklM3i_NU3S2YPheparfdSfRTvl1B9yz-5mq_eySbVySs4ZHk1PJXgBStwaC24Jji3VjjOFCHLOzX6HiRoBNw06ujf7HW4u4_l6ZppufisoUHmOyA8qIhfNPzVjaPx8fxOaoRUYw))
* **Marketplace blocker**: While local single-player worlds still launch with a warning, exceeding the 65,536 world permutation cap **blocks Minecraft Marketplace ingestion/submission** until resolved ([Microsoft Learn](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEXorNvsSpoCGCaN9uVqYdkXLy2Caj_GpyAKF_tjKZ34I25RkEAiJ1y88u2yl0TKH5IWS3vzWL-_62P8Fdqkevlh89nqfNbwrX9UW7jxp6T9xoBpVisfIyN0trSOVeYf5F-CNyhRjsgHvdk1sKG-cfbzeeHdSYJBKlcV-KPcziq0cmzh-5MshA6tl1l0JG8YQkP3ZeXQCjXcVB5vFNmgZZ-qYpk_y70hykdP8OirEwl5iJHK53L406TvD3OQLqyrGBe0Rs0RY3VTzelLBM=)).
* **Per-block 16-bit cap**: A single custom block cannot exceed **65,536 permutations** (e.g., 4 states × 16 values each), because permutations must fit into a 16-bit representation. Exceeding it causes missing states and a content log error ([Bedrock Wiki](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEAb5S6bWpVdktE4Y88hSKEelq5O3EX-tFtu29T0YYGkvw-bU2YQE2MEOCyY2A7s3bU-Ed3H4-5JPjJ9hyRWK1CkKR_I83E-LHV79XBZhVSU5FMckqN_ZIp8e6s07wM_7p8h5C7EVY0)).
* **Diagnostics**: Enabling **Content Log GUI** (`Settings > Creator`) outputs a breakdown of custom blocks and their individual permutation counts sorted with the largest offenders at the top ([Microsoft Learn](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEXorNvsSpoCGCaN9uVqYdkXLy2Caj_GpyAKF_tjKZ34I25RkEAiJ1y88u2yl0TKH5IWS3vzWL-_62P8Fdqkevlh89nqfNbwrX9UW7jxp6T9xoBpVisfIyN0trSOVeYf5F-CNyhRjsgHvdk1sKG-cfbzeeHdSYJBKlcV-KPcziq0cmzh-5MshA6tl1l0JG8YQkP3ZeXQCjXcVB5vFNmgZZ-qYpk_y70hykdP8OirEwl5iJHK53L406TvD3OQLqyrGBe0Rs0RY3VTzelLBM=), [Mojang Bug Tracker](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGx5akVV-Ra5uvoicd1dwpuy9rAZcCMyZWsF4jcm6ailsZlQjMGDmqlnaQN3w0ecbPrt8r9G1ErgYCVapodTNLCJ_-SYqdRCDgmt4PclnCM0Y47aQ5JVEENP7gTuje3QQ==)).

### Why Multiplication Explodes Quickly (Cartesian Product Trap)
The engine generates permutations as the **product** of every state's value count ($S_1 \times S_2 \times \dots \times S_n$) ([Bedrock Wiki](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFyUPOuR2b7lcZgVFDw2Em4xvsB9lQu4Kt_lgXg6qNpWbBQpI6gu0PTYFwjeTVA25rXJ3M7mrdie-UyeptoXUl8Ywth45AtYiSBMl6RR4Fm73585MZUjiMgLMuOVdxz8lAxbxbiUu4kyA==)).

Common real-world culprits `{inferred}`:

| State / Trait | Values | Running Product |
| :--- | :---: | :---: |
| `minecraft:cardinal_direction` (horizontal facing) | 4 | 4 |
| `minecraft:facing_direction` (6-way instead of 4-way) | 6 | 6 |
| `minecraft:block_face` / vertical half (e.g., 6-way vertical or 2-way) | 2–6 | 12–36 |
| `open` / `closed` boolean | 2 | 24–72 |
| `lit` / `powered` boolean | 2 | 48–144 |
| `waterlogged` / extra boolean | 2 | 96–288 |
| `variant` / color / growth stage (e.g., 8–16 values) | 8–16 | **768–4,608 per block** |

Just **15–20 blocks** with that combination can push an entire add-on past the **65,536** global warning threshold `{inferred}`.

Other common hidden culprits:
* **Unused trait states**: Enabling `minecraft:facing_direction` (6 values) when only horizontal rotation is needed, or enabling `minecraft:connection` (`cardinal_connections`: 4 booleans = **16** permutations) or `minecraft:corner_and_cardinal_direction` (4 × 5 = **20** permutations) on blocks that do not actually vary on all axes ([Microsoft Learn](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEhdK-qvk0dsl1KmpVMGCQt5-OgZ1M-WWAqR-nmKpwU-X2BQi0ena2P60oNtat7JyxeqnMcfnjk11w2BO3b7gXyRFVfayFeiu-U8htdDucxQ2GRCGpz2WMyUsY1UiV5Yy54bOlQQ0Nw1ZuMZfUEq7Ow6fUALoxjEyivt1b60xk_SPehoJVrG41l404uCQZKQmRI_lYUtQS8EjHP4Snj2yx35icLpJAE_hi08JT2WPUyCInVwp5IIzK3ZSMr1L5CxoAYWv6YdFu9G2adzji), [Microsoft Learn](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHrRl7Cks9EDULmxvSodZ5MGaAwL11fXANcDvAcNnXYrEoh_u6eGrdz3dabrTICqJUS7x4QsKGsYYNw_7_e04qgaw-WcUQ-VhA4ps0wsgJe7pb9SiHUYixB8vXOQCywyJdykN70rNVdf5L6PFtTNVy3sElHzDWgq5C8M3aSK7Q97raBjWAKblFtsL2fmlk6wgUbvGteqW5lhWkR1uPYcaLU3M_N-2kXkdYgUsuJ4WNEBnc1QlyqTTHGdMV9YknVjB7wbc4I)).
* **Oversized integer ranges**: Declaring `[0..15]` when a block only needs 3–4 stages (note: Bedrock states are capped at 16 valid values per state) ([Bedrock Wiki](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHSYt33iCHT15AFlvFOcafVG5GWrjE3QchTx84tFHHa-auMnDAfZ5zQz5EMqVHxDVFi1UAsUpyJ3nd_wsm6TKGXqFruB3oirB-2XstsyRI2b4fTPxJWM72pbBaCsAcARJEuLg==)).

---

## 2. State & Permutation Reduction Techniques

### 2.1 `minecraft:geometry` + `bone_visibility`
Instead of loading separate geometry files (`geometry.box_open`, `geometry.box_closed`) for minor structural toggles, Bedrock supports mapping exact (case-sensitive, no wildcards) bone names inside `minecraft:geometry.bone_visibility` to booleans or restricted Molang expressions using `q.block_state()` ([Bedrock Wiki](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFZOBE80BTlxk9o8LP9M9fOXY4ovUZfN2lmyKCwJEp36xsaBM5WHC-gZ6jTbwQr4Oex6IWM010c40aISmu27fsDMugcuOHK44xWF9E5X7KArXXExza-wSb1jMXmqFhWr699nccFGNI=), [Microsoft Learn](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEvit27gq8drFfXTb9ERjxQqFr-q0mHW9xkkUz2csrrGJuq9YVdJL1u2Tf5UFauknp6Q5It6LW0siUFMnilzLLVZRX5gJ11VynxIXVn0dYRch1CMjNj5QoNVm4stohYJOnud-jCVpeDONNHdsHaDY1NdvNNQAi0eeD1KOLOQWvTU7nXfEGylcQrEnWWPcnYAHTEZgT2eiKx457-4dI495aApZaj8WtyW4mIXFQbcfvY54k0CfgHm6BViDVmP2rTP_avp4N4rOBjPGswYixkDbOlMvy7DGBDTu4HX-TYU0rVQNc=)).

* **Required invariant**: When overriding `bone_visibility` inside `permutations[]`, you **must** also declare a default `minecraft:geometry` component with `bone_visibility` in the root `"components"` object ([Microsoft Learn](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHFkOIsbonKWFQHHijMXu4dH1Bat50hTCJA0fKaQKzLXkuXao7VsVrQvdjm8TG5K7h7oioQ9QQo4dsz4CW2plc_zOlUflDUdlUv3NsGdOdk7islwQ_HWArNWENtniM6LW09XraQVljR5Kra52QQLUbfdyV4rFrworswXrINqpu_2npUJTPROz1bSDJ0siMx9MByGw2KZr9_ZNwr01Dq9pxpkaEmNkyhqQQ5DKiBun8oBWWWUCvzSKmRhuajKmF8Q5ZO8W7HPhDr_HkgvxfzH_0A3pRCAcqxRPj_pBolQQ==)).
* **What it saves & what it does NOT save**:
  * **Saves**: Separate `.geo.json` files and geometry-loading/memory overhead.
  * **Does NOT by itself eliminate block states**: If the bone toggle is driven by a `q.block_state()` value, that state still contributes to the block's Cartesian permutation count `{inferred}`. Pair it with merged states (§2.3) and culling (`minecraft:culling` / `culling_shape`).

### 2.2 `minecraft:material_instances` & `flipbook_textures.json` (Zero-State Animation)
For visual animations that do **not** change collision or gameplay logic (glowing runes, spinning fans on a flat face, flickering screens, flowing liquids):
1. Stack frames vertically in a single PNG (e.g., 16×64 for 4 frames of 16×16).
2. Register the key in `textures/terrain_texture.json`.
3. Define `atlas_tile`, `flipbook_texture`, and `ticks_per_frame` in `textures/flipbook_textures.json`.
4. Reference that texture key directly in `minecraft:material_instances` ([Bedrock Wiki](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHSyd8B_q7A9xi85cZ2_MsJCsKagxuwWdOgFgGVBuXLJLIh9lgitr2R9pMMUBa-APvLvg3UhR1Cra3RwNmo7YN-Xl6pTpsG9IaFqAZocZTxVSkzwAukqLhLlYuh3Cm6b2jnvOsvTNb1)).

* **Result**: **Zero** block states, **zero** permutations, and **zero** script ticks required for animation.

### 2.3 Merging Mutually-Exclusive States into One Enum/Int State
When multiple booleans cannot all be `true` simultaneously (for example: 4 mutually-exclusive modes or attachments):
* **Naive (4 booleans)**: $2^4 = 16$ permutations (most of which are impossible/unreachable states).
* **Merged (1 int or string enum)**: `[0, 1, 2, 3, 4]` (e.g., `none` + 4 active modes) = **5** permutations.
* Combined with a 4-way facing trait, this cuts total permutations from $16 \times 4 = 64$ down to $5 \times 4 = 20$ per block `{inferred}`.
* `{recommendation}`: Split rare/incompatible feature matrices into separate block IDs instead of packing every variant into one mega-block. Two separate blocks with $A$ and $B$ states register $A + B$ permutations instead of $A \times B$ `{inferred}`.

### 2.4 Using `minecraft:placement_direction` & `minecraft:placement_position` Properly
Declare only the exact trait state your block uses ([Microsoft Learn](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQE2l0WXxd0pgq1OwRRAYTXho70jc-7c3SP6GZnY2uHfnvFuhMqpDOVbtUO28QFq66ojMyuxUrDNeiVOLlQC-QBkCJ94G9Ukxlexi-Hmc6QokBs__zFFQBvxMnBigFLp4sPjhtxvyn49B0IhrEErkBZ-83cB8KMyIZ0OZgYVDlqITKHzjuFPY3lFWJJDb3xEeNI3M_hoj2j-sBC4zL0nO1jqgIbhuvYEAwBRPEBBSO_051j7SJta5zhG7bhOX6quUpPgqjbty6qk4Uu27KI=), [Bedrock Wiki](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGKyArSwMLSxIEwJ9o_T-Kl5hl2lymUt46t8DfTOjZFoXisyFXmkvn9pk_qKO9mEsjP7rsERmxKjdodC0WXyzhi7r_N8Xa-DXqLkkq_W5Pt94uGmqyeF42-dbWhnO-l5XK5)):

| Trait & Enabled State | Generated States | Permutation Factor |
| :--- | :--- | :---: |
| `placement_direction` → `minecraft:cardinal_direction` | `north`, `south`, `east`, `west` | **4** |
| `placement_direction` → `minecraft:facing_direction` | `north`, `south`, `east`, `west`, `up`, `down` | **6** |
| `placement_direction` → `minecraft:corner_and_cardinal_direction` | `cardinal_direction` (4) × `corner` (`inner_left`, `inner_right`, `outer_left`, `outer_right`, `none` = 5) | **20** |
| `placement_position` → `minecraft:vertical_half` | `top`, `bottom` | **2** |
| `placement_position` → `minecraft:block_face` | 6 faces | **6** |
| `connection` → `minecraft:cardinal_connections` | 4 booleans (`connection_north/south/east/west`) | **16** |

* `{recommendation}`: Use `y_rotation_offset` (`0.0`, `90.0`, `180.0`, `270.0`) on `placement_direction` to align model fronts instead of adding workaround states or extra geometries.

### 2.5 Avoiding Redundant `permutations[]` Entries & Keeping Conditions Cheap
* **Override only changed components**: Do not repeat unchanged base components across multiple `permutations[]` blocks ([Bedrock Wiki](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFyUPOuR2b7lcZgVFDw2Em4xvsB9lQu4Kt_lgXg6qNpWbBQpI6gu0PTYFwjeTVA25rXJ3M7mrdie-UyeptoXUl8Ywth45AtYiSBMl6RR4Fm73585MZUjiMgLMuOVdxz8lAxbxbiUu4kyA==)).
* **Keep Molang conditions simple**: Complex nested expressions inside `condition` run frequently; prefer direct checks like `q.block_state('ns:is_lit') == true` ([Bedrock Wiki](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFyUPOuR2b7lcZgVFDw2Em4xvsB9lQu4Kt_lgXg6qNpWbBQpI6gu0PTYFwjeTVA25rXJ3M7mrdie-UyeptoXUl8Ywth45AtYiSBMl6RR4Fm73585MZUjiMgLMuOVdxz8lAxbxbiUu4kyA==)).
* **Group shared conditions**: `{recommendation}` Combine identical component overrides using logical `||` conditions instead of duplicating identical permutation objects (this keeps JSON size and parse/bake time lower, though note that it does *not* reduce the underlying mathematical state-space count).
* **Use `minecraft:transformation` and culling layers**: Apply `minecraft:transformation` only on permutations that actually need rotation/scaling ([Microsoft Learn](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFAUWOjnEzelfEjt8Z_8YU-uSzGkm2qMBne2nk6hzN-W58Lt6GhNOUQyRpkG8XIEJYwQkXke6XgW4mqai10xGnIgdiI0JUwQfjeHsihG7wWwHm0vPxwir9pMzGnkdE98jfvmZOkf_YLJu74VXUMIOjzssLQ0S_m_nGJ9MN4t1CG1b5TabgnBZrhHcfXSuRkt6YE15SLMAbJMkSh00uFtmbzgjqALFUV8hSKPe9lHFw6HT_7e6Z3EahNJWrXpiVpvMmPqomgg61D7BQAx30tdIaCzPWKkpNW5pMMYnLjrwH81A==)), and configure `same_block_permutation` / `same_culling_layer` so hidden adjacent faces are culled by the client renderer ([GitHub / Bedrock Docs](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHi21YTOHMV0ydz6y8QV0Ft0_sMjgihFWa3f7b2RxABzikSS1FCZOvo_WjLrEzfqsKj8tE-auMDtZNbHl5dlCNP_wZaX3bSc03QoHYj7BSMZ0s8mYmXbmkqHyH0Gz5g4qI_9YCDHBlZnr_PkaBVD4Vek2anr-MzuYQ7gZ5yyENHH5HCNrPfk0HE)).

---

## 3. Offloading Visuals Completely from Custom Blocks

Some creators place a minimal/invisible collision block paired with a custom entity / actor (using `variant` or actor properties), or use `minecraft:block_entity` for dynamic state, furniture, machines, decorative props, signs, or complex animations.

### Documented Tradeoff Matrix

| Metric | Block Permutations (Native) | Block Entities (`minecraft:block_entity`) / Entity-Backed Props |
| :--- | :--- | :--- |
| **Server Tick Cost (TPS)** | **Negligible** — stored directly in chunk block storage; no entity tick loop ([Bedrock Wiki](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFUwc1tHQJFs6SoBq8_hO3p7UzIdwlR90d9RZTqenhidzvcbsMnL4O9BRXisUV5DgL8V2oLDwUEpim-UNDTvd2I_Hz3neGDdziAyJWV9498tNKaOGesgK_dwxP5qNQGHJhO)) | **Moderate to High** — each entity contributes to entity count, tick loops, and position updates |
| **Client Rendering (FPS)** | **Low** — batched efficiently into static chunk meshes | **High** — rendered dynamically outside chunk-meshing batching, spiking draw calls |
| **Registration / Join RAM & World Cap** | Counts toward the **65,536** permutation warning and bloats network block palettes | Does **not** add block permutations or inflate the global block palette |
| **Animation & Continuous Data** | Discrete state swaps only (unless using `flipbook_textures.json`) | Smooth skeletal animations, dynamic transforms, persistent multi-slot inventories |
| **Physics, Collision, Pathfinding** | Fully native, robust, and predictable | Entities can clip, sink in liquids, drift on explosions, or confuse mob pathfinding |
| **Render Distance & Light Occlusion** | Native chunk-distance rendering & block lighting `{inferred}` | Governed by entity render distance / culling and generally lacks native static block occlusion `{inferred}` |

### Studio Guidance (`{recommendation}`)
* **Default to Block Permutations** for ~90% of static furniture, tables, chairs, shelves, slabs, and decorative variants. Modern `minecraft:transformation` + Script API custom components cover most rotation/interaction needs without entity draw-call spikes.
* **Use Block Entities / Entity-Backed Props sparingly** — only where you genuinely need smooth skeletal animations, persistent inventories, or a huge combinatorial visual variety (e.g., customizable signs/displays/machines) that would otherwise cause a permutation explosion if baked into block states.

---

## 4. Server, Proxy & Engine-Level Alternatives

### 4.1 Script API (`@minecraft/server`) Dynamic Logic
* Move complex state-transition rules and multi-condition logic out of bloated permutation trees into `@minecraft/server` custom components ([Microsoft Learn](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHs3rYNCyXle6SUX1Y3jTP43fEVRdrUZg1vZv8ekDSyT9FjAih0j2LSQhxwwt6jyfKA0KUcc7pbq4cVeJo3W70lSvpTHBOkYj6rkFkXaMhap_NM4yACufrrM5xEmAcFgn4s-RV9coFNYXKbPMpKiDuQcVFLx0smTueJbKKaHMlp86rQ9S-fcThLP-KaYzy2q7Ddif0eClRqYHg9HJ-ipfvi6hKTIfGgMGvbst0QuxPexw5u7gmGB4=)).
* **Caveat**: Calling `BlockPermutation.getState()` / setting states frequently across large regions synchronously can still cause tick latency; **batch updates** rather than spamming per-tick state swaps ([Bedrock Wiki](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHSYt33iCHT15AFlvFOcafVG5GWrjE3QchTx84tFHHa-auMnDAfZ5zQz5EMqVHxDVFi1UAsUpyJ3nd_wsm6TKGXqFruB3oirB-2XstsyRI2b4fTPxJWM72pbBaCsAcARJEuLg==)).
* `{inferred}`: For rare/immutable world states (e.g., quest states or metadata not affecting client visuals), store metadata in **dynamic properties** or script memory maps instead of adding extra block states.

### 4.2 Proxy / Server Palette Optimization (`gophertunnel`, `Dragonfly`, `WaterdogPE`)
When players join custom servers or proxies, the `StartGame` packet and sub-chunk network palettes must align server block states with client expectations:
* **`UseBlockNetworkIDHashes` (`StartGame` packet)**:
  * Setting `UseBlockNetworkIDHashes = true` instructs clients to identify blocks using deterministic **FNV-1a hashes** of canonical block names/states rather than fragile sequential runtime ID tables ([pkg.go.dev / gophertunnel](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHV0pfzLyMTerbmCQwxlUkIofWGTVgkZh6WvmwzUL0aQ9ztydjUcM5GoZWD9eH7M_oj7UNpP5bvQ5cfYWhgljgwuhO8fqEXkEdU1r1sJ7Uz-iq2GfI0HSqjimKJStTpH0ZRXPUFYiQoz-CT3u_z_qi6N7GGC1OaHTiJlQs1V0c1pzyG9A==), [iagocavalcante.com](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQGt9Jor-pxD09lb6YCMcK7SEZaRrjLmcy8s7sS7ElhyVFEWXIb0HgRmTX6PSvhBtAs2YlFjp59Q11qRAgCOZ-Z16pW_CoGXTO61I1iu1u99b3naw2G6lD4wXPJDp49pgoPSnh6T3bIL_gjD0MJx6EAuAU3KG4_MEExdUcvdBRfR6a3IlDvMAWP3jjTGTPOIQdrmDi4yJzp4rMySjVUuIBouMg==)).
  * **Tradeoff**: Prevents multi-version registry desyncs across proxies like WaterdogPE and simplifies custom block routing, **at the cost of slightly higher bandwidth** per block state written into sub-chunk palettes ([pkg.go.dev / gophertunnel](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHV0pfzLyMTerbmCQwxlUkIofWGTVgkZh6WvmwzUL0aQ9ztydjUcM5GoZWD9eH7M_oj7UNpP5bvQ5cfYWhgljgwuhO8fqEXkEdU1r1sJ7Uz-iq2GfI0HSqjimKJStTpH0ZRXPUFYiQoz-CT3u_z_qi6N7GGC1OaHTiJlQs1V0c1pzyG9A==)).
* **Pre-compute runtime mappings at startup**: Avoid computing block hash/runtime mappings or mutating palettes dynamically per player join; pre-compute and cache them during server boot.
* **Sub-chunk palette bloat**: Bloated custom block state definitions inflate the global palette sent during handshake and sub-chunk decoding on the client. Stripping unused states at the add-on source (or only registering server-relevant blocks) directly lowers join latency.

### 4.3 `.brarchive` & Minified JSON Pack Optimization
Introduced in Bedrock 1.21.40, `.brarchive` is an uncompressed binary archive format used to bundle loose files (JSON definitions, sound definitions, structured assets) into per-directory archives inside a pack's `__brarchive/` folder ([GitHub / brarchive](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQEZUMLW52Wrhrv_Ljlo7OOaRq67QLnG6Du0CtRqEZoSXuDpDQ5f6GTFpRS_DVJn3vp4lOngwtFUiAKRme4a2pxZx1hR_GmY0SiiDPA0OpOvTXjlFyEYTVn_AGPPDUXhk8CIIwOLOL6f5iYdy95vRzOod4xnOTYSBcOj), [Microsoft Learn](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQFuUCKRAEUP5ZpDdj2wSd9tvGTXQwosLbw8yXB3Y4ni33xqxS6g5dAO5EFtKWMm4B29gbARi5MHSq_Ro9aZqhppyprcQACqNjnzdWDhkcv44HG9S-zuBTktQ2eXxO_Fj-HwltJ5DdfRKmZydCn7gKLdDrIMWwm8YA2_1TzJkOGmFKHTCnpUVoBns54kk8Zd7jeArIipJ1jNdX9uT6hilnMmnVgiqBF-RCrtOHqAd6NrBA==)).

* **Official BDS pipeline**: Run `bedrock_server.exe` with `PackOptimizerConfigPath=<path/to/pack_optimizer_config.json>` containing:
  ```json
  {
    "input_directory": "<path/to/unoptimized_packs>",
    "output_directory": "<path/to/optimized_output>",
    "verbose_logging": false
  }
  ```
  It automatically strips JSON whitespace (minifies), generates `__brarchive/` packages, and exits (`0` on success, `7` on resource processing error) ([Microsoft Learn](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHxeFfMTZ17UtuE12E_b7NIr6ebdUC8EosYfDtSbhDRgkAOto-zyNdwlx3l3Hx94zmG2TDCw1_g5DFRCeVWir8DKPuf_7JRJZhTjSvdvlYzz2gqp-ZAXQLoewjoQwqQvR0idScI8LVcaKJkNrIt0VMSvcBMJRuS9mEbHv36pfxlOOY5RhmtvINbYq-xd8cxfNmyU3xnr3BsMGUvOuNKzB6Sow3NjezsxxF42lgApoh4sQ==)).
* **What it helps & what it doesn't**:
  * **Helps**: File-system I/O overhead, load/parsing times, and external compression ratios for packs with thousands of small JSON/asset files. Pre-bake packs ahead of time — never unpack or rewrite `.brarchive` dynamically during player handshakes.
  * **Compatibility note**: Officially optimized packs enforce a minimum client version requirement (older clients will fail to read them; optimized packs remain forward-compatible) ([Microsoft Learn](https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQHxeFfMTZ17UtuE12E_b7NIr6ebdUC8EosYfDtSbhDRgkAOto-zyNdwlx3l3Hx94zmG2TDCw1_g5DFRCeVWir8DKPuf_7JRJZhTjSvdvlYzz2gqp-ZAXQLoewjoQwqQvR0idScI8LVcaKJkNrIt0VMSvcBMJRuS9mEbHv36pfxlOOY5RhmtvINbYq-xd8cxfNmyU3xnr3BsMGUvOuNKzB6Sow3NjezsxxF42lgApoh4sQ==)).
  * **Does NOT bypass the 65,536 cap**: `.brarchive` speeds up pack I/O and parsing, but it does **not** reduce the runtime permutation count once blocks are registered `{inferred}`.

---

## 5. Quick Decision Checklist (`{recommendation}`)

1. **Measure first**: Enable Content Log GUI and list the top permutation offenders.
2. **Prune traits**: Downgrade `facing_direction` (6) → `cardinal_direction` (4) wherever vertical facing is unused.
3. **Replace animation states**: Move pure visual animations to `flipbook_textures.json` + `material_instances`.
4. **Collapse mutually-exclusive booleans**: Merge $2^N$ sparse booleans into one compact enum/int state, or split unrelated variants into separate block IDs ($A+B$ vs $A \times B$).
5. **Trim geometry & components**: Reuse one `.geo.json` with `bone_visibility`, keep `permutations[]` overrides minimal, and configure culling layers.
6. **Offload selectively**: Use `minecraft:block_entity` / entity-backed props only when continuous animation, persistent inventory, or massive visual combinatorics justify the entity tick + draw-call cost.
7. **Ship pre-baked**: Minify JSON and pre-bake `.brarchive` via BDS pack optimization (respecting minimum client version), and pre-cache network block hash mappings at server startup.
