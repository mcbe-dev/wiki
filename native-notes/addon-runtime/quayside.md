# Quayside · Why an empty form can scroll

Windows x64 release 1.26.71.1, preferred base `0x140000000`, SHA-256 `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad`. REA resource inspection `ev_9b389dca85ab9604b5dbe40771128f2e20b516af3ffd8fa09bacd9b4409c6baa`. Addresses below are static virtual addresses for this image.

## Button callbacks and grid updates

The sample [server form](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/server_form.json#L65) and [scrolling panel](https://github.com/Mojang/bedrock-samples/blob/v1.26.70.3/resource_pack/ui/ui_common.json#L4424) are naming references from the previous tag. The following observations come from the measured client.

| Property | FNV-1a 32-bit load | Registration | Table and callback at +0x10 |
| --- | --- | --- | --- |
| `#form_button_length` | `0x1465e518d` · `0x65aa6eda` | `0x1465e51ac` | `0x15055ce70` → `0x146646f70` |
| `#form_button_contents` | `0x1465e51ce` · `0x03421724` | `0x1465e51ed` | `0x15055ce88` → `0x146646fa0` |

Both callbacks follow the controller at +0xda0, add 0x18 and pass the string `buttons` at `0x1508521f2` to `0x140002820`. The first tail-calls `0x1400023a0` at `0x146646f96`. The second keeps the value for further processing at `0x146646ff9`. The MCP decoding of the incoming action form exposed `elements`, with `null` for the empty fixtures. That field and the native key represent two different views of the form.

At `0x145ec55c3`, the property dispatch compares `0xc1e6da12` (`#maximum_grid_items`). A changed value is stored at +0x7c at `0x145ec5633`, then the client calls `0x145ec8f80`. At `0x145ec9009` the mode selects this bound for the first two cases and a product of two dimensions for a third case. At `0x145ec9054` the code marks entries beyond the bound. This trace shows a count update. The one-row extent measured for a zero-item horizontal grid remains an observation for this configuration.

## When the bar appears

In `0x145ede7a0`, the byte at +0x170 selects an axis. Starting at `0x145edea0c` the routine reads an extent at +0xe0, then either width at +0x48 or height at +0x4c. For a positive extent the division at `0x145edea40` and the comparisons up to `0x145edea65` implement this ratio for finite inputs.

```text
extent <= 0    → 1
extent > 0     → min(1, max(0.1, viewport / extent))
```

The constants are `0x1500f3070` (1.0) and `0x1502ab670` (0.1). The dimensions are inferred from the axis switch and matched to the measured viewport and content sizes.

- For a ratio of 1 and axis selector 1 or 2, `0x145edea86` leads to a true `#scrollbar_hit_bottom` write at `0x145edeabd`. With the byte at +0x84 clear, `0x145edeaca` branches to the hidden path. The value zero at `0x145edebdc` is written to `#scroll_bar_visible` at `0x145edec19`.
- With a ratio below 1 the other path sets one at `0x145edeae1` and writes the same key at `0x145edeb23`. The flag at +0x84 can also lead to this path. Its configuration was left at the default in the trial.
- For axis 2, `0x145eded28` multiplies by the height. The conversion, comparison and carry at `0x145eded45` through `0x145eded53` round a positive fractional size up. A 12-unit view over a 20-unit empty grid yielded an 8-unit thumb (32 client pixels). A 12-unit view over an empty stack yielded no thumb.

The [trial record](../../trials/addon-runtime/results/quayside.json) measures vertical scrolling with a wheel. Horizontal scrolling, touch, minimum-thumb behavior for very long lists and forced visibility are unmeasured.
