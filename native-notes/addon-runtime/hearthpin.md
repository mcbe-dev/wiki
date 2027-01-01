# Hearthpin · where a registered waypoint becomes a visible dot

Read-only inspection of the installed Windows x64 PE files, using the preferred image base `140000000`. The [game log](../../trials/addon-runtime/results/hearthpin.json) and [reproduction steps](../../trials/addon-runtime/hearthpin/README.md) distinguish the dedicated server from the renderer. No executable or game assets are needed by the example pack.

| File | Version | SHA-256 |
| --- | --- | --- |
| Windows release client | 1.26.71.1 | `8d9be19a58716ce402234cb84feafcc87ff34ba4264506ef08e80f699df8cdad` |
| Windows dedicated server | 1.26.71.1 | `b291c6ad67f821e3fedef46a0b6f11a18c9168de7b4f321c7db8d69ad3680cd0` |

## The client draws only a sector

1. Follow the RIP-relative load of `locator_bar` at `145E778EE` through the comparison at `145E778FC`. The matching path calls `145E85BE0`, then the object constructor at `14A538E50`. It installs the table at `1506A99E0`. Its +0x80 entry is `14A53A160`. Textures named `locator_bar_dot_*` also occur in other routines. Those strings alone do not identify this branch.
2. In that method, calls at `14A53B5BB` and `14A53B5CE` use the same imported `atan2f` slot `150CF7758`. The code subtracts the two results, applies `fmodf` (slot `150CF77F0`) with 2π and wraps differences at −π and +π. `14A53B615` clears the sign bit with `7fffffff`.
3. `14A53B61C` compares this magnitude with the float at `150523100` (1.04719758 radians). The branch at `14A53B623` skips the drawing path on greater **or equal**. A further byte check at +0x50 can skip it too. The comparison is against the computed float, not the yaw text passed to a command.
4. For a point that passes, `14A53B809` divides the signed angle by the same constant. `14A53B842` through `14A53B85E` use the available width, a factor of 0.5 and two offsets. On the 798 × 108 client crop, the white area centered near column 402 with a target straight down +Z. Commanded yaw 30° moved it to 233 and 45° to 149. With a stationary target 20 blocks down +Z, +60° still showed a marker, +60.01° did not. −59.99° showed it, −60° did not. These are samples on either side of a floating-point boundary. Do not build a test that requires the command value 60 to land on a particular side.

The fixed-location rejoin control is independent of this angle sweep. In BDS join 8 one valid, enabled marker was still registered at tick 41064. The player was facing 135°. After the `center` probe, the player position and waypoint position were unchanged at the recorded precision. Yaw changed to −45° and the dot returned. No second add was performed. This does not establish the cause of any other player's missing marker.

## Dedicated server registration

The server function `1460ADC00` contains the add-waypoint group lookup error at `1460AE75F`. The release client has a corresponding diagnostic at `14D8F7E7C`. The following offsets refer to the server.

- At `1460ADED0`, the loop starts from the object reached through +0x30. The path through `1460ADF39`, `1460ADF48` and `1460ADF4E` compares a resolved reference and more key fields. The match at `1460ADFA2` calls `144F0E650`, whose literal at `14BE35BBD` describes an already registered waypoint. The live control was decisive. Re-adding the same registered instance yielded `WaypointAlreadyExists`. Constructing a second instance at identical coordinates succeeded and raised the count to two. Turning one off changed the enabled flags and left the count at two.
- After exhausting that lookup, `1460AE03F` tests a dword at +0x38 with mask `ffffff00`. Zero continues to `1460AE269`. Otherwise the call at `1460AE055` supplies 0x100 to `144F0E510`, which formats the limit diagnostic at `14BE4CF91`. The live bar reported `maxCount` 256. The check alone does not establish how that count is shared across packs.
- The matching `removeWaypoint` and `removeAllWaypoints` paths have diagnostic references at `1460B3F44` and `1460B523C`. Follow the [documented ownership rules](https://learn.microsoft.com/en-us/minecraft/creator/scriptapi/minecraft/server/locatorbar?view=minecraft-bedrock-stable) when implementing a pack. A pack with several independent features should track which instances each feature owns.

The visible delay after XP gain and behavior across disconnects are game observations. The angle check does not explain XP timing or establish which network event removes a player's registrations. No client patching was used.

## Two packs and registration order

On a separate BDS world with the same build and one Windows client, the regular pack retained an orange square. A second pack reported its own count of one after adding a circle, including after the first pack created and refreshed its markers. Starting from one, 255 more registrations succeeded. Starting from zero, 256 succeeded. Each next add raised `WaypointLimitExceeded` and both `count` and `getAllWaypoints().length` remained at 256 after 20 ticks. A clear in the second pack left the orange square. The zero-enabled batch still showed white pixels, so we isolated registration order with single objects.

The expanded diagnostic ran on the same world after a clean restart. The bar crop used column 396–407 for the first pack's square throughout. The second pack's circle started at (+10, +10) relative to the player, columns 143–154. Its moved location (+5, +10) used columns 247–258. See `ordering.runs` in the [observations](../../trials/addon-runtime/results/hearthpin.json). Each step has an after-command script reading, one screenshot and a window of incoming LocatorBar observations. We checked the client's inbound packet ID 341 against the serialization order of `LocatorBarWaypoint` and `Waypoint` in the local gophertunnel v1.64.0 source under `minecraft/protocol/waypoint.go`. These samples each had one entry per packet. After the count and handle, read the little-endian update field, then the optional presence byte and its Boolean when present. The last byte gave the action. We checked both the reported action and the numeric update field against the payload. The table uses observed numbers without inferring bit names from library constants. No group handles, player identifiers or raw packets are included.

| Second pack action | Enabled after step | Incoming action, flags, optional visible | White core |
| --- | --- | --- | --- |
| Set false before add, runs A, C and D | 0 | add, 63, true | 143–154 |
| Write false again, A | 0 | none observed | 143–154 |
| Enable then disable, A and C | 0 after disabling | update, 2, false on disabling | absent |
| Add enabled and set false in the same callback, B, C and D | 0 | add, 63, false | absent |
| Move that hidden point, D | 0 | none observed | absent |
| Enable after moving, D | 1 | update, 3, true | 247–258 |
| Remove and re-add a moved disabled instance, A and D | 0 | remove, 0, absent then add, 63, true | 247–258 |
| Move a point disabled before adding, D | 0 | update, 1, absent | 247–258 |

The two initial visibility values differed in data already arriving at the client. The screen and the script reading alone could not establish that. This experiment does not identify which native routine supplies the initial value or rule out brief intermediate frames. A pack can defer adding until needed. When maintaining registered objects, check the order again after removal.
