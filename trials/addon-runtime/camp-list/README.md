# Camp List

This example keeps each ordinary [ModalFormData toggle](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server-ui/modalformdata?view=minecraft-bedrock-stable#toggle) in its original row. It changes the state images of marked rows and leaves the original labels, click targets, tooltips and response slots in place. The server-only multiselect control is separate.

## Run

From the repository root with dependencies installed, use new output directories.

```sh
node trials/addon-runtime/camp-list/build.mjs build/camp-list
node trials/addon-runtime/camp-list/build.mjs build/camp-control --stock
node --test scripts/camp-list.test.mjs
```

Import `build/camp-list/CampList.mcaddon`. Enable the BP and its RP in a test world with cheats. The stock build is a separate diagnostic kit with the same archive filename, an empty RP and a receipt for the Script API value types. Use it alone in a second world. Every build generates new UUIDs.

As a player, close other forms and use one command at a time.

```mcfunction
/scriptevent aw:camp_list open
/scriptevent aw:camp_list plain
/scriptevent aw:camp_list other
```

The first opens the checklist. Apply remembers the selections until the player leaves. Escape discards changes. The second omits the label markers. The third changes the title while retaining markers. For both controls all four options appeared as switches. The example manages checklist preferences only. It does not give items or change game rules.

## Reuse

Copy the generated `ui/server_form.json` into a resource pack or merge its `custom_toggle` change into an existing override. The [builder](build.mjs) uses the client's own texture references. No vanilla assets are bundled. Use the [example script](main.js) and the same title and marker for selected rows. Change both sides together when renaming the UI. The expression compares the first six UTF-8 bytes of `#custom_text` with two reset codes. An unrelated form with the same title and label prefix will match.

The marked and unmarked rows share a single input per row. Each visual state has two possible images. The wide native toggle region remains clickable, including blank space. Using the same X position over the first row's tooltip and the last row's empty space produced different results. There is no extra input for the checkbox or the bulb. The slider needed a thumb drag in this run. A click on the bare track left it at 2.

## Reproduce the observations

The [record](../results/camp-list.json) contains decoded response arrays, raw local response bodies in hex and script receipts. It includes 13 interactions with the release and three stock replays. The protocol header slot was `null`, while the control script saw `undefined`. For the four toggles keep indices 1–4. Index 5 holds a number. The [native handler](../../../native-notes/addon-runtime/camp-list.md) addresses each value by its existing row index.

1. In [Classic](../../../static/img/rendering/camp-list/classic.png), check [Lantern](../../../static/img/rendering/camp-list/lantern-tip.png), [Night watch](../../../static/img/rendering/camp-list/watch-tip.png), [Map](../../../static/img/rendering/camp-list/map-tip.png) and [Tents](../../../static/img/rendering/camp-list/slider-tip.png) by hovering their bulbs. Submit the defaults.
2. Click Lantern's checkbox and Map's label. Submit and reopen the [saved rows](../../../static/img/rendering/camp-list/edited.png). Change Night watch and Meals and drag the slider to 4. Submit the [mixed controls](../../../static/img/rendering/camp-list/mixed.png). Replay these three submissions on the [stock control](../../../static/img/rendering/camp-list/stock.png). Each response body matched the corresponding release submission.
3. Try [unmarked rows](../../../static/img/rendering/camp-list/plain.png) and the alternate title. Cancel a change and reopen. Compare the [empty hover](../../../static/img/rendering/camp-list/hover-empty.png) and [checked hover](../../../static/img/rendering/camp-list/hover-on.png) when testing the first row.
4. In [Pocket UI on Windows](../../../static/img/rendering/camp-list/pocket.png), check the [Lantern tooltip](../../../static/img/rendering/camp-list/pocket-tip.png). Click the images [below the labels](../../../static/img/rendering/camp-list/pocket-edited.png), scroll down and drag Tents to 5. Clicking the label alone left the value unchanged.

Windows 1.26.71.1 local Creative, mouse, no experiments. The manifest minimum is 1.26.70, `@minecraft/server` is 2.12.0 and `@minecraft/server-ui` is 2.4.0. This four-toggle Classic screen grew from 403 controls and 124 bindings to 531 and 508. No timing measurements were taken. Long lists, touch, gamepad, narration, mobile devices, remote multiplayer and other form overrides remain untested.
