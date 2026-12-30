# Linen · Skin one text box in a server form

Windows x64 release 1.26.71.1, preferred base `0x140000000`, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. REA resource inspection `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`. Addresses below are static virtual addresses for this image.

## Control chain from the previous sample tag

1. The [input row](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/server_form.json#L586) inherits an option wrapper. That wrapper [selects its control](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/settings_sections/settings_common.json#L1789) with `$control_name`. Its [default target](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/settings_sections/settings_common.json#L732) derives from `common.text_edit_box`.
2. The edit box [assigns its own backgrounds](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/ui_common.json#L1549) and [places children](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/ui_common.json#L1733) named `default`, `hover`, `pressed` and `locked`. The hovered and pressed images use the same template variable. The locked branch is outside our measurements.
3. The lab passed the two background variables on the first option wrapper. Its edit box retained the stock images. The second wrapper selected our derived edit control through `$control_name`. Its child images changed. The demo leaves the first wrapper entirely stock. In the other probe, each direct `common.text_edit_box` override supplied just one of the two background variables.

## Native parse paths

At `0x140dd20c3` and `0x140dd20db` the control type table pairs `edit_box` with 4. At `0x140dd2164` and `0x140dd217c` it pairs `image` with 7. The dispatch at `0x145e6b0ed` reads signed offsets from `0x1505222b4` and adds the table base.

- **Edit.** Entry 4 leads to `0x145e6b834`. The call at `0x145e6b85b` enters `0x145e83ca0`, also called for buttons. This path reads a separate control reference per state. Each string below goes through `0x140dd8710`, then `0x145e67ed0`.
- **Image.** Entry 7 leads to `0x145e6c124` and a call to `0x145e86500` at `0x145e6c178`. This path parses image options including `texture_file_system` at `0x145e86b2e`, `uv_size` at `0x145e86d41` and `nineslice_size` at `0x145e87241`. We place the texture paths on the image definitions.

| State property | Name reference | Read | Apply |
| --- | --- | --- | --- |
| `default_control` | `0x145e840c2` | `0x145e840fa` | `0x145e84114` |
| `hover_control` | `0x145e84184` | `0x145e841bc` | `0x145e841d6` |
| `pressed_control` | `0x145e84246` | `0x145e8427e` | `0x145e84298` |
| `locked_control` | `0x145e8430b` | `0x145e84343` | `0x145e8435d` |

The state references show how separate child controls are configured. The variable inheritance result comes from the live comparison. No native rule for all JSON UI variable precedence is implied.

## Row integrity

The form handler and the bound text getter still use the [separate row paths](twin-signals.md). Rechecking the executable, `0x1469f0b5b` reads the event row at +4, `0x1469f0b74` indexes `contentItems`, and `0x1469f0b93` assigns the selected row's `value`. On the read path `0x1469f48fb` takes the index from `[r8]` and `0x1469f491a` indexes the array. Typing into the second box first and the first box last still returned values in the original row order. The [record](../../trials/addon-runtime/results/linen.json) pairs state names with original JPEG captures and reply bodies.

An earlier experimental dynamic layout ended the isolated client process when opening its test form. No content log was written for that attempt. Its cause is unknown. That layout was set aside. All reported measurements use static rows in fresh local worlds.
