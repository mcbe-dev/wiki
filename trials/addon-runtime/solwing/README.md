# Solwing

A two-handed lantern trial prompted by Discord #34131, #34680 and #34120. The tested item is custom. The same technique has not been established for a vanilla item override, potion metadata or matching a renamed item by text.

## Try the demo

1. From the repository root with Node.js 22+ and the wiki dependencies installed, run `node trials/addon-runtime/solwing/build.mjs OUT`. Import `OUT/Solwing.mcaddon` and enable the BP and RP in a new test world with commands enabled. The BP declares the matching RP and stable `@minecraft/server` 2.12.0.
2. Run `/give @s aw:solwing 2` and choose the first lantern. Right-click air to cycle teal, orange, blue, pink and gold. Sneak and right-click to open or fold the wings. The example applies a real Unbreaking I enchantment and marks it on that stack. The toggle removes only a lone marked Unbreaking I. Do not use this as proof of who applied an enchantment after outside edits.
3. Move the second item into the offhand in the survival inventory. The first item keeps its tint and wings. See [the example](../../../static/img/rendering/solwing/demo.png) and [tooltip](../../../static/img/rendering/solwing/tooltip.png). The lantern is decorative. It does not illuminate blocks.

The separate Windows 1.26.71.1 survival run used the unpacked demo pair. All four BP and thirteen RP files in the nested archives matched the files in that world. The import UI, other input types, graphics settings, other packs, mobile, vanilla replacements and remote multiplayer remain untested.

## Reproduce the measurements

Build with `node trials/addon-runtime/solwing/build.mjs LAB lab`. Install the generated world pack folders and lists into a disposable local flat creative world with cheats on, experiments off and no other packs. Start with slot one selected and both hands empty. **The lab replaces the first six slots and both held items.** The released demo omits the lab commands and controls.

Use `/scriptevent solwing:test MESSAGE` for each message below. Unknown messages are read-only labels. Each response records the command and both hand stacks. The fields are listed in [the raw observations](../results/solwing.json). The game stored the 0.1 channel as 25 and the 0.2 channel as 51 when read back on the 0–255 scale.

1. `row` fills six slots. `2 5` equips a red plain stack and a blue stack with Unbreaking I. `bar` replaces the main-hand item with a white texture chart tinted red. Twelve cubes have increasing PNG alpha from 0 to 255 in model order. They project right to left. In [alpha.png](../../../static/img/rendering/solwing/alpha.png) the zero end shows grass. `glint` puts a red lantern with only the BP glint flag in that hand.
2. Send `2 5`, `name`, `swap`. Sneak and right-click once. Send `protected` to read back the original unmarked enchantment. Send `swap` again. The red stack named Copper is back in the main hand.
3. Right-click once then log `step0`. Repeat through `step4`. Sneak and right-click once. Continue with ordinary right-clicks for `step5` through `step9`. Each [step capture](../../../static/img/rendering/solwing/step0.png) samples the crystal, a point on the wing or grass, and the first icon. These are direct screen coordinates in that frame. Light, idle movement, enchantment glint and sampling affect the pixel values.
4. Send `save`, leave, quit the client and relaunch it, enter the same world and send `reload`. Sneak and right-click. Send `close`. Compare first and third person. Change to survival, swap the first and offhand inventory slots with the mouse and send `manual`. Right-click air and send `survival`.

`node --test scripts/solwing.test.mjs` verifies both nested archives, the toggle against a stub and the observed samples against the PNG files. For the static analysis see [the native note](../../../native-notes/addon-runtime/solwing.md). This trial used a 1.26.70 item, 1.10.0 attachable, 1.16.0 geometry and 1.8.0 render controller. The hand offsets adapt the [Windrose](../windrose.mjs) fixture.
