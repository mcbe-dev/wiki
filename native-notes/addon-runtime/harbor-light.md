# Harbor Light · Sidebar rows, boss bars and dynamic property controls

Windows x64 release 1.26.71.1. The PE inspection identifies the sample. Static VAs below use its preferred base `0x140000000`. SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`, REA evidence `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`. These observations concern the built-in display paths and public pack interfaces.

## Read the table as a pair of collections

[Vanilla scoreboards](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/scoreboards.json#L4) binds names and scores separately. Compute 32-bit FNV-1a for the exact ASCII keys and check the enclosing instructions. The registration function at `0x14689ac90` pairs the two halves in this build.

| Binding | Site and registered function |
| --- | --- |
| `#scoreboard_sidebar_size` | `0x14689ae75` loads `0x14c0e2d9`. `0x14689ae91` calls `0x1464365a0`. Table `0x150577cc8` leads to `0x146941fd0` via `+0x10`. |
| `#objective_sidebar_name` | `0x14689aebf` loads `0x46e5ccc4`. `0x14689aedb` calls `0x146435940`. Table `0x150577ce0` leads to `0x146941ff0`. |
| `#player_name_sidebar`, `scoreboard_players` | `0x14689b1b6` and `0x14689b1c0` load `0xe9ed9abc` and `0xb34c49d6`. Call `0x14689b1e7` to `0x1464390f0`. Table `0x150577db8` leads to `0x1469427b0`. |
| `#player_score_sidebar`, `scoreboard_scores` | `0x14689b21b` and `0x14689b225` load `0x31d8c055` and `0x0d929e5f`. Call `0x14689b24c` to the same routine. Table `0x150577dd0` leads to `0x1469429b0`. |

Both collection callbacks read the `sidebar` literal at `0x1504fd2d0` and call `0x145410d60` at `0x14694288b` and `0x146942a9f`. Both read the span at `+0xd70/+0xd78`. At `0x146942ad2` and `0x146942ad6`, the score callback multiplies the row index by five and shifts by four, giving 80 bytes per row. The name callback reads the string length at row offset `+0x10` and checks capacity at `+0x18`. The score callback uses `+0x38/+0x40`. This fits two string fields of one row. The UI converts the score with subtraction of zero before multiplying by .01. `#scoreboard_sidebar_visible` has a separate test (`0x1ad1f16a` at `0x14679514e`).

## Boss display

[Vanilla boss grid](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/hud_screen.json#L3120). In `0x146790110` a comparison at `0x146791c07` selects `boss_bars` (`0xc2909f2f`). The `#bar_visible` branch at `0x146791c30` calls `0x14160e360`. The `#bossName` branch at `0x14679217e` calls `0x14160e540`. For `#progress_percentage` (`0xde7c30f6`), `0x146791c23` leads to `0x1467923dc`. Its call to `0x14160e170` at `0x1467923e6` returns a scalar. The path at `0x14160e324` loads 1.0 and subtracts a value at `+0x60` at `0x14160e32c`. This predicts a clip ratio.

## Scope of the negative control

The Script API name `getObjectiveAtDisplaySlot` at `0x15082dd5e` is read at `0x14e82b2dc`. `setDynamicProperty` at `0x15080b714` has multiple consumers. The test binding `#aw_lamp_value` would hash to `0xa0c816b7`. Its bytes did not occur in the executable code section. Dynamic names might be computed or resolved elsewhere, so the absence alone cannot answer whether a given UI can read a script key. The [trial](../../trials/addon-runtime/results/harbor-light.json) compares a direct binding with the stock sidebar on the same HUD.

## Measured constraints

- The instrumented label stayed at `none`. The read-only check returned 87 from the stored world value while the score was 50. The change to 87 arrived only after publication. The script can read its property independently of the visible objective. No general claim about future APIs or other screens follows from that test.
- A 68×8 child under `scoreboard_sidebar/main` affected maximum width even when hidden. With a single-letter heading and one short row, the outer sidebar was 288 client pixels wide. The same board without the RP was 104. The measured fix anchors a 68×8 child at the top right of a 0×0 outer collection. The release also yielded 104. This addresses a layout dependency, independently of score ownership.
- The initial reactivation order sent an old score of 63 and then 84 (pilot packets 17577 and 17578). Updating the hidden row before claiming the free slot yielded just 84 after the display in the repeated test (layout packets 3313 and 3314). The first demo also stored one more step when interrupted. The revised scheduled callback checks the active objective before changing any state. In the repeated run both the stored and the hidden score remained 25 while another objective showed 17.
- The public pack leaves the standard HUD in place and patches only `ui/scoreboards.json`. On the release run the external title packet 10977, score packet 11030 and action bar packet 11051 correspond to three simultaneous elements. The stock score still works without the RP. An external target with an identical visible heading and first row can gain the decoration. Only the server checks the objective ID and creation flag.
- A text probe on the boss bar first produced a caption without a readable number. Binding `#progress_percentage` directly to `#clip_ratio` worked. The diagnostic buoy was tested separately at 75 and 25 health. At four blocks its bar and custom fill appeared together, at 22 both vanished and the sidebar remained, and returning restored both. The probe's original Boolean `deals_damage` raised a schema error in this build. The final diagnostic uses the [string choice](https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_damage_sensor?view=minecraft-bedrock-stable) `"no"`. The public add-on includes no buoy.
