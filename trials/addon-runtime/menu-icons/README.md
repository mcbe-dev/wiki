# Menu icons from item IDs

Run at the repository root with Node.js 22.2+ and `npm ci --omit=dev`. Give the commands the path to an unpacked Bedrock resource pack. `vanilla` below is the **base RP folder**, which contains `blocks.json` and `textures/terrain_texture.json`. The comparison used the installed Windows release 1.26.71.1 base RP. The tools read metadata from the supplied packs. They do not read or redistribute vanilla art.

## Resolve a menu list

```sh
node trials/addon-runtime/menu-icons/map.mjs requests.json --rp vanilla --rp myRP --bp myBP
```

The command prints JSON. For custom packs only, omit `--rp vanilla`. Use an array like this in `requests.json`.

```json
[
  "minecraft:apple",
  "minecraft:acacia_door",
  { "id": "minecraft:stone", "index": 0 },
  { "id": "quarry:banded_ore", "face": "up" },
  { "id": "my:door", "icon": "textures/items/my_door" }
]
```

- Supply RP directories first and BP directories last, lower priority before higher priority within each group. The last matching definition wins. This is a menu authoring aid, with no version discovery, manifest dependency ordering, permutations or geometry inference. Use JSON or JSON with comments and no trailing commas.
- Explicit `icon` takes precedence. A BP item can provide a `minecraft:icon` string or a default key. Blocks use a face from base materials or RP block textures, defaulting to north. The atlas yields a **flat** image. Arrays need an explicit zero-based `index`. The mapper does not apply tint, animation or overlays.
- A direct vanilla filename or atlas-key match is a guess. The acacia door uses one measured alias. Supply overrides for other vanilla doors. A row may have a `path` with `proof` set to `file` or `listed`, or a `reason` explaining why there is no path. A listed path can fail in a different active pack stack. None of the path checks establishes that an item is registered.
- Embed the selected paths in your own script. For a small set of known items, [namedControl](board.mjs) produces one fixed-name renderer and a visibility comparison. Use it in a `form_buttons` cell and send the item ID as the button text. Each extra candidate adds another control per row.

## Run the comparison

```sh
node trials/addon-runtime/menu-icons/build.mjs vanilla ./quarry
node --test scripts/menu-icons.test.mjs
```

Use a new output directory. The generated `quarry_icons.mcaddon` contains two packs. `map.json` outside the archive explains the paths. The sample uses [requests.json](requests.json) and its own [art](pixels.mjs). Use both packs in a new disposable world with commands on and no other UI packs. The tests installed the generated folders in fresh worlds. Direct archive import remains untested.

1. `/scriptevent aw:icons list` checks each name against ItemTypes and BlockTypes.
2. `/scriptevent aw:icons table` compares an image path, a literal name next to `#item_id_aux: 0` and a name bound from the form. Click a row to print its index and ID. Reopen for each selection.
3. `/scriptevent aw:icons reverse` reverses the input to the same UI. [Reversed rows](../results/screens/menu-icons-reverse.jpg)
4. `/scriptevent aw:icons checks` changes the paths for the door, stone and ore. It removes the numeric key from one column and initializes the bound name to apple in another. READBACK reads that last control's current name from a sibling.
5. `/scriptevent aw:icons plain` passes the same paths through the normal form. [Top](../results/screens/menu-icons-plain.jpg) · [Scrolled](../results/screens/menu-icons-plain-end.jpg)

The table and checks screens deliberately include blank cells. The last row tests a missing ID without constructing a fixed renderer for it. No action grants an item. [Measurements](../results/menu-icons.json) · [Native notes](../../../native-notes/addon-runtime/menu-icons.md)
