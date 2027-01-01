# Glasswork

Two independent demonstrations for Windows Bedrock release 1.26.71.1. Use Node 22 or later at the wiki root. Each build command takes a **different empty output directory**. In the game tests each new local flat world had default survival controls, cheats enabled, no experiments, no other packs and an empty hotbar. Each demo leaves vanilla inventory icons and item definitions alone.

## Iron axe · RP

```sh
node trials/addon-runtime/glasswork/mix.mjs OUT-AXE axe
```

Use `GlassworkAxe.mcpack`. Run `/give @s iron_axe 2` and `/give @s potion 1 12`. Select the first axe and run `/enchant @s unbreaking 1`. Switch between the axes. The [plain tool](../../../static/img/rendering/glasswork/axe.png) has a teal inset. The [enchanted tool](../../../static/img/rendering/glasswork/axeEnchanted.png) has an extra leading edge and scarlet accents. The third slot remains an ordinary potion.

In a standard flat world with ground at y = −61, run `/tp @s 0.5 -60 0.5 0 4`, then `/setblock 0 -59 3 oak_log`. Right-click with the first axe. Compare [before](../../../static/img/rendering/glasswork/axeLog.png), [after](../../../static/img/rendering/glasswork/axeStripped.png) and the [inventory](../../../static/img/rendering/glasswork/axeInv.png). The extra edge is a visual cue and grants no additional ability. The [enchantment trace](../../../native-notes/addon-runtime/solwing.md) covers the variable used here.

## Drinkable potions · BP and RP

```sh
node trials/addon-runtime/glasswork/mix.mjs OUT-READER reader
```

Use `GlassworkReader.mcaddon`. Enable both Reader packs. The BP uses stable `@minecraft/server` 2.12.0. The RP declares a 1.10.0 attachable, 1.16.0 geometry and a 1.8.0 render controller. Follow the [observations](../results/glasswork.json) under `readerCommands` in order with a slash prefix. Start with slot one selected. The BP reads potion metadata without altering any stack.

1. Select the one-based hotbar positions 2, 3, 4, 5, 6, 7, 8, 9, 6, 3, 4, 6. Allow the item to settle between switches. Look for gold bands on long variants and horns on strong variants. The [third slot](../../../static/img/rendering/glasswork/k1s3.png) and [fourth slot](../../../static/img/rendering/glasswork/k2s4.png) have the same effect family. Healing I and II both report one tick. The script uses the effect ID prefix to distinguish them.
2. Leave while holding Healing II. Exit the client and return. Compare the [restored bottle](../../../static/img/rendering/glasswork/kstart.png). Before adding spawn retries, sending only 20 ticks after spawning sometimes left [a gray bottle](../../../static/img/rendering/glasswork/jreloaded.png) even though the selected name, effect and computed code were intact. Manually resending 99 [restored the appearance](../../../static/img/rendering/glasswork/jforced.png). The demo samples the current slot again at 60 and 140 ticks. Extremely slow loads may still need a switch away and back.
3. In survival, give yourself five levels with `/xp 5L @s`. Rename Healing II at [an anvil](../../../static/img/rendering/glasswork/anv2.png) to `달빛 약병`. Place it back in the sixth slot. Check the [diamond](../../../static/img/rendering/glasswork/kmoon.png), switch away, return, quit the client and reopen the world. Check [first person](../../../static/img/rendering/glasswork/krejoin.png) and [front third person](../../../static/img/rendering/glasswork/kcam1.png). The script also accepts names containing Moon, ignoring case. Names stay on the server side of the mapping. The expression contains a bounded integer.
4. [Drink](../../../static/img/rendering/glasswork/ksip.png) from slot four. The [empty bottle and status icon](../../../static/img/rendering/glasswork/kdrank.png) appeared. Choose the sixth slot again to restore the decorated bottle.

The script uses a fixed controller name per code. Only the selected stack can drive this signal on each player. The texture mapping for other potion families is illustrative. The tested set is water, fire resistance, healing and poison in the variants recorded in the JSON. No scoreboard, player definition or custom UI is involved. This technique relies on an observed temporary-variable handoff between two scripts. Treat it as specific to the tested client.

## Controls and readback

```sh
node trials/addon-runtime/glasswork/build.mjs OUT-CONTROL
node trials/addon-runtime/glasswork/mix.mjs OUT-LAB lab
node --test scripts/glasswork.test.mjs scripts/solwing.test.mjs
```

The first command is an RP-only control, separate from both demos. Give an iron axe and drinkable potions with data values 0, 12, 13, 21, 22 and 25. Also give a splash potion with 12 and a lingering potion with 25. Using `entity_alphatest_change_color` on the held bottle gave a white body for all six drinkables. The splash and lingering items kept their 2D appearance in this control. See [the native trace](../../../native-notes/addon-runtime/glasswork.md) for the constant return value and attachable script order.

The second command outputs unpacked diagnostic packs for another fresh world. Activate both. Use the reader commands above, then select 3, 4, 6, 5, 6, 4, 3, 8, 9, 8. Each lab image is a capture of the hand area. Use `/scriptevent glass:read begin` for a snapshot of the hotbar. Select Healing II. Replace `begin` with `moon`, `plain`, `moon`. **These three commands overwrite the name of the currently selected potion.** Check the badge after each. Select 7, 6, 5, 6 then send `repeat`. The script emits the zero-based slot and each potion's type, effect, duration, computed code and name. The original lab used a single 20-tick refresh, the current lab shares the demo retries. To reproduce the earlier restart control locally, use only 20 in the delay list. After restart send `reload` for the readback, then `force 99` to resend.

For the controller comparison, hold one potion still. Send `/scriptevent glass:read probe CODE ROUTE 1` with route 0 for 35 and then 18. The image stayed red on 18. Route 1 for 35, 18, 35 gave red, orange, red. Both end with `return 1.0`. Route 0 uses one name, route 1 adds the code to the name. The recorded probes predate the demo retry change and used a different main controller. They issue the same diagnostic calls as the current lab. These observations do not establish how controller reuse works internally.

All game tests used unpacked packs. The two final archives were independently unpacked and compared against the files in those survival worlds. The tests compare source and archive bytes, exercise event changes with stubs and check captured pixels. Color thresholds apply only to those captures. No direct import UI, other devices, server observers, alternate input, other graphics settings or cross-pack combinations were tested.
