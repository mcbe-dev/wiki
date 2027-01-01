# Trilock · signed item colors and a white exception

Windows 1.26.71.1 release x64. SHA-256 `8D9BE19A58716CE402234CB84FEAFCC87FF34BA4264506EF08E80F699DF8CDAD`. Preferred virtual addresses from a read-only PE inspection. The [game tests](../../trials/addon-runtime/trilock/README.md) use the selected build. Compare the earlier signed-ARGB observation EXP-23 on Windows 1.26.70.3.

## The component and the fourth lane

- The [Solwing trace](solwing.md#rgb-read) connects the held-item path at `142FEE5A0` and component call at `14327D2C4` to the `customColor` key. In `143967DD0`, the RGB components are extracted as bytes and divided by 255 at `143967E78`. The result is written to the output pointer RSI at `143967E7F`.
- Starting at `143967E82`, each of the three low lanes is multiplied by 255.0f and converted to an integer by truncation. Comparisons at `143967E92`, `143967EA9` and `143967EBC` all require the low byte to equal 255. A failed comparison skips the write at `143967EC0`. When they all match, this write changes output +0xC from 1.0f to 0.5f (bits `3F000000`). This branch examines the stored color. It is independent of the PNG alpha used to paint the indicator windows.

## The hotbar binding

- The routine at `146790110` references `key.hotbar.` at `1467903AC` and `#item_id_aux` at `14679077E`. For the first color result it calls `14327D200` at `1467908F8`. MAXPS and MINPS clamp the four floats to [0,1]. MULPS multiplies by the four 255.0f constants at `150122E00`, then CVTTPS2DQ truncates at `146790918`.
- The shuffles and even-lane multiplies from `14679091C` through `146790948` use multipliers 65536 and 1 at `1502AA250` and 256 and 16777216 at `1502AA260`. The additions finish at `14679094D`. The low 32 bits are moved to ECX and saved at RBP+0x3F0. The following key is `#item_custom_color` at `14679095B`. R8 points to this integer in the call at `14679097B`. A second color call at `1467909D6` feeds the same arithmetic.
- Normal alpha 1.0 gives `0xFFRRGGBB`. The explicit white branch yields `trunc(0.5 × 255) = 127`, so the expected hotbar value for that stack is `0x7FFFFFFF`. The game showed 2147483647, while the almost-white stack `0xFFFFFE` showed −2. A plain stick gave −1. A client returning −1 for a different item cannot be assumed to carry a custom white payload.
- This is evidence for the selected color and its conversion. The indicator intensity and the arithmetic in the view bindings were checked on screen. No pixel shader or general expression compiler was reconstructed here. See also the [item renderer trace](menu-icons.md) for the independent numeric `#item_id_aux` input.
