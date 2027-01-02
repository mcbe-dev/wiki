# Outpost

Show water, power and food as a fixed three-row card on an unused shared sidebar. The script accepts integer percentages from 0 through 100. The resource pack matches the current name and score at each index, so ordinary scoreboard sorting can change without reassigning a meter.

## Build and play

From a checkout with dependencies installed at the root, use fresh output directories.

```sh
node trials/addon-runtime/outpost/build.mjs outpost-demo
node trials/addon-runtime/outpost/build.mjs outpost-stock --stock
node --test scripts/outpost.test.mjs
node trials/addon-runtime/outpost/measure.mjs
```

Import `outpost-demo/Outpost.mcaddon`. Enable the behavior pack and its resource dependency in a fresh flat Creative world, with commands enabled, no experiments or other UI packs. The stock build is a separate control with the same script and a manifest-only resource pack. Use it in another disposable world. Builds get fresh UUIDs. For a permanent project keep your original BP header UUID when updating the script so that the same dynamic properties remain accessible.

Windows release 1.26.71.1, English, local world, `@minecraft/server` 2.12.0, manifest minimum `[1, 26, 70]`. The test worlds loaded both unpacked packs. Their files matched the contents of the generated archives. The OS file association and mobile import flow were not tested.

Run the following as a player with operator permission. The script registers a listener on load. It never claims the sidebar automatically.

```mcfunction
/scriptevent aw:outpost show
/scriptevent aw:outpost set 18 54 91
/scriptevent aw:outpost set 91 54 18
/scriptevent aw:outpost set 50 50 50
/scriptevent aw:outpost set 0 100 0
/scriptevent aw:outpost demo
/scriptevent aw:outpost water 72
/scriptevent aw:outpost power 89
/scriptevent aw:outpost food 34
/scriptevent aw:outpost read
/scriptevent aw:outpost off
/scriptevent aw:outpost set 41 73 25
/scriptevent aw:outpost show
```

`demo` schedules six frames 40 ticks apart. A valid edit, `show` or `off` cancels it. If another objective takes the slot, the next scheduled step stops the sequence. `read` reports stored values, which may differ from the scores on screen. `off` releases only this pack's slot. It retains the objective and data.

## Feed a world event

In a writable callback in the same BP, call `setSupplies({ water: 72 })` to change one value, or pass all three keys together. The sender validates all supplied values before changing the world property `outpost:stores`. It checks the active objective and writes changed scores only. If integrating with an existing score source, call this function when your game updates the scores. You must choose when the display opens. The JSON UI cannot subscribe directly to the dynamic property.

Use public team metrics. The sidebar is shared. Keep `aw_outpost` and the three fake names `+Water`, `+Power` and `+Food` reserved in your project. A new owner with the same ID and visible fields after deletion can be indistinguishable. The RP checks the title, count and keys. A different ID with the same visible fields can get the skin, even though the script refuses to write to it.

## Reproduce the controls

- Use all six assignments of 18, 54 and 91. Test 50/50/50, 0/50/50, 0/100/0, all zero and all full. The stock list changes order. The card is always Water, Power, Food. Try `set 55 101 99`, `water -1` and `food 2.5` after 72/89/34. Each is rejected.
- With 26/49/75 shown, hide the HUD with F1, change power to 81 and restore with F1. Show 27/84/46 and re-enter the same world. Observe before issuing a command, check `read` and then change water to 63. Separately test 82/14/61 then 14/82/61 in the Windows Pocket profile.
- Use independent `/title` commands with subtitle `East gate`, title `Dawn` and action bar `Boots ready`. Set water to 66 while they are visible. The pack itself sends none of these messages.
- In the disposable world only, prepare a dummy objective `opRelay` titled `Relay` with fake participant `Signal` set to 42. During `demo` select it with `/scoreboard objectives setdisplay sidebar opRelay`. Wait beyond the next stage. Check `read`, `show`, `off` and `demo`. A hidden update should say `stored` while Relay stays at 42. Never clear an occupied slot in a live project to make room.
- Test a second objective named `Outpost` with the keys `+Water`, `+Food` and `+Light`. Replace only the fixture's `+Light` with `+Power`. Compare the two displays. In a separate check add `+Extra` to the owned objective. Writes should pause until the extra row is removed and `show` is called again.
- Before the stock world's first `show`, create a dummy `aw_outpost` with the same title and keys, set to 42/7/9. Expect `reserved` when hidden and `busy` when displayed. Clear only the fixture in this disposable world before testing normal sorting.

[Measurements](../results/outpost.json) · [Original regions](../../../static/img/rendering/outpost) · [Native row assembly](../../../native-notes/addon-runtime/outpost.md)

The measurement script checks horizontal lines through the bars in the unscaled PNGs. The tests compare the original glyph and label pixels, too. The screenshots sample settled values. They establish neither an atomic redraw nor latency. The sender fixture in the tests covers API decisions independently of game evidence. Physical touch, other scales, external multiplayer and multiple UI pack orders remain open.
